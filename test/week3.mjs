// needs a running app: node test/week3.mjs
import assert from 'node:assert';
const U = process.env.URL ?? 'http://localhost:3000';
let token = '';
const call = async (path, body) => {
  const r = await fetch(U + path, {
    method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
  });
  return { ...(await r.json()), http: r.status };
};
token = (await call('/api/v1/auth/login', { username: 'admin', password: process.env.SEED_PASSWORD ?? 'local-dev-only' })).token;

const stock = (body) => call('/api/v1/outlets/NANAK/items/P333/stock', body);
const order = () => call('/api/v1/orders', { source: 'TABLE_QR', outlet: 'NANAK', items: [{ code: 'P333', qty: 1 }] });
const sold = async () => {
  const menu = await (await fetch(`${U}/api/v1/outlets/NANAK/menu`)).json();
  const o = menu.find((x) => x.itemCode === 'P333');
  return o.soldDate === new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10) ? o.soldCount : 0;
};
for (let i = 0; i < 20; i++) {
  await stock({ soldOut: false, dailyLimit: (await sold()) + 1 }); // one left
  const codes = (await Promise.all([order(), order()])).map((r) => r.http).sort();
  assert.deepStrictEqual(codes, [201, 409], `run ${i}: ${codes}`);
}
await stock({ dailyLimit: null });
console.log('PASS: 20/20 last-item races accepted exactly one order');

const load = async () => {
  const { jobId } = await call('/api/v1/imports/menu', {});
  assert(jobId, 'no job id');
  for (let i = 0; i < 60; i++) {
    const job = await call(`/api/v1/imports/menu/${jobId}`);
    if (job.state === 'completed') return job.result;
    assert(job.state !== 'failed', job.error);
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('job timed out');
};
const first = await load();
assert.deepStrictEqual(await load(), first);
console.log('PASS: two loads gave the same report', first.counts);
