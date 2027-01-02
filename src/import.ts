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

export async function importMenu(file: string) {
  const rows: Record<string, string>[] = parse(fs.readFileSync(file), {
    bom: true, trim: true, skip_empty_lines: true,
    columns: (h: string[]) => h.map((x) => x.trim().toLowerCase()),
  });
  const headers = Object.keys(rows[0] ?? {});
  const col = Object.fromEntries(Object.entries(COLUMNS).map(([k, names]) => [k, names.find((n) => headers.includes(n))]));
  const missing = ['code', 'outlet', 'station', 'name', 'price', 'slot'].filter((k) => !col[k]);
  if (missing.length) throw new Error(`Missing columns ${missing}; file has: ${headers}`);

  const seen = new Map<string, string>();
  const report: { row: number; code: string; outlet: string; result: 'loaded' | 'corrected' | 'left out'; reason: string }[] = [];
  for (const [i, row] of rows.entries()) {
    const get = (k: string) => (col[k] ? row[col[k]!] ?? '' : '');
    const code = get('code');
    const outlet = get('outlet').toUpperCase();
    // accepts 110, "Rs 110", "40/-", "140 incl GST"
    const price = Number(get('price').match(/\d+(\.\d+)?/)?.[0]);
    const station = STATIONS[get('station').toLowerCase()];
    const add = (result: 'loaded' | 'corrected' | 'left out', reason: string) => {
      report.push({ row: i + 2, code, outlet, result, reason });
      console.log(`row ${i + 2} ${code} ${outlet}: ${result}${reason ? ` (${reason})` : ''}`);
    };

    // no unconfirmed prices: keep the item off sale until the client answers (CR-002)
    if (code && outlet && !get('price')) {
      await db.menuOffer.updateMany({ where: { itemCode: code, outlet }, data: { active: false } });
      add('left out', 'blank price, awaiting CR-002');
      continue;
    }
    if (!code || !outlet || !station || !(price > 0)) { add('left out', 'missing or unreadable code, site, counter or price'); continue; }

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
    if (seen.has(key)) { add('left out', seen.get(key) === value ? 'duplicate row' : 'conflicts with an earlier row'); continue; }
    seen.set(key, value);

    await db.menuItem.upsert({ where: { code }, create: { code, name: get('name') }, update: { name: get('name') } });
    await db.menuOffer.upsert({
      where: { itemCode_outlet: { itemCode: code, outlet } },
      create: { itemCode: code, outlet, ...data },
      update: data,
    });

    const fixes = [
      get('price') !== String(price) && `price "${get('price')}" read as ${price}`,
      get('station') !== station && `counter "${get('station')}" read as ${station}`,
      get('veg') !== (data.veg ? 'Veg' : 'Non-veg') && `veg mark "${get('veg')}" read as ${data.veg ? 'Veg' : 'Non-veg'}`,
      !get('slot') && 'blank slot set to All day',
    ].filter(Boolean).join('; ');
    add(fixes ? 'corrected' : 'loaded', [fixes, !data.active && 'inactive'].filter(Boolean).join('; '));
  }

  const counts = { rows: rows.length, loaded: 0, corrected: 0, 'left out': 0 };
  report.forEach((r) => counts[r.result]++);
  console.log('Menu load', JSON.stringify(counts));
  return { counts, report };
}

// command line use, run at startup
if (require.main === module) {
  const file = process.env.MENU_FILE ?? 'data/menu.csv';
  (fs.existsSync(file) ? importMenu(file) : Promise.resolve(console.warn(`No menu file at ${file}, import skipped`)))
    .catch((e) => { console.error(e.message); process.exitCode = 1; })
    .finally(() => db.$disconnect());
}
