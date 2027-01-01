import { writeFileSync } from 'node:fs';
const { FISH_ART } = await import(`${process.env.REPO}/art/fish.mjs`);
writeFileSync('fish.json', JSON.stringify(FISH_ART,(k,v)=>['marks','front','top','mouth'].includes(k)?undefined:v));
