import fs from 'fs';
import { parse } from 'csv-parse/sync';
import { db } from './db';

// header names accepted for each field; extend to match the client's file
const COLUMNS = {
  code: ['item id', 'code', 'item code'], outlet: ['outlet', 'site'], station: ['counter', 'station', 'kitchen station'],
  name: ['item', 'name', 'item name'], price: ['price'], veg: ['veg', 'veg/non-veg'], slot: ['slot', 'time slot'],
  active: ['active', 'status'], choices: ['choices'], portions: ['portions', 'portion'],
};
// counter names and codes used in the client file
const STATIONS: Record<string, string> = {
  'north indian': 'North Indian', ni: 'North Indian', 'south indian': 'South Indian', si: 'South Indian',
  chinese: 'Chinese', ch: 'Chinese', biryani: 'Biryani', br: 'Biryani', 'healthy bowls': 'Healthy Bowls', hb: 'Healthy Bowls',
  juice: 'Juice', ju: 'Juice', chaat: 'Chaat', ct: 'Chaat', coffee: 'Coffee', cf: 'Coffee',
};
const list = (v: string) => v.split(/[|;/]/).map((x) => x.trim()).filter(Boolean);

async function main() {
  const file = process.env.MENU_FILE ?? 'data/menu.csv';
  if (!fs.existsSync(file)) return console.warn(`No menu file at ${file}, import skipped`);

  const rows: Record<string, string>[] = parse(fs.readFileSync(file), {
    bom: true, trim: true, skip_empty_lines: true,
    columns: (h: string[]) => h.map((x) => x.trim().toLowerCase()),
  });
  const headers = Object.keys(rows[0] ?? {});
  const col = Object.fromEntries(Object.entries(COLUMNS).map(([k, names]) => [k, names.find((n) => headers.includes(n))]));
  const missing = ['code', 'outlet', 'station', 'name', 'price', 'slot'].filter((k) => !col[k]);
  if (missing.length) throw new Error(`Missing columns ${missing}; file has: ${headers}`);

  let held = 0;
  const seen = new Map<string, string>();
  const report = ['row,code,outlet,result,note'];
  for (const [i, row] of rows.entries()) {
    const get = (k: string) => (col[k] ? row[col[k]!] ?? '' : '');
    const code = get('code');
    const outlet = get('outlet').toUpperCase();
    // accepts 110, "Rs 110", "40/-", "140 incl GST"
    const price = Number(get('price').match(/\d+(\.\d+)?/)?.[0]);
    const station = STATIONS[get('station').toLowerCase()];
    // no unconfirmed prices: keep the item off sale until the client answers (CR-002)
    if (code && outlet && !get('price')) {
      await db.menuOffer.updateMany({ where: { itemCode: code, outlet }, data: { active: false } });
      report.push([i + 2, code, outlet, 'held', 'blank price, awaiting CR-002'].join(','));
      held++;
      continue;
    }
    if (!code || !outlet || !station || !(price > 0)) throw new Error(`Bad data on row ${i + 2}`);

    const data = {
      station,
      price,
      veg: /^(v|veg|y|yes)$/i.test(get('veg')),
      slot: get('slot') || 'All day', // D14
      active: !/^(n|no|inactive)$/i.test(get('active')), // D16
      choices: list(get('choices')),
      portions: list(get('portions')),
    };
    const key = `${code}|${outlet}`;
    const value = JSON.stringify([get('name'), data]);
    if (seen.has(key) && seen.get(key) !== value) throw new Error(`Conflicting duplicate ${key} on row ${i + 2}`);
    const notes = [!get('slot') && 'blank slot = All day (D14)', !data.active && 'inactive'];
    report.push([i + 2, code, outlet, seen.has(key) ? 'duplicate skipped' : 'loaded', notes.filter(Boolean).join('; ')].join(','));
    if (seen.has(key)) continue;
    seen.set(key, value);

    await db.menuItem.upsert({ where: { code }, create: { code, name: get('name') }, update: { name: get('name') } });
    await db.menuOffer.upsert({
      where: { itemCode_outlet: { itemCode: code, outlet } },
      create: { itemCode: code, outlet, ...data },
      update: data,
    });
  }
  fs.writeFileSync(process.env.MENU_REPORT ?? 'menu-row-report.csv', report.join('\n') + '\n');
  console.log(`${rows.length} rows: ${seen.size} loaded, ${held} held, ${rows.length - seen.size - held} duplicates skipped`);
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
