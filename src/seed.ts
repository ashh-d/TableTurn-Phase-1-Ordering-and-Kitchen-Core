import argon2 from 'argon2';
import { Role } from '@prisma/client';
import { db } from './db';

// test logins: admin, counter-cyb, counter-gachi, counter-nanak
async function main() {
  const password = process.env.SEED_PASSWORD;
  if (!password) return;
  const hash = await argon2.hash(password);
  const company = await db.company.upsert({ where: { id: 'plateful' }, create: { id: 'plateful', name: 'Plateful' }, update: {} });
  const add = (username: string, role: Role, outletId?: string) =>
    db.staff.upsert({ where: { username }, create: { username, password: hash, role, companyId: company.id, outletId }, update: { password: hash } });
  await add('admin', 'ADMINISTRATOR');
  for (const code of ['CYB', 'GACHI', 'NANAK']) {
    const outlet = await db.outlet.upsert({ where: { id: code }, create: { id: code, code, name: code, companyId: company.id }, update: {} });
    await add(`counter-${code.toLowerCase()}`, 'COUNTER', outlet.id);
  }
}

main().catch((e) => { console.error(e.message); process.exitCode = 1; }).finally(() => db.$disconnect());
