import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const configPath = path.join(__dirname, 'config.json');
const outPath = path.join(__dirname, 'data', 'github.json');

const QUERY = `
query ($login: String!) {
  user(login: $login) {
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
      restrictedContributionsCount
      totalPullRequestContributions
      totalIssueContributions
      totalRepositoryContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            contributionCount
            date
            weekday
            contributionLevel
          }
        }
      }
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: UPDATED_AT, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
  }
}
`;

function computeStreaks(weeks) {
  const days = weeks.flatMap((w) => w.contributionDays);
  let longest = { count: 0, start: null, end: null };
  let run = { count: 0, start: null, end: null };

  for (const d of days) {
    if (d.contributionCount > 0) {
      if (run.count === 0) run.start = d.date;
      run.count += 1;
      run.end = d.date;
      if (run.count > longest.count) {
        longest = { ...run };
      }
    } else {
      run = { count: 0, start: null, end: null };
    }
  }

  let current = { count: 0, start: null, end: null };
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].contributionCount > 0) {
    if (current.count === 0) current.end = days[idx].date;
    current.start = days[idx].date;
    current.count += 1;
    idx -= 1;
  }

  return { current, longest };
}

function computeLanguages(repoNodes) {
  const totals = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node.name;
      const prev = totals.get(name) ?? { name, color: edge.node.color || '#E1141A', size: 0 };
      prev.size += edge.size;
      totals.set(name, prev);
    }
  }

  const all = [...totals.values()].sort((a, b) => b.size - a.size);
  const grandTotal = all.reduce((s, l) => s + l.size, 0);
  if (grandTotal === 0) return [];

  const top = all.slice(0, 6);
  const restSize = all.slice(6).reduce((s, l) => s + l.size, 0);
  if (restSize > 0) {
    top.push({ name: 'Other', color: '#8A706C', size: restSize });
  }

  const rawPcts = top.map((l) => (l.size / grandTotal) * 100);
  const floored = rawPcts.map((p) => Math.floor(p));
  let remainder = 100 - floored.reduce((s, p) => s + p, 0);
  const order = rawPcts
    .map((p, i) => ({ i, frac: p - floored[i] }))
    .sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < order.length && remainder > 0; k += 1) {
    floored[order[k].i] += 1;
    remainder -= 1;
  }

  return top
    .map((l, i) => ({
      name: l.name,
      color: l.color,
      size: l.size,
      percent: floored[i]
    }))
    .filter((l) => l.percent > 0);
}

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log('No GITHUB_TOKEN set. Skipping live GitHub API fetch (render will use sample data).');
    return;
  }

  const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${config.username}-profile-cards`
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { login: config.username }
    })
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL error ${res.status}: ${body}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL returned errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${config.username}" not found`);
  }

  const contrib = user.contributionsCollection;
  const calendar = contrib.contributionCalendar;
  const repoNodes = user.repositories?.nodes ?? [];
  const stars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount || 0), 0);

  const output = {
    fetchedAt: new Date().toISOString(),
    sample: false,
    stats: {
      commits: (contrib.totalCommitContributions || 0) + (contrib.restrictedContributionsCount || 0),
      prs: contrib.totalPullRequestContributions || 0,
      issues: contrib.totalIssueContributions || 0,
      stars,
      repos: user.repositories?.totalCount || 0,
      followers: user.followers?.totalCount || 0
    },
    languages: computeLanguages(repoNodes),
    calendar: {
      totalContributions: calendar.totalContributions || 0,
      weeks: calendar.weeks || []
    },
    streaks: computeStreaks(calendar.weeks || [])
  };

  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(output, null, 2));
  console.log(`Saved live GitHub data for @${config.username} to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
