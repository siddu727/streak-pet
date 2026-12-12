// Rasterizes scripts/pets/svg/*.svg to assets/pets/*.png.
import { Resvg } from '@resvg/resvg-js';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const SIZE = 384;
const svgDir = new URL('./svg/', import.meta.url);
const out = new URL('../../assets/pets/', import.meta.url);
mkdirSync(out, { recursive: true });
const files = readdirSync(svgDir).filter(f => f.endsWith('.svg'));
for (const f of files) {
  const png = new Resvg(readFileSync(new URL(f, svgDir)), { fitTo: { mode: 'width', value: SIZE } }).render().asPng();
  writeFileSync(new URL(f.replace('.svg', '.png'), out), png);
}
console.log(`${files.length} PNGs in assets/pets`);
