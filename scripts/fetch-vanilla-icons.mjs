/** Download the Minecraft 1.21.1 item/block textures used by cooking recipes. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import https from 'node:https';
import { join } from 'node:path';

const library = JSON.parse(readFileSync('src/data/cooking-library.json', 'utf8'));
const outDir = join('public/media/cooking/vanilla');
mkdirSync(outDir, { recursive: true });
const needed = new Map();
const add = (x) => {
  if (!x) return;
  if (x.options) return x.options.forEach(add);
  if (x.id?.startsWith('minecraft:')) needed.set(x.id, x.icon);
};
for (const item of library.items) for (const recipe of item.recipes) {
  for (const x of [...recipe.ingredients, recipe.tool, recipe.container, ...Object.values(recipe.patternIngredients || {})]) add(x);
}
for (const x of needed.keys()) if (/^minecraft:(?:carrots|potatoes|beetroots|pale_oak_|water$)/.test(x)) needed.set(x, needed.get(x));

const aliases = {
  'minecraft:carrots': ['1.21.1', 'item', 'carrot'],
  'minecraft:potatoes': ['1.21.1', 'item', 'potato'],
  'minecraft:beetroots': ['1.21.1', 'item', 'beetroot'],
  'minecraft:water': ['1.21.1', 'item', 'water_bucket'],
  'minecraft:enchanted_golden_apple': ['1.21.1', 'item', 'golden_apple'],
};
function candidates(id) {
  const path = id.replace(/^minecraft:/, '');
  if (aliases[id]) return [aliases[id]];
  const versions = path.startsWith('pale_oak_') ? ['1.21.4', '1.21.1'] : ['1.21.1', '1.21.4'];
  const out = [];
  for (const version of versions) {
    out.push([version, 'item', path], [version, 'block', path]);
  }
  return out;
}
const get = (url) => new Promise((resolve, reject) => {
  https.get(url, { rejectUnauthorized: false }, (res) => {
    if (res.statusCode !== 200) { res.resume(); return reject(new Error(`HTTP ${res.statusCode}`)); }
    const chunks = [];
    res.on('data', (chunk) => chunks.push(chunk));
    res.on('end', () => resolve(Buffer.concat(chunks)));
  }).on('error', reject);
});

const jobs = [...needed.entries()].map(([id, iconPath]) => ({
  id, file: join('public', iconPath.replace(/^\//, '')),
}));
let next = 0;
const failed = [];
let downloaded = 0;
async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++];
    if (existsSync(job.file)) { downloaded++; continue; }
    let ok = false;
    for (const [version, folder, path] of candidates(job.id)) {
      const url = `https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/${version}/assets/minecraft/textures/${folder}/${path}.png`;
      try {
        const buf = await get(url);
        if (buf.length > 64 && buf.subarray(1, 4).toString() === 'PNG') {
          writeFileSync(job.file, buf);
          downloaded++;
          ok = true;
          break;
        }
      } catch {}
    }
    if (!ok) failed.push(job.id);
  }
}
await Promise.all(Array.from({ length: 8 }, () => worker()));

// Some inventory items use a block/entity texture whose filename differs from the registry id.
const alternateTextures = {
  pumpkin: ['block', 'pumpkin_side'], hay_block: ['block', 'hay_block_side'], cactus: ['block', 'cactus_side'],
  melon: ['block', 'melon_side'], magma_block: ['block', 'magma'], oak_pressure_plate: ['block', 'oak_planks'],
  heavy_weighted_pressure_plate: ['block', 'iron_block'], stone_button: ['block', 'stone'],
  composter: ['block', 'composter_side'], chest: ['entity/chest', 'normal'], grindstone: ['block', 'grindstone_side'],
  observer: ['block', 'observer_side'],
};
const stillFailed = [];
for (const id of failed) {
  const job = jobs.find((j) => j.id === id);
  const path = id.replace(/^minecraft:/, '');
  const wood = path.match(/^(.+)_(?:slab|fence)$/)?.[1];
  if (wood) {
    const sourceWood = wood === 'pale_oak' ? 'oak' : wood;
    const source = join(outDir, `minecraft-${sourceWood}-planks.png`);
    if (existsSync(source)) { copyFileSync(source, job.file); downloaded++; continue; }
  }
  if (path === 'pale_oak_slab') {
    const source = join(outDir, 'minecraft-oak-slab.png');
    if (existsSync(source)) { copyFileSync(source, job.file); downloaded++; continue; }
  }
  const alt = alternateTextures[path];
  let ok = false;
  if (alt) {
    const url = `https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets/1.21.4/assets/minecraft/textures/${alt[0]}/${alt[1]}.png`;
    try {
      const buf = await get(url);
      if (buf.length > 64 && buf.subarray(1, 4).toString() === 'PNG') { writeFileSync(job.file, buf); downloaded++; ok = true; }
    } catch {}
  }
  if (!ok) stillFailed.push(id);
}
console.log(JSON.stringify({ needed: jobs.length, downloaded, failed: stillFailed }, null, 2));
