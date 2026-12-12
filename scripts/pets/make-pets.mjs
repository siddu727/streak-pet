// Draws every pet as an SVG sticker: species × mood × stage, plus eggs and a grave.
// Usage: node scripts/pets/make-pets.mjs   then   node scripts/pets/render-pngs.mjs
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = new URL('./svg/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const INK = '#2B2140';
const SW = 10; // outline width

const SPECIES = {
  blob: { body: '#FFD43B', shade: '#F5B700', belly: '#FFF3BF', extra: 'chick' },
  cat: { body: '#FF9F43', shade: '#E8792A', belly: '#FFE8CC', extra: 'cat' },
  pup: { body: '#E8C39E', shade: '#C99A6B', belly: '#FFF4E6', extra: 'pup' },
  axolotl: { body: '#FFA8C5', shade: '#F07AA3', belly: '#FFE3EE', extra: 'axolotl' },
  phoenix: { body: '#FF6B4A', shade: '#E0442A', belly: '#FFD8A8', extra: 'phoenix' },
  dragon: { body: '#5CCB7A', shade: '#36A257', belly: '#D3F9D8', extra: 'dragon' },
};

const ow = (w = SW, c = INK) => `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const o = ow();

// Things drawn behind the body (wings, tails, gills, back spikes).
function behind(sp) {
  const { body, shade } = SPECIES[sp];
  switch (SPECIES[sp].extra) {
    case 'cat': return `<path d="M372 380 C450 380 470 300 430 260" fill="none" stroke="${INK}" stroke-width="44" stroke-linecap="round"/><path d="M372 380 C450 380 470 300 430 260" fill="none" stroke="${body}" stroke-width="26" stroke-linecap="round"/>`;
    case 'pup': return `<path d="M380 370 C430 360 440 320 425 300" fill="none" stroke="${INK}" stroke-width="40" stroke-linecap="round"/><path d="M380 370 C430 360 440 320 425 300" fill="none" stroke="${shade}" stroke-width="22" stroke-linecap="round"/>`;
    case 'axolotl': return [-1, 1].map(s => [0, 1, 2].map(i => {
      const x = 256 + s * 150, y = 170 + i * 48, ex = 256 + s * (215 - i * 6), ey = y - 30 + i * 14;
      return `<path d="M${x} ${y} Q${(x + ex) / 2} ${ey - 25} ${ex} ${ey} Q${(x + ex) / 2 + s * 10} ${ey + 20} ${x} ${y + 18} Z" fill="${shade}" ${o}/>`;
    }).join('')).join('');
    case 'phoenix': return [-1, 1].map(s => `<path d="M${256 + s * 130} 300 C${256 + s * 230} 250 ${256 + s * 240} 180 ${256 + s * 205} 150 C${256 + s * 200} 210 ${256 + s * 170} 240 ${256 + s * 150} 250 Z" fill="${shade}" ${o}/>`).join('')
      + `<path d="M226 440 L200 490 L240 460 L256 500 L272 460 L312 490 L286 440 Z" fill="#FFC145" ${o}/>`;
    case 'dragon': return `<path d="M370 400 C450 420 480 360 470 320" fill="none" stroke="${INK}" stroke-width="42" stroke-linecap="round" stroke-linejoin="round"/><path d="M370 400 C450 420 480 360 470 320" fill="none" stroke="${body}" stroke-width="24" stroke-linecap="round"/>`
      + [-1, 1].map(s => `<path d="M${256 + s * 120} 270 C${256 + s * 210} 210 ${256 + s * 230} 150 ${256 + s * 200} 130 C${256 + s * 190} 175 ${256 + s * 165} 195 ${256 + s * 140} 205 Z" fill="${shade}" ${o}/>`).join('');
    default: return [-1, 1].map(s => `<ellipse cx="${256 + s * 150}" cy="320" rx="38" ry="58" transform="rotate(${s * 25} ${256 + s * 150} 320)" fill="${shade}" ${o}/>`).join('');
  }
}

// Things drawn on top of the head (ears, horns, crest, tuft).
function head(sp) {
  const { body, shade, belly } = SPECIES[sp];
  switch (SPECIES[sp].extra) {
    case 'cat': return [-1, 1].map(s => `<path d="M${256 + s * 70} 140 L${256 + s * 125} 55 L${256 + s * 150} 175 Z" fill="${body}" ${o}/><path d="M${256 + s * 92} 140 L${256 + s * 122} 90 L${256 + s * 134} 155 Z" fill="#FFB3C1"/>`).join('');
    case 'pup': return [-1, 1].map(s => `<path d="M${256 + s * 95} 130 C${256 + s * 190} 110 ${256 + s * 200} 220 ${256 + s * 165} 270 C${256 + s * 140} 250 ${256 + s * 120} 200 ${256 + s * 95} 130 Z" fill="${shade}" ${o}/>`).join('');
    case 'phoenix': return `<path d="M236 120 C210 80 230 50 250 30 C250 70 270 70 280 40 C300 70 290 100 276 120 Z" fill="#FFC145" ${o}/>`;
    case 'dragon': return [-1, 1].map(s => `<path d="M${256 + s * 70} 125 C${256 + s * 90} 80 ${256 + s * 120} 60 ${256 + s * 140} 55 C${256 + s * 130} 90 ${256 + s * 120} 115 ${256 + s * 110} 140 Z" fill="${belly}" ${o}/>`).join('');
    case 'chick': return `<path d="M246 105 C230 70 250 55 262 60 C255 80 275 80 282 70 C290 90 275 105 266 108" fill="${body}" ${o}/>`;
    default: return '';
  }
}

function face(sp, mood) {
  const happy = mood === 'happy';
  const eyes = [-1, 1].map(s => {
    const x = 256 + s * 62, y = 225;
    if (happy) return `<ellipse cx="${x}" cy="${y}" rx="26" ry="32" fill="${INK}"/><circle cx="${x + 9}" cy="${y - 12}" r="10" fill="#fff"/><circle cx="${x - 9}" cy="${y + 10}" r="4" fill="#fff"/>`;
    // sad: big wet eyes, brows tilted up toward the middle
    return `<ellipse cx="${x}" cy="${y + 6}" rx="24" ry="28" fill="${INK}"/><circle cx="${x + 8}" cy="${y - 4}" r="11" fill="#fff"/><circle cx="${x - 8}" cy="${y + 16}" r="5" fill="#fff"/>`
      + `<path d="M${x - s * 30} ${y - 54} L${x + s * 26} ${y - 40}" ${ow(9)} fill="none"/>`;
  }).join('');
  const blush = [-1, 1].map(s => `<ellipse cx="${256 + s * 105}" cy="275" rx="26" ry="15" fill="#FF6B9A" opacity="${happy ? 0.55 : 0.3}"/>`).join('');
  const x = SPECIES[sp].extra;
  let mouth;
  if (x === 'chick' || x === 'phoenix') mouth = happy
    ? `<path d="M232 262 L280 262 L256 296 Z" fill="#FF922B" ${ow(8)}/>`
    : `<path d="M236 275 L276 275 L256 296 Z" fill="#FF922B" ${ow(8)}/>`;
  else {
    const nose = x === 'pup' ? `<ellipse cx="256" cy="262" rx="20" ry="14" fill="${INK}"/>` : x === 'cat' ? `<path d="M244 258 L268 258 L256 270 Z" fill="#FF6B9A"/>` : '';
    mouth = nose + (happy
      ? `<path d="M222 280 Q238 300 256 284 Q274 300 290 280" fill="none" ${ow(8)}/>` + (x === 'pup' ? `<path d="M244 292 Q256 330 268 292 Z" fill="#FF6B81" ${ow(6)}/>` : '')
      : `<path d="M228 300 Q256 280 284 300" fill="none" ${ow(8)}/>`);
  }
  const whiskers = x === 'cat' ? [-1, 1].map(s => `<path d="M${256 + s * 120} 262 L${256 + s * 170} 252 M${256 + s * 120} 280 L${256 + s * 172} 284" ${ow(6)}/>`).join('') : '';
  const tear = happy ? '' : `<path d="M330 262 C322 280 318 292 330 300 C342 292 338 280 330 262 Z" fill="#74C0FC" stroke="#1C7ED6" stroke-width="4"/>`;
  return eyes + blush + whiskers + mouth + tear;
}

function creature(sp, mood, adult) {
  const { body, shade, belly } = SPECIES[sp];
  const squash = mood === 'sad' ? 'translate(0 18) scale(1 0.96)' : '';
  const feet = [-1, 1].map(s => `<ellipse cx="${256 + s * 70}" cy="440" rx="44" ry="26" fill="${shade}" ${o}/>`).join('');
  const spikes = SPECIES[sp].extra === 'dragon' ? [0, 1, 2].map(i => `<path d="M${200 + i * 56} ${108 - (i === 1 ? 6 : 0)} L${228 + i * 56} ${70 - (i === 1 ? 10 : 0)} L${256 + i * 56} ${108 - (i === 1 ? 6 : 0)} Z" fill="${shade}" ${ow(8)}/>`).join('') : '';
  const stripes = SPECIES[sp].extra === 'cat' ? `<path d="M226 120 L232 150 M256 112 L256 146 M286 120 L280 150" ${ow(12, shade)}/>` : '';
  const crown = adult ? `<g transform="translate(0 ${SPECIES[sp].extra === 'cat' || SPECIES[sp].extra === 'dragon' ? -10 : 0})"><path d="M196 96 L208 40 L240 74 L256 30 L272 74 L304 40 L316 96 Z" fill="#FFD43B" ${ow(8)}/><circle cx="256" cy="70" r="9" fill="#FF6B9A"/></g>` : '';
  const sparkles = adult && mood === 'happy' ? `<path d="M92 120 l8 20 20 8 -20 8 -8 20 -8 -20 -20 -8 20 -8z M420 90 l6 15 15 6 -15 6 -6 15 -6 -15 -15 -6 15 -6z" fill="#FFE066" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` : '';
  return `<g transform="${squash}">${behind(sp)}${feet}${head(sp)}
<path d="M256 100 C380 100 420 200 418 300 C416 400 350 450 256 450 C162 450 96 400 94 300 C92 200 132 100 256 100 Z" fill="${body}" ${o}/>
${spikes}${stripes}
<ellipse cx="256" cy="360" rx="104" ry="78" fill="${belly}"/>
${face(sp, mood)}${crown}</g>${sparkles}`;
}

const egg = sp => {
  const { body, shade } = SPECIES[sp];
  return `<ellipse cx="256" cy="470" rx="120" ry="18" fill="${INK}" opacity="0.15"/>
<path d="M256 60 C350 60 410 210 410 320 C410 420 340 470 256 470 C172 470 102 420 102 320 C102 210 162 60 256 60 Z" fill="#FFF8F0" ${o}/>
<circle cx="200" cy="200" r="30" fill="${body}"/><circle cx="320" cy="300" r="40" fill="${shade}"/><circle cx="220" cy="380" r="22" fill="${body}"/><circle cx="330" cy="170" r="16" fill="${shade}"/>
<path d="M150 290 L190 270 L215 300 L250 265 L280 300 L315 270 L360 292" fill="none" ${ow(8)}/>
<ellipse cx="190" cy="150" rx="22" ry="40" transform="rotate(25 190 150)" fill="#fff" opacity="0.8"/>`;
};
const grave = `<ellipse cx="256" cy="460" rx="170" ry="26" fill="#5C7C4B" ${o}/>
<path d="M150 450 L150 210 C150 120 362 120 362 210 L362 450 Z" fill="#ADB5BD" ${o}/>
<path d="M226 230 L286 230 M256 200 L256 320" ${ow(16, "#495057")}/>
<path d="M120 455 q10 -30 20 0 M380 455 q10 -30 20 0" fill="none" stroke="#2F9E44" stroke-width="8" stroke-linecap="round"/>
<circle cx="390" cy="410" r="14" fill="#FF8787" ${ow(5)}/>`;

const svg = inner => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${inner}</svg>\n`;
const files = [];
for (const sp of Object.keys(SPECIES)) {
  for (const mood of ['happy', 'sad']) for (const stage of ['baby', 'adult']) files.push([`${sp}-${stage}-${mood}`, creature(sp, mood, stage === 'adult')]);
  files.push([`${sp}-egg`, egg(sp)]);
}
files.push(['grave', grave]);
for (const [name, inner] of files) writeFileSync(new URL(`${name}.svg`, OUT), svg(inner));
console.log(`${files.length} pets drawn`);
