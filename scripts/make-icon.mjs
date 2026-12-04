import { Resvg } from '@resvg/resvg-js';
import { writeFileSync } from 'node:fs';
const svg = (bg, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1024 1024">
${bg ? '<rect width="1024" height="1024" fill="#0B1A3A"/>' : ''}
<circle cx="512" cy="512" r="330" fill="none" stroke="#FF7A3A" stroke-width="14" stroke-dasharray="2 34" stroke-linecap="round" opacity=".8"/>
<text x="512" y="560" text-anchor="middle" font-family="Vazirmatn" font-weight="800" font-size="250" fill="#FF7A3A" letter-spacing="-6">1001</text>
<text x="512" y="650" text-anchor="middle" font-family="Vazirmatn" font-weight="700" font-size="62" fill="#FFFFFF" letter-spacing="14">LANGUAGES</text>
<path d="M392 318 q30 -24 60 0 t60 0 t60 0 t60 0" fill="none" stroke="#3FB6C4" stroke-width="16" stroke-linecap="round"/>
</svg>`;
const font = { fontFiles: ['node_modules/vazirmatn/fonts/ttf/Vazirmatn-ExtraBold.ttf', 'node_modules/vazirmatn/fonts/ttf/Vazirmatn-Bold.ttf'], loadSystemFonts: false, defaultFontFamily: 'Vazirmatn' };
const png = (s, w) => new Resvg(s, { fitTo: { mode: 'width', value: w }, font }).render().asPng();
writeFileSync('assets/icon-only.png', png(svg(true, 1024), 1024));
writeFileSync('www/img/icon-192.png', png(svg(true, 192), 192));
// adaptive icon: foreground inside the safe zone, background plain
const fg = svg(false, 1024).replace('<svg ', '<svg ').replace('viewBox="0 0 1024 1024"', 'viewBox="-200 -200 1424 1424"');
writeFileSync('assets/icon-foreground.png', png(fg, 1024));
