import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const configPath = path.join(__dirname, 'config.json');
const dataPath = path.join(__dirname, 'data', 'github.json');
const cardsDir = path.join(__dirname, 'cards');

const FONT_400_PATH = path.join(
  rootDir,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-400-normal.woff2'
);
const FONT_700_PATH = path.join(
  rootDir,
  'node_modules',
  '@fontsource',
  'jetbrains-mono',
  'files',
  'jetbrains-mono-latin-700-normal.woff2'
);

const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '00110', '00110'],
  ' ': ['000', '000', '000', '000', '000', '000', '000']
};

const LANG_COLORS = {
  TypeScript: '#E1141A',
  JavaScript: '#F08A80',
  Python: '#FF5A5E',
  'C#': '#9A0B10',
  HTML: '#C94A38',
  CSS: '#F7C6BF',
  Java: '#B8332A',
  Other: '#7A5E5A'
};

function esc(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function buildSampleData() {
  const weeks = [];
  const baseDate = new Date('2026-01-04T00:00:00Z');
  let totalContributions = 0;

  for (let w = 0; w < 52; w += 1) {
    const contributionDays = [];
    for (let d = 0; d < 7; d += 1) {
      const dt = new Date(baseDate.getTime() + (w * 7 + d) * 86400000);
      const r = seededRand(w * 31 + d * 7 + 19);
      let count = 0;
      if (w >= 14 && w <= 46) {
        if (w >= 35 && w <= 41) {
          count = Math.floor(r * 14) + 3;
        } else if (r > 0.35) {
          count = Math.floor(r * 9) + 1;
        }
      } else if (r > 0.55) {
        count = Math.floor(r * 5) + 1;
      }
      totalContributions += count;
      contributionDays.push({
        contributionCount: count,
        date: dt.toISOString().slice(0, 10),
        weekday: d
      });
    }
    weeks.push({ contributionDays });
  }

  return {
    sample: true,
    stats: {
      commits: 642,
      prs: 18,
      issues: 24,
      stars: 19,
      repos: 35,
      followers: 11
    },
    languages: [
      { name: 'TypeScript', color: '#3178c6', percent: 54 },
      { name: 'Python', color: '#3572A5', percent: 18 },
      { name: 'JavaScript', color: '#f1e05a', percent: 12 },
      { name: 'C#', color: '#178600', percent: 10 },
      { name: 'HTML', color: '#e34c26', percent: 6 }
    ],
    calendar: {
      totalContributions,
      weeks
    },
    streaks: {
      current: { count: 4, start: '2026-10-18', end: '2026-10-21' },
      longest: { count: 49, start: '2026-09-06', end: '2026-10-24' }
    }
  };
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex([r, g, b]) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixHex(a, b, t) {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  return rgbToHex([
    ra[0] + (rb[0] - ra[0]) * t,
    ra[1] + (rb[1] - ra[1]) * t,
    ra[2] + (rb[2] - ra[2]) * t
  ]);
}

function buildPortraitShades(palette, mode) {
  if (mode === 'dark') {
    return [
      palette.squares[0],
      mixHex(palette.squares[0], palette.squares[1], 0.65),
      palette.squares[1],
      mixHex(palette.squares[1], palette.squares[2], 0.5),
      palette.squares[2],
      palette.squares[3],
      palette.squares[4]
    ];
  }
  return [
    palette.squares[0],
    mixHex(palette.squares[0], palette.squares[1], 0.55),
    palette.squares[1],
    mixHex(palette.squares[1], palette.squares[2], 0.5),
    palette.squares[2],
    palette.squares[3],
    palette.squares[4]
  ];
}

async function buildPortraitGrid(avatarPath) {
  const img = sharp(avatarPath);
  const meta = await img.metadata();
  const w = meta.width || 400;
  const h = meta.height || 400;

  // Match GitHub circular DP framing (hair to upper chest/shoulders)
  const isTallPortrait = h > w * 1.2;
  const cropSize = isTallPortrait
    ? Math.round(w * 0.70)
    : Math.round(Math.min(w, h) * 0.62);
  const left = isTallPortrait
    ? Math.max(0, Math.min(w - cropSize, Math.round(w * 0.165)))
    : Math.max(0, Math.min(w - cropSize, Math.round(w * 0.24)));
  const top = 0;

  const cropPipe = sharp(avatarPath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .grayscale();

  const [{ data: raw40 }, { data }, { data: hiRes }] = await Promise.all([
    cropPipe.clone().resize(40, 40, { fit: 'cover', kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true }),
    cropPipe.clone().sharpen({ sigma: 1.8, m1: 1.0, m2: 3.2 }).resize(40, 40, { fit: 'cover', kernel: 'lanczos3' }).raw().toBuffer({ resolveWithObject: true }),
    cropPipe.clone().resize(160, 160, { fit: 'cover' }).raw().toBuffer({ resolveWithObject: true })
  ]);

  // Identify pure background and remove white-bleed edge halo pixels
  const isBg = new Uint8Array(1600);
  for (let i = 0; i < 1600; i += 1) {
    if (raw40[i] >= 232) isBg[i] = 1;
  }
  const touchesBg = (x, y) => {
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || nx >= 40 || ny < 0 || ny >= 40 || isBg[ny * 40 + nx]) return true;
      }
    }
    return false;
  };
  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const idx = y * 40 + x;
      if (!isBg[idx] && raw40[idx] >= 200 && touchesBg(x, y)) {
        isBg[idx] = 1;
      }
    }
  }

  // Emphasize sub-pixel facial features (eyes, eyebrows, mustache) and soften bright chest glow
  const adjusted = new Float32Array(1600);
  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const idx = y * 40 + x;
      let val = data[idx];
      if (!isBg[idx] && !touchesBg(x, y) && y >= 7 && y <= 24 && x >= 11 && x <= 29) {
        let minSub = 255;
        let sumSub = 0;
        for (let sy = 0; sy < 4; sy += 1) {
          for (let sx = 0; sx < 4; sx += 1) {
            const p = hiRes[(y * 4 + sy) * 160 + (x * 4 + sx)];
            if (p < minSub) minSub = p;
            sumSub += p;
          }
        }
        const darkDip = sumSub / 16 - minSub;
        if (darkDip > 20 && raw40[idx] > 80) {
          val = Math.max(25, val - darkDip * 1.25);
        }
      }
      if (y >= 24 && !isBg[idx] && raw40[idx] > 110) {
        val = val * 0.76 + 70 * 0.24;
      }
      adjusted[idx] = val;
    }
  }

  // Compute contrast range from interior foreground pixels only
  const fgVals = [];
  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const idx = y * 40 + x;
      if (!isBg[idx] && !touchesBg(x, y)) fgVals.push(adjusted[idx]);
    }
  }
  fgVals.sort((a, b) => a - b);
  const p05 = fgVals[Math.floor(fgVals.length * 0.08)] ?? 25;
  const p95 = fgVals[Math.floor(fgVals.length * 0.94)] ?? 215;
  const span = Math.max(20, p95 - p05);

  const grid = [];
  for (let y = 0; y < 40; y += 1) {
    const row = [];
    for (let x = 0; x < 40; x += 1) {
      const idx = y * 40 + x;
      const lum = adjusted[idx];
      if (isBg[idx]) {
        row.push(0); // empty background
      } else {
        const edge = touchesBg(x, y);
        const norm = Math.max(0, Math.min(1, (lum - p05) / span));
        // Dark mode: brighter skin -> brighter red/orange (level 6), dark hair -> level 1-2
        // Light mode: bias gamma slightly darker so eyes, nose, and jaw read clearly on cream card
        let lightLevel = Math.max(2, Math.min(6, 6 - Math.round(Math.pow(norm, 1.35) * 4.2)));
        let darkLevel = 1 + Math.round(norm * 5);
        if (edge && raw40[idx] > 110) {
          // Keep anti-aliased edge squares subtle instead of bright pink halo
          darkLevel = Math.min(darkLevel, 2);
          lightLevel = Math.min(lightLevel, 3);
        }
        row.push({ lightLevel, darkLevel });
      }
    }
    grid.push(row);
  }
  return grid;
}

function getIconSvgData(slug, size = 24, color = '#E1141A') {
  if (slug === 'linkedin') {
    const s = size;
    return `
      <svg x="0" y="0" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none">
        <rect x="2" y="2" width="20" height="20" rx="4" stroke="${color}" stroke-width="2"/>
        <circle cx="7.5" cy="7.5" r="1.3" fill="${color}"/>
        <path d="M7.5 11v6.5M11.5 17.5V11m0 2.2c0-1.4 1-2.2 2.4-2.2 1.5 0 2.6 1 2.6 2.8v3.7" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }
  const key = 'si' + slug[0].toUpperCase() + slug.slice(1);
  const icon = simpleIcons[key];
  if (!icon) {
    return `<rect x="4" y="4" width="${size - 8}" height="${size - 8}" rx="3" fill="${color}"/>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${color}"><path d="${icon.path}"/></svg>`;
}

async function embedFonts(font400Buf, font700Buf, text, needBold = true) {
  const uniqueChars = [...new Set((text + ' 0123456789.:,-/()[]->').split(''))].join('');
  const sub400 = await subsetFont(font400Buf, uniqueChars, { targetFormat: 'woff2' });
  let css = `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${sub400.toString('base64')}) format('woff2');
    }
  `;
  if (needBold) {
    const sub700 = await subsetFont(font700Buf, uniqueChars, { targetFormat: 'woff2' });
    css += `
      @font-face {
        font-family: 'JetBrains Mono';
        font-style: normal;
        font-weight: 700;
        src: url(data:font/woff2;base64,${sub700.toString('base64')}) format('woff2');
      }
    `;
  }
  return css;
}

function wrapSvg({ width, height, palette, fontCss, extraCss, body, label = '' }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img" aria-label="${esc(label)}">
  <style>
    ${fontCss}
    svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .card-bg { fill: ${palette.card}; stroke: ${palette.border}; stroke-width: 1.5; }
    .txt { fill: ${palette.text}; }
    .muted { fill: ${palette.secondaryText}; }
    .accent { fill: ${palette.squares[3]}; }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="12" class="card-bg"/>
  ${body}
</svg>`;
}

function cardHeaderBar(palette, title, rightCmd, width, sample = false) {
  const sampleBadge = sample
    ? `<g transform="translate(${width - 138}, 14)">
         <rect width="114" height="26" rx="5" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
         <text x="57" y="18" text-anchor="middle" font-size="12" font-weight="700" class="muted">Sample data</text>
       </g>`
    : '';
  const cmdX = Math.round(title.length * 11 + 60);
  return `
    <rect x="24" y="21" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="44" y="33" font-size="18" font-weight="700" class="txt">${esc(title)}</text>
    <text x="${cmdX}" y="33" font-size="15" class="muted">${esc(rightCmd)}</text>
    ${sampleBadge}
    <line x1="24" y1="52" x2="${width - 24}" y2="52" stroke="${palette.border}" stroke-width="1"/>
  `;
}

function buildNameBitmap(name) {
  const chars = name.toUpperCase().split('');
  const colsList = [];
  chars.forEach((ch, idx) => {
    const glyph = PIXEL_FONT_5X7[ch] || PIXEL_FONT_5X7[' '];
    const w = glyph[0].length;
    for (let c = 0; c < w; c += 1) {
      const col = [];
      for (let r = 0; r < 7; r += 1) {
        col.push(glyph[r][c] === '1');
      }
      colsList.push(col);
    }
    if (idx < chars.length - 1) {
      colsList.push(Array(7).fill(false));
    }
  });
  return colsList;
}

async function renderHeaderCard(config, palette, mode, portraitGrid, font400, font700) {
  const width = 1280;
  const height = 440;
  const shades = buildPortraitShades(palette, mode);

  // Portrait 40x40 on left
  const pSquare = 8.2;
  const pGap = 1.3;
  const pPitch = pSquare + pGap; // 9.5 * 40 = 380
  const pX0 = 32;
  const pY0 = 30;
  let portraitRects = '';

  for (let y = 0; y < 40; y += 1) {
    for (let x = 0; x < 40; x += 1) {
      const cell = portraitGrid[y][x];
      const level = cell === 0 ? 0 : mode === 'dark' ? cell.darkLevel : cell.lightLevel;
      const fill = shades[level];
      const delay = (((x + y) / 78) * 1.4).toFixed(3);
      const cls = level === 0 ? 'p-bg' : 'p-sq';
      const opacity = level === 0 ? (mode === 'dark' ? '0.45' : '0.85') : '1';
      portraitRects += `<rect x="${(pX0 + x * pPitch).toFixed(1)}" y="${(pY0 + y * pPitch).toFixed(1)}" width="${pSquare}" height="${pSquare}" rx="1.8" fill="${fill}" opacity="${opacity}" class="${cls}" style="animation-delay:${delay}s"/>`;
    }
  }

  // Right side: pixel name grid
  const nameCols = buildNameBitmap(config.headerName);
  const padX = 1;
  const padY = 1;
  const totalCols = nameCols.length + padX * 2;
  const totalRows = 7 + padY * 2; // 9 rows
  const gridAvailW = 808;
  const nPitch = Math.floor(gridAvailW / totalCols);
  const nSquare = Math.max(10, nPitch - 3);
  const nX0 = 442;
  const nY0 = 56;

  let nameRects = '';
  for (let c = 0; c < totalCols; c += 1) {
    for (let r = 0; r < totalRows; r += 1) {
      const mc = c - padX;
      const mr = r - padY;
      const isLetter = mc >= 0 && mc < nameCols.length && mr >= 0 && mr < 7 && nameCols[mc][mr];
      const rx = nX0 + c * nPitch;
      const ry = nY0 + r * nPitch;
      const randShade = palette.squares[Math.floor(seededRand(c * 17 + r * 53) * 3)];
      if (isLetter) {
        const delay = ((c / totalCols) * 1.1).toFixed(3);
        const sweepDelay = (1.5 + (c / totalCols) * 0.9).toFixed(3);
        nameRects += `<rect x="${rx}" y="${ry}" width="${nSquare}" height="${nSquare}" rx="3" fill="${palette.squares[3]}" class="n-base" style="--c-rand:${randShade};--c-final:${palette.squares[3]};animation-delay:${delay}s"/>`;
        nameRects += `<rect x="${rx}" y="${ry}" width="${nSquare}" height="${nSquare}" rx="3" fill="${palette.squares[4]}" class="n-sweep" style="animation-delay:${sweepDelay}s"/>`;
      } else {
        const bgShade = mode === 'dark' ? palette.squares[0] : palette.squares[0];
        const bgDelay = ((c / totalCols) * 0.9).toFixed(3);
        nameRects += `<rect x="${rx}" y="${ry}" width="${nSquare}" height="${nSquare}" rx="3" fill="${bgShade}" opacity="${mode === 'dark' ? '0.6' : '0.85'}" class="n-bg" style="--c-rand:${randShade};animation-delay:${bgDelay}s"/>`;
      }
    }
  }

  const textY = nY0 + totalRows * nPitch + 54;
  const textContent = `${config.headerName} ${config.role} ${config.location}`;
  const fontCss = await embedFonts(font400, font700, textContent);

  const extraCss = `
    .p-sq {
      animation: popSquare 14s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      transform-box: fill-box;
      transform-origin: center;
    }
    .n-base {
      fill: var(--c-final);
      animation: nameBuild 14s ease-in-out infinite;
    }
    .n-sweep {
      opacity: 0;
      animation: nameSweep 14s ease-in-out infinite;
    }
    .n-bg {
      animation: bgShimmer 14s ease-in-out infinite;
    }
    .hdr-meta {
      animation: fadeHold 14s ease-in-out infinite;
    }
    @keyframes popSquare {
      0%, 1% { opacity: 0.2; transform: scale(0.5); }
      10%, 93% { opacity: 1; transform: scale(1); }
      97%, 100% { opacity: 0.2; transform: scale(0.5); }
    }
    @keyframes nameBuild {
      0%, 3% { fill: var(--c-rand); opacity: 0.8; }
      11%, 93% { fill: var(--c-final); opacity: 1; }
      97%, 100% { fill: var(--c-rand); opacity: 0.8; }
    }
    @keyframes nameSweep {
      0%, 11% { opacity: 0; }
      15% { opacity: 0.9; }
      21%, 100% { opacity: 0; }
    }
    @keyframes bgShimmer {
      0%, 4% { fill: var(--c-rand); }
      11%, 93% { fill: ${palette.squares[0]}; }
      97%, 100% { fill: var(--c-rand); }
    }
    @keyframes fadeHold {
      0%, 2% { opacity: 0.7; }
      10%, 95% { opacity: 1; }
      98%, 100% { opacity: 0.7; }
    }
  `;

  const body = `
    <g>${portraitRects}</g>
    <g>${nameRects}</g>
    <g class="hdr-meta">
      <text x="${nX0}" y="${textY}" font-size="22.5" font-weight="700" class="txt">${esc(config.role)}</text>
      <rect x="${nX0}" y="${textY + 28}" width="13" height="13" rx="2.5" fill="${palette.squares[3]}"/>
      <text x="${nX0 + 22}" y="${textY + 40}" font-size="17.5" class="muted">${esc(config.location)}</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    palette,
    fontCss,
    extraCss,
    body,
    label: `${config.headerName} - ${config.role}`
  });
}

async function renderAboutCard(config, palette, font400, font700) {
  const width = 1280;
  const rows = config.about;
  const rowH = 46;
  const topY = 90;
  const height = topY + rows.length * rowH + 22;
  const lineX = 48;
  const lineLen = (rows.length - 1) * rowH;

  let allText = 'about git log --graph (HEAD -> main) ';
  rows.forEach((r) => {
    allText += shortHash(r.message) + r.message + r.date;
  });
  const fontCss = await embedFonts(font400, font700, allText);

  let rowsMarkup = '';
  rows.forEach((row, i) => {
    const y = topY + i * rowH;
    const hash = shortHash(row.message);
    const delay = (0.18 + i * 0.14).toFixed(2);
    const headTag = i === 0 ? `<tspan fill="${palette.squares[3]}" font-weight="700">(HEAD -&gt; main) </tspan>` : '';
    const msgX = 166;
    rowsMarkup += `
      <g class="commit-row" style="animation-delay:${delay}s">
        <circle cx="${lineX}" cy="${y - 5}" r="6.5" fill="${palette.card}" stroke="${palette.squares[3]}" stroke-width="2.5"/>
        <text x="72" y="${y}" font-size="16.5" fill="${palette.squares[4]}">${hash}</text>
        <text x="${msgX}" y="${y}" font-size="17" class="txt">${headTag}${esc(row.message)}</text>
        <text x="${width - 28}" y="${y}" text-anchor="end" font-size="15.5" class="muted">${esc(row.date)}</text>
      </g>
    `;
  });

  const extraCss = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawLine 14s ease-in-out infinite;
    }
    .commit-row {
      animation: rowReveal 14s ease-in-out infinite;
    }
    @keyframes drawLine {
      0%, 1% { stroke-dashoffset: ${lineLen}; }
      12%, 93% { stroke-dashoffset: 0; }
      97%, 100% { stroke-dashoffset: ${lineLen}; }
    }
    @keyframes rowReveal {
      0%, 1% { opacity: 0.15; transform: translateX(-6px); }
      10%, 93% { opacity: 1; transform: translateX(0); }
      97%, 100% { opacity: 0.15; transform: translateX(-6px); }
    }
  `;

  const body = `
    ${cardHeaderBar(palette, 'about', 'git log --graph', width)}
    <line x1="${lineX}" y1="${topY - 5}" x2="${lineX}" y2="${topY - 5 + lineLen}" stroke="${palette.squares[3]}" stroke-width="2.5" class="branch-line"/>
    ${rowsMarkup}
  `;

  return wrapSvg({ width, height, palette, fontCss, extraCss, body, label: 'About git log' });
}

async function renderStackCard(config, palette, mode, font400, font700) {
  const width = 1280;
  const cols = 8;
  const tileW = 142;
  const tileH = 122;
  const gapX = 14;
  const gapY = 16;
  const startX = Math.round((width - (cols * tileW + (cols - 1) * gapX)) / 2);
  const startY = 74;
  const numRows = Math.ceil(config.stack.length / cols);
  const height = startY + numRows * tileH + (numRows - 1) * gapY + 26;

  let allText = `stack ls ~/stack | wc -l ${config.stack.length} `;
  config.stack.forEach((s) => {
    allText += s.name;
  });
  const fontCss = await embedFonts(font400, font700, allText);

  let tilesMarkup = '';
  config.stack.forEach((tool, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);
    const delay = (0.06 * idx).toFixed(2);
    const iconColor = mode === 'dark' ? palette.squares[4] : palette.squares[3];
    const iconSvg = getIconSvgData(tool.slug, 40, iconColor);

    tilesMarkup += `
      <g class="stack-tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1.2"/>
        <g transform="translate(${x + tileW / 2 - 20}, ${y + 24})">
          ${iconSvg}
        </g>
        <text x="${x + tileW / 2}" y="${y + 96}" text-anchor="middle" font-size="15.5" font-weight="700" class="txt">${esc(tool.name)}</text>
      </g>
    `;
  });

  const extraCss = `
    .stack-tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: tileFlip 14s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes tileFlip {
      0%, 1% { opacity: 0.15; transform: scaleY(0.25); }
      10%, 93% { opacity: 1; transform: scaleY(1); }
      97%, 100% { opacity: 0.15; transform: scaleY(0.25); }
    }
  `;

  const body = `
    ${cardHeaderBar(palette, 'stack', `ls ~/stack | wc -l  ${config.stack.length}`, width)}
    ${tilesMarkup}
  `;

  return wrapSvg({ width, height, palette, fontCss, extraCss, body, label: 'Tech Stack' });
}

async function renderStatsCard(data, palette, font400, font700) {
  const width = 630;
  const height = 360;
  const metrics = [
    { label: 'Commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'Issues', value: data.stats.issues },
    { label: 'Stars', value: data.stats.stars },
    { label: 'Repos', value: data.stats.repos }
  ];

  let allText = 'stats git shortlog -sn Sample data ';
  metrics.forEach((m) => {
    allText += m.label + String(m.value);
  });
  const fontCss = await embedFonts(font400, font700, allText);

  const maxVal = Math.max(10, ...metrics.map((m) => m.value));
  const maxLog = Math.log10(maxVal + 1);
  const maxBlocks = 10;
  const colW = 112;
  const startX = 36;
  const baseY = 300;
  const blockW = 54;
  const blockH = 16;
  const blockGap = 4.5;

  let towersMarkup = '';
  metrics.forEach((m, colIdx) => {
    const cx = startX + colIdx * colW + blockW / 2 + 12;
    const bx = cx - blockW / 2;
    const ratio = m.value <= 0 ? 0 : Math.log10(m.value + 1) / maxLog;
    const blocks = m.value <= 0 ? 1 : Math.max(2, Math.min(maxBlocks, Math.round(ratio * maxBlocks)));

    for (let b = 0; b < maxBlocks; b += 1) {
      const by = baseY - (b + 1) * (blockH + blockGap);
      if (b < blocks) {
        const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 4));
        const delay = (colIdx * 0.12 + b * 0.06).toFixed(2);
        towersMarkup += `<rect x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[shadeIdx]}" class="stat-blk" style="animation-delay:${delay}s"/>`;
      } else {
        towersMarkup += `<rect x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[0]}" opacity="0.45"/>`;
      }
    }

    const numY = baseY - blocks * (blockH + blockGap) - 10;
    const numDelay = (colIdx * 0.12 + blocks * 0.06 + 0.08).toFixed(2);
    towersMarkup += `
      <text x="${cx}" y="${numY}" text-anchor="middle" font-size="20" font-weight="700" class="txt stat-num" style="animation-delay:${numDelay}s">${m.value}</text>
      <text x="${cx}" y="${baseY + 26}" text-anchor="middle" font-size="15.5" class="muted">${m.label}</text>
    `;
  });

  const extraCss = `
    .stat-blk {
      animation: dropBlock 14s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    .stat-num {
      animation: numFade 14s ease-in-out infinite;
    }
    @keyframes dropBlock {
      0%, 1% { opacity: 0.15; transform: translateY(-14px); }
      10%, 93% { opacity: 1; transform: translateY(0); }
      97%, 100% { opacity: 0.15; transform: translateY(-14px); }
    }
    @keyframes numFade {
      0%, 2% { opacity: 0.45; }
      11%, 94% { opacity: 1; }
      97%, 100% { opacity: 0.45; }
    }
  `;

  const body = `
    ${cardHeaderBar(palette, 'stats', 'git shortlog', width, data.sample)}
    ${towersMarkup}
  `;

  return wrapSvg({ width, height, palette, fontCss, extraCss, body, label: 'GitHub Stats' });
}

async function renderLanguagesCard(data, palette, font400, font700) {
  const width = 630;
  const height = 360;
  const langs = data.languages.length
    ? data.languages
    : [{ name: 'TypeScript', percent: 100 }];

  let allText = 'languages linguist Sample data % ';
  langs.forEach((l) => {
    allText += l.name + String(l.percent);
  });
  const fontCss = await embedFonts(font400, font700, allText);

  const langShades = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    '#D97757',
    '#8E443D',
    palette.secondaryText
  ];

  // Expand 100 cells
  const cells = [];
  langs.forEach((l, li) => {
    const color = langShades[li % langShades.length];
    for (let k = 0; k < l.percent && cells.length < 100; k += 1) {
      cells.push(color);
    }
  });
  while (cells.length < 100) {
    cells.push(palette.squares[0]);
  }

  const gx = 28;
  const gy = 76;
  const sq = 21;
  const gap = 5;
  let gridMarkup = '';
  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gx + c * (sq + gap);
    const y = gy + r * (sq + gap);
    const delay = (0.014 * i).toFixed(3);
    gridMarkup += `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${cells[i]}" class="lang-sq" style="animation-delay:${delay}s"/>`;
  }

  let legendMarkup = '';
  const lx = 316;
  const ly = 96;
  langs.forEach((l, i) => {
    const color = langShades[i % langShades.length];
    const y = ly + i * 35;
    const delay = (0.1 + i * 0.08).toFixed(2);
    legendMarkup += `
      <g class="lang-leg" style="animation-delay:${delay}s">
        <rect x="${lx}" y="${y - 13}" width="14" height="14" rx="3.5" fill="${color}"/>
        <text x="${lx + 24}" y="${y}" font-size="17" font-weight="700" class="txt">${esc(l.name)}</text>
        <text x="${width - 28}" y="${y}" text-anchor="end" font-size="16.5" class="muted">${l.percent}%</text>
      </g>
    `;
  });

  const extraCss = `
    .lang-sq {
      transform-box: fill-box;
      transform-origin: center;
      animation: langPop 14s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    .lang-leg {
      animation: legFade 14s ease-in-out infinite;
    }
    @keyframes langPop {
      0%, 1% { opacity: 0.18; transform: scale(0.45); }
      10%, 93% { opacity: 1; transform: scale(1); }
      97%, 100% { opacity: 0.18; transform: scale(0.45); }
    }
    @keyframes legFade {
      0%, 2% { opacity: 0.65; }
      11%, 94% { opacity: 1; }
      97%, 100% { opacity: 0.65; }
    }
  `;

  const body = `
    ${cardHeaderBar(palette, 'languages', '1 square = 1%', width, data.sample)}
    ${gridMarkup}
    ${legendMarkup}
  `;

  return wrapSvg({ width, height, palette, fontCss, extraCss, body, label: 'Languages breakdown' });
}

async function renderStreakCard(data, palette, font400, font700) {
  const width = 1280;
  const height = 290;
  const weeks = data.calendar.weeks.slice(-53);
  const total = data.calendar.totalContributions;
  const curr = data.streaks.current;
  const longest = data.streaks.longest;

  const currLabel = `${curr.count} ${curr.count === 1 ? 'day' : 'days'}`;
  const currDates = curr.start ? `${curr.start} - ${curr.end}` : 'No active streak';
  const longLabel = `${longest.count} ${longest.count === 1 ? 'day' : 'days'}`;
  const longDates = longest.start ? `${longest.start} - ${longest.end}` : 'N/A';

  const allText = `streak contributions total current longest ${total} ${currLabel} ${currDates} ${longLabel} ${longDates} Sample data`;
  const fontCss = await embedFonts(font400, font700, allText);

  const longestDatesSet = new Set();
  const orderedStreakDates = [];
  if (longest.start && longest.end) {
    for (const w of weeks) {
      for (const d of w.contributionDays) {
        if (d.date >= longest.start && d.date <= longest.end && d.contributionCount > 0) {
          longestDatesSet.add(d.date);
          orderedStreakDates.push(d.date);
        }
      }
    }
  }
  const streakIndex = new Map(orderedStreakDates.map((d, i) => [d, i]));

  const gx = 28;
  const gy = 92;
  const sq = 13.5;
  const gap = 3.5;
  let calMarkup = '';

  weeks.forEach((w, wi) => {
    w.contributionDays.forEach((d) => {
      const x = gx + wi * (sq + gap);
      const y = gy + d.weekday * (sq + gap);
      const c = d.contributionCount;
      let shade = palette.squares[0];
      if (c > 20) shade = palette.squares[4];
      else if (c > 9) shade = palette.squares[3];
      else if (c > 3) shade = palette.squares[2];
      else if (c > 0) shade = palette.squares[1];

      const isStreak = longestDatesSet.has(d.date);
      if (isStreak) {
        const idx = streakIndex.get(d.date) || 0;
        const delay = (0.5 + (idx / Math.max(1, orderedStreakDates.length)) * 1.4).toFixed(3);
        calMarkup += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sq}" height="${sq}" rx="2.5" fill="${shade}" class="st-day" style="--st-base:${shade};--st-hi:${palette.squares[4]};animation-delay:${delay}s"/>`;
      } else {
        const delay = ((wi / Math.max(1, weeks.length)) * 0.7).toFixed(3);
        calMarkup += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${sq}" height="${sq}" rx="2.5" fill="${shade}" class="cal-day" style="animation-delay:${delay}s"/>`;
      }
    });
  });

  const sx = 960;
  const statsBox = `
    <line x1="938" y1="68" x2="938" y2="${height - 24}" stroke="${palette.border}" stroke-width="1"/>
    <g class="st-meta">
      <text x="${sx}" y="88" font-size="13.5" class="muted">TOTAL CONTRIBUTIONS</text>
      <text x="${sx}" y="118" font-size="28" font-weight="700" class="txt">${total}</text>

      <text x="${sx}" y="154" font-size="13.5" class="muted">LONGEST STREAK</text>
      <text x="${sx}" y="182" font-size="24" font-weight="700" fill="${palette.squares[4]}">${esc(longLabel)}</text>
      <text x="${sx}" y="201" font-size="13.5" class="muted">${esc(longDates)}</text>

      <text x="${sx}" y="232" font-size="13.5" class="muted">CURRENT STREAK</text>
      <text x="${sx}" y="256" font-size="20" font-weight="700" class="txt">${esc(currLabel)}</text>
      <text x="${sx}" y="274" font-size="13" class="muted">${esc(currDates)}</text>
    </g>
  `;

  const extraCss = `
    .cal-day {
      animation: calFade 14s ease-in-out infinite;
    }
    .st-day {
      animation: streakGlow 14s ease-in-out infinite;
    }
    .st-meta {
      animation: metaHold 14s ease-in-out infinite;
    }
    @keyframes calFade {
      0%, 1% { opacity: 0.2; }
      10%, 93% { opacity: 1; }
      97%, 100% { opacity: 0.2; }
    }
    @keyframes streakGlow {
      0%, 1% { opacity: 0.2; fill: var(--st-base); }
      12% { opacity: 1; fill: var(--st-hi); }
      24%, 93% { opacity: 1; fill: var(--st-hi); }
      97%, 100% { opacity: 0.2; fill: var(--st-base); }
    }
    @keyframes metaHold {
      0%, 1% { opacity: 0.78; }
      10%, 95% { opacity: 1; }
      98%, 100% { opacity: 0.78; }
    }
  `;

  const body = `
    ${cardHeaderBar(palette, 'streak', 'yearly contribution calendar', width, data.sample)}
    ${calMarkup}
    ${statsBox}
  `;

  return wrapSvg({ width, height, palette, fontCss, extraCss, body, label: 'Contribution Streak' });
}

async function renderProjectsHeading(palette, font400, font700) {
  const width = 1280;
  const height = 64;
  const fontCss = await embedFonts(font400, font700, 'projects ls ~/projects');
  const body = `
    <rect x="24" y="25" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="44" y="37" font-size="18" font-weight="700" class="txt">projects</text>
    <text x="148" y="37" font-size="15" class="muted">ls ~/projects</text>
  `;
  return wrapSvg({ width, height, palette, fontCss, extraCss: '', body, label: 'Projects heading' });
}

async function renderProjectCard(project, index, palette, font400, font700) {
  const width = 630;
  const height = 210;
  const tags = project.tags || [];
  let allText = `${project.name} ${project.description} ${project.language} ${tags.join(' ')} ->`;
  const fontCss = await embedFonts(font400, font700, allText);

  const langColor = LANG_COLORS[project.language] || palette.squares[3];
  let tagsMarkup = '';
  let tx = 26;
  tags.slice(0, 3).forEach((t) => {
    const tw = Math.max(70, t.length * 9.5 + 22);
    tagsMarkup += `
      <rect x="${tx}" y="152" width="${tw.toFixed(0)}" height="30" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="${(tx + tw / 2).toFixed(1)}" y="172" text-anchor="middle" font-size="13.5" class="muted">${esc(t)}</text>
    `;
    tx += tw + 10;
  });

  // Animated indicator squares top-right
  let miniSquares = '';
  for (let i = 0; i < 4; i += 1) {
    const delay = (0.15 * i + index * 0.1).toFixed(2);
    miniSquares += `<rect x="${width - 88 + i * 15}" y="27" width="11" height="11" rx="2.5" fill="${palette.squares[i + 1]}" class="p-mini" style="animation-delay:${delay}s"/>`;
  }

  const extraCss = `
    .p-mini {
      transform-box: fill-box;
      transform-origin: center;
      animation: miniPulse 14s ease-in-out infinite;
    }
    .p-body {
      animation: pReveal 14s ease-in-out infinite;
    }
    @keyframes miniPulse {
      0%, 2% { opacity: 0.2; transform: scale(0.65); }
      11%, 93% { opacity: 1; transform: scale(1); }
      97%, 100% { opacity: 0.2; transform: scale(0.65); }
    }
    @keyframes pReveal {
      0%, 1% { opacity: 0.8; }
      10%, 95% { opacity: 1; }
      98%, 100% { opacity: 0.8; }
    }
  `;

  const body = `
    <g class="p-body" style="animation-delay:${(index * 0.08).toFixed(2)}s">
      ${miniSquares}
      <text x="26" y="40" font-size="22" font-weight="700" class="txt">${esc(project.name)}</text>
      <text x="26" y="78" font-size="15.5" class="muted">${esc(project.description)}</text>
      <circle cx="33" cy="116" r="6" fill="${langColor}"/>
      <text x="47" y="121" font-size="15.5" font-weight="700" class="txt">${esc(project.language)}</text>
      ${tagsMarkup}
    </g>
  `;

  return wrapSvg({ width, height, palette, fontCss, extraCss, body, label: project.name });
}

async function renderLinkCard(link, index, palette, mode, font400, font700) {
  const width = 300;
  const height = 88;
  const allText = `${link.label} ${link.handle}`;
  const fontCss = await embedFonts(font400, font700, allText);
  const iconColor = mode === 'dark' ? palette.squares[4] : palette.squares[3];
  const iconSvg = getIconSvgData(link.slug, 26, iconColor);

  const extraCss = `
    .lnk-dot {
      animation: dotBlink 14s ease-in-out infinite;
    }
    @keyframes dotBlink {
      0%, 2% { opacity: 0.25; }
      11%, 93% { opacity: 1; }
      97%, 100% { opacity: 0.25; }
    }
  `;

  const body = `
    <rect x="16" y="23" width="42" height="42" rx="9" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <g transform="translate(24, 31)">
      ${iconSvg}
    </g>
    <text x="70" y="40" font-size="17" font-weight="700" class="txt">${esc(link.label)}</text>
    <text x="70" y="60" font-size="13" class="muted">${esc(link.handle)}</text>
    <rect x="${width - 24}" y="39" width="9" height="9" rx="2" fill="${palette.squares[3]}" class="lnk-dot" style="animation-delay:${(index * 0.12).toFixed(2)}s"/>
  `;

  return wrapSvg({ width, height, palette, fontCss, extraCss, body, label: link.label });
}

async function renderFooterCard(palette, font400, font700) {
  const width = 1280;
  const height = 104;
  const allText = '$ git push origin main Everything up-to-date';
  const fontCss = await embedFonts(font400, font700, allText);

  const bars = 24;
  const bx0 = 370;
  const sq = 17;
  const gap = 5;
  let barMarkup = '';
  for (let i = 0; i < bars; i += 1) {
    const x = bx0 + i * (sq + gap);
    const delay = (0.045 * i).toFixed(3);
    const shade = palette.squares[1 + (i % 4)];
    barMarkup += `<rect x="${x}" y="43" width="${sq}" height="${sq}" rx="3.5" fill="${shade}" class="ft-sq" style="animation-delay:${delay}s"/>`;
  }

  const extraCss = `
    .ft-sq {
      animation: ftFill 14s ease-in-out infinite;
    }
    .ft-done {
      animation: ftDone 14s ease-in-out infinite;
    }
    @keyframes ftFill {
      0%, 2% { opacity: 0.15; }
      11%, 93% { opacity: 1; }
      97%, 100% { opacity: 0.15; }
    }
    @keyframes ftDone {
      0%, 10% { opacity: 0.25; }
      14%, 93% { opacity: 1; }
      97%, 100% { opacity: 0.25; }
    }
  `;

  const body = `
    <rect x="28" y="45" width="12" height="12" rx="2.5" fill="${palette.squares[3]}"/>
    <text x="50" y="57" font-size="18" font-weight="700" class="txt">$ git push origin main</text>
    ${barMarkup}
    <text x="${width - 30}" y="57" text-anchor="end" font-size="17.5" font-weight="700" fill="${palette.squares[4]}" class="ft-done">Everything up-to-date</text>
  `;

  return wrapSvg({ width, height, palette, fontCss, extraCss, body, label: 'Footer git push' });
}

function buildReadme(config) {
  const pic = (name, alt, widthAttr = '100%') => `<picture>
    <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
    <img alt="${esc(alt)}" src="profile/cards/${name}-dark.svg" width="${widthAttr}" />
  </picture>`;

  const linkedPic = (name, alt, href, widthAttr) => `<a href="${esc(href)}">${pic(name, alt, widthAttr)}</a>`;

  return `<div align="center">

${pic('header', `${config.headerName} - ${config.role}`)}

${pic('about', 'About me git log')}

${pic('stack', 'Tech stack')}

<p>
  ${pic('stats', 'GitHub stats', '49%')}
  ${pic('languages', 'Most used languages', '49%')}
</p>

${pic('streak', 'Yearly contribution streak')}

${pic('projects-heading', 'Projects')}

<p>
  ${linkedPic('project-1', config.projects[0].name, config.projects[0].url, '49%')}
  ${linkedPic('project-2', config.projects[1].name, config.projects[1].url, '49%')}
</p>
<p>
  ${linkedPic('project-3', config.projects[2].name, config.projects[2].url, '49%')}
  ${linkedPic('project-4', config.projects[3].name, config.projects[3].url, '49%')}
</p>

<p>
  ${linkedPic('link-1', config.links[0].label, config.links[0].url, '23%')}
  ${linkedPic('link-2', config.links[1].label, config.links[1].url, '23%')}
  ${linkedPic('link-3', config.links[2].label, config.links[2].url, '23%')}
  ${linkedPic('link-4', config.links[3].label, config.links[3].url, '23%')}
</p>

${pic('footer', 'git push origin main - Everything up-to-date')}

</div>
`;
}

function buildPreviewHtml(config) {
  const section = (mode) => {
    const bg = mode === 'dark' ? '#0D1117' : '#FFFFFF';
    const fg = mode === 'dark' ? '#F0F6FC' : '#1F2328';
    const border = mode === 'dark' ? '#30363D' : '#D0D7DE';
    return `
      <div class="gh-frame" style="background:${bg};color:${fg};border:1px solid ${border};">
        <div class="gh-bar">${mode.toUpperCase()} MODE PREVIEW (${config.username} / README.md @ 896px)</div>
        <div class="readme-wrap">
          <img src="cards/header-${mode}.svg" width="100%" />
          <img src="cards/about-${mode}.svg" width="100%" />
          <img src="cards/stack-${mode}.svg" width="100%" />
          <div class="pair">
            <img src="cards/stats-${mode}.svg" width="49%" />
            <img src="cards/languages-${mode}.svg" width="49%" />
          </div>
          <img src="cards/streak-${mode}.svg" width="100%" />
          <img src="cards/projects-heading-${mode}.svg" width="100%" />
          <div class="pair">
            <a href="${esc(config.projects[0].url)}"><img src="cards/project-1-${mode}.svg" width="100%" /></a>
            <a href="${esc(config.projects[1].url)}"><img src="cards/project-2-${mode}.svg" width="100%" /></a>
          </div>
          <div class="pair">
            <a href="${esc(config.projects[2].url)}"><img src="cards/project-3-${mode}.svg" width="100%" /></a>
            <a href="${esc(config.projects[3].url)}"><img src="cards/project-4-${mode}.svg" width="100%" /></a>
          </div>
          <div class="quad">
            <a href="${esc(config.links[0].url)}"><img src="cards/link-1-${mode}.svg" width="100%" /></a>
            <a href="${esc(config.links[1].url)}"><img src="cards/link-2-${mode}.svg" width="100%" /></a>
            <a href="${esc(config.links[2].url)}"><img src="cards/link-3-${mode}.svg" width="100%" /></a>
            <a href="${esc(config.links[3].url)}"><img src="cards/link-4-${mode}.svg" width="100%" /></a>
          </div>
          <img src="cards/footer-${mode}.svg" width="100%" />
        </div>
      </div>
    `;
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${esc(config.username)} - Profile Cards Preview</title>
  <style>
    body { margin: 0; padding: 24px; background: #09090b; font-family: system-ui, sans-serif; display: flex; flex-direction: column; gap: 36px; align-items: center; }
    .gh-frame { width: 928px; border-radius: 10px; overflow: hidden; }
    .gh-bar { padding: 10px 16px; font-size: 12px; font-weight: 700; letter-spacing: 0.06em; opacity: 0.75; border-bottom: 1px solid rgba(128,128,128,0.2); }
    .readme-wrap { width: 896px; margin: 16px auto; display: flex; flex-direction: column; gap: 10px; }
    .pair { display: flex; justify-content: space-between; gap: 12px; }
    .pair > a { width: 49%; display: block; }
    .quad { display: flex; justify-content: space-between; gap: 12px; }
    .quad > a { width: 23.5%; display: block; }
    img { display: block; }
  </style>
</head>
<body>
  ${section('dark')}
  ${section('light')}
</body>
</html>`;
}

function validateSvg(svg, name) {
  if (!svg.startsWith('<svg ') || !svg.endsWith('</svg>')) {
    throw new Error(`Invalid SVG root in ${name}`);
  }
  if (/<script\b/i.test(svg)) {
    throw new Error(`Forbidden <script> tag in ${name}`);
  }
}

async function main() {
  const config = JSON.parse(await fs.readFile(configPath, 'utf8'));
  let data;
  try {
    data = JSON.parse(await fs.readFile(dataPath, 'utf8'));
  } catch {
    data = buildSampleData();
  }

  const [font400, font700, portraitGrid] = await Promise.all([
    fs.readFile(FONT_400_PATH),
    fs.readFile(FONT_700_PATH),
    buildPortraitGrid(path.join(rootDir, config.avatar))
  ]);

  await fs.mkdir(cardsDir, { recursive: true });

  const outputs = {};
  for (const mode of ['dark', 'light']) {
    const palette = config.theme[mode];
    outputs[`header-${mode}.svg`] = await renderHeaderCard(config, palette, mode, portraitGrid, font400, font700);
    outputs[`about-${mode}.svg`] = await renderAboutCard(config, palette, font400, font700);
    outputs[`stack-${mode}.svg`] = await renderStackCard(config, palette, mode, font400, font700);
    outputs[`stats-${mode}.svg`] = await renderStatsCard(data, palette, font400, font700);
    outputs[`languages-${mode}.svg`] = await renderLanguagesCard(data, palette, font400, font700);
    outputs[`streak-${mode}.svg`] = await renderStreakCard(data, palette, font400, font700);
    outputs[`projects-heading-${mode}.svg`] = await renderProjectsHeading(palette, font400, font700);
    for (let i = 0; i < config.projects.length; i += 1) {
      outputs[`project-${i + 1}-${mode}.svg`] = await renderProjectCard(config.projects[i], i, palette, font400, font700);
    }
    for (let i = 0; i < config.links.length; i += 1) {
      outputs[`link-${i + 1}-${mode}.svg`] = await renderLinkCard(config.links[i], i, palette, mode, font400, font700);
    }
    outputs[`footer-${mode}.svg`] = await renderFooterCard(palette, font400, font700);
  }

  for (const [file, svg] of Object.entries(outputs)) {
    validateSvg(svg, file);
    await fs.writeFile(path.join(cardsDir, file), svg, 'utf8');
  }

  await fs.writeFile(path.join(rootDir, 'README.md'), buildReadme(config), 'utf8');
  await fs.writeFile(path.join(__dirname, 'preview.html'), buildPreviewHtml(config), 'utf8');

  console.log(`Rendered ${Object.keys(outputs).length} SVG cards (${data.sample ? 'sample data' : 'live GitHub data'}), README.md, and profile/preview.html`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
