// Gera os PNGs do PWA a partir de public/favicon.svg usando o Chromium do Playwright.
// Uso: node scripts/gerar-icones.mjs
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
// Playwright fica fora do projeto (instalado globalmente) para não pesar no npm install.
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const alvos = [
  { arquivo: 'pwa-192.png', tam: 192, maskable: false },
  { arquivo: 'pwa-512.png', tam: 512, maskable: false },
  { arquivo: 'pwa-maskable-512.png', tam: 512, maskable: true },
  { arquivo: 'apple-touch-icon.png', tam: 180, maskable: true },
];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const { arquivo, tam, maskable } of alvos) {
  // maskable: fundo cheio e desenho dentro da zona segura (80%)
  const interno = maskable ? Math.round(tam * 0.8) : tam;
  const svgSemCanto = maskable ? svg.replace('rx="14"', 'rx="0"') : svg;
  await page.setViewportSize({ width: tam, height: tam });
  await page.setContent(
    `<body style="margin:0;background:${maskable ? '#0b6e69' : 'transparent'};display:grid;place-items:center;width:${tam}px;height:${tam}px">` +
      `<div style="width:${interno}px;height:${interno}px">${svgSemCanto.replace('<svg ', `<svg width="${interno}" height="${interno}" `)}</div></body>`,
  );
  await page.screenshot({ path: new URL(`../public/${arquivo}`, import.meta.url).pathname, omitBackground: !maskable });
  console.log('gerado', arquivo);
}
await browser.close();
