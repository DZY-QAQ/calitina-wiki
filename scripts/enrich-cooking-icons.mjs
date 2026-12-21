/** Fill rendered block icons: MC Encyclopedia 32px art first, then a representative pack texture. */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.cwd();
const resourcesArg = process.argv.find((x) => x.startsWith('--resources='))?.split('=')[1];
const resources = resourcesArg || process.env.COOKING_RESOURCES || 'D:/server_test/lophine263/plugins/CraftEngine/resources';
const dataFile = join(root, 'src/data/cooking-library.json');
const library = JSON.parse(readFileSync(dataFile, 'utf8'));
const outDir = join(root, 'public/media/cooking/items');
mkdirSync(outDir, { recursive: true });

const fallbackTextures = {
  'farmersdelight:egg_carton': 'farmersdelight/resourcepack/assets/farmersdelight/textures/block/egg_carton_top.png',
  'farmersdelight:organic_compost': 'farmersdelight/resourcepack/assets/farmersdelight/textures/block/organic_compost_stage3.png',
  'crabbersdelight:worm_bin': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/worm_bin_side.png',
  'crabbersdelight:stripped_palm_wood': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/stripped_palm_log.png',
  'crabbersdelight:salmon_barrel': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/salmon_barrel_top.png',
  'crabbersdelight:pufferfish_barrel': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/pufferfish_barrel_top.png',
  'crabbersdelight:tropical_fish_barrel': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/tropical_fish_barrel_top.png',
  'crabbersdelight:cod_barrel': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/cod_barrel_top.png',
  'crabbersdelight:sea_pickle_crate': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/sea_pickle_crate_top.png',
  'crabbersdelight:palm_wood': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/palm_log.png',
  'crabbersdelight:palm_cabinet': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/palm_cabinet_front.png',
  'crabbersdelight:palm_stairs': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/palm_planks.png',
  'crabbersdelight:palm_pressure_plate': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/palm_planks.png',
  'crabbersdelight:palm_fence_gate': 'crabbersdelight/resourcepack/assets/crabbersdelight/textures/block/palm_planks.png',
};

const missing = library.items.filter((item) => item.icon === '/media/vanilla/java-farm.png');
let fetched = 0;
let copied = 0;
const failed = [];
for (const item of missing) {
  const dest = join(outDir, `${item.slug}.png`);
  let ok = false;
  if (item.mcmodId) {
    try {
      const id = String(item.mcmodId);
      const url = `https://i.mcmod.cn/item/icon/32x32/${id.slice(0, 2)}/${id}.png`;
      const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 CalitinaWikiBuilder/1.0', referer: `https://www.mcmod.cn/item/${id}.html` } });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length > 64 && buf.subarray(1, 4).toString() === 'PNG') {
          writeFileSync(dest, buf);
          fetched++;
          ok = true;
        }
      }
    } catch {}
  }
  if (!ok) {
    const source = join(resources, fallbackTextures[item.id] || '');
    if (fallbackTextures[item.id] && existsSync(source)) {
      copyFileSync(source, dest);
      copied++;
      ok = true;
    }
  }
  if (ok) item.icon = `/media/cooking/items/${item.slug}.png`;
  else failed.push(item.id);
}
writeFileSync(dataFile, JSON.stringify(library, null, 2));
console.log(JSON.stringify({ missing: missing.length, fetched, copied, failed }, null, 2));
