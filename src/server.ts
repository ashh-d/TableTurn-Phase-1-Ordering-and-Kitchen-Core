import express from 'express';
import http from 'http';
import path from 'path';
import { Server } from 'socket.io';
import { OrderSource, OrderStatus, Prisma } from '@prisma/client';
import { db } from './db';
import { canUseOutlet, login, requireStaff } from './auth';
import { menuQueue } from './jobs';
import { isSoldOut, release, reserve, today } from './stock';

const app = express();
const server = http.createServer(app);
const io = new Server(server);
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

io.on('connection', (socket) => socket.on('join_station', (room, done) => {
  if (typeof room === 'string') socket.join(room);
  if (typeof done === 'function') done();
}));

type Line = { station: string };
const OPEN: OrderStatus[] = ['PENDING', 'PREPARING'];

// minutes after midnight IST, end exclusive (D13)
const SLOTS: Record<string, [number, number]> = {
  breakfast: [420, 660], lunch: [720, 900], 'b/l': [420, 900], 'all day': [0, 1440],
};
const inSlot = (slot: string) => {
  const d = new Date(Date.now() + 330 * 60000);
  const m = d.getUTCHours() * 60 + d.getUTCMinutes();
  const range = SLOTS[slot.toLowerCase()];
  return !!range && m >= range[0] && m < range[1];
};

const NEXT: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PREPARING', 'CANCELLED'], PREPARING: ['READY', 'CANCELLED'], READY: ['SERVED'], SERVED: [], CANCELLED: [],
};

app.get(['/health', '/api/v1/health'], (_req, res) => { res.json({ status: 'ok' }); });

// open tickets, oldest first: a screen reloads these after every (re)connect
app.get('/api/v1/kitchen/tickets', async (req, res) => {
  const station = String(req.query.station ?? '');
  const outlet = String(req.query.outlet ?? '').toUpperCase();
  if (!station || !outlet) { res.status(400).json({ error: 'outlet and station are required' }); return; }
  const orders = await db.order.findMany({ where: { outlet, status: { in: OPEN } }, orderBy: { createdAt: 'asc' } });
  res.json(orders
    .map((o) => ({ id: o.id, source: o.source, createdAt: o.createdAt, lines: (o.lines as unknown as Line[]).filter((l) => l.station === station) }))
    .filter((t) => t.lines.length));
});

app.get('/api/v1/menu/items/:code', async (req, res) => {
  const item = await db.menuItem.findUnique({ where: { code: String(req.params.code).toUpperCase() }, include: { offers: true } });
  if (!item) { res.status(404).json({ error: 'Item not found' }); return; }
  // same dish has a different code at each outlet
  const offers = await db.menuOffer.findMany({ where: { item: { name: { equals: item.name, mode: 'insensitive' } } } });
  res.json({ ...item, outletPrices: offers.map((o) => ({ outlet: o.outlet, code: o.itemCode, price: Number(o.price), active: o.active })) });
});

app.get('/api/v1/outlets/:outlet/menu', async (req, res) => {
  const offers = await db.menuOffer.findMany({ where: { outlet: String(req.params.outlet).toUpperCase(), active: true }, include: { item: true } });
  res.json(offers.filter((o) => inSlot(o.slot)).map((o) => ({ ...o, soldOut: isSoldOut(o) })));
});

app.post('/api/v1/auth/login', login);

app.post('/api/v1/orders', async (req, res) => {
  const { source, outlet, items } = req.body ?? {};
  const bad = (error: string) => { res.status(400).json({ error }); };
  if (!Object.values(OrderSource).includes(source)) return bad(`source must be one of ${Object.values(OrderSource)}`);
  if (typeof outlet !== 'string' || !Array.isArray(items) || !items.length) return bad('outlet and items are required');

  if (source !== 'TABLE_QR') { // table QR is the only guest source
    const user = await requireStaff(req, res, ['ADMINISTRATOR', 'SITE_MANAGER', 'COUNTER', 'CASHIER']);
    if (!user) return;
    if (!canUseOutlet(user, outlet)) { res.status(404).json({ error: 'Outlet not found' }); return; }
  }

  const lines: { code: string; name: string; qty: number; choice?: string; portion?: string; price: number; station: string }[] = [];
  let total = new Prisma.Decimal(0);
  for (const { code, qty, choice, portion } of items.map((i) => i ?? {})) {
    if (typeof code !== 'string' || !Number.isInteger(qty) || qty < 1 || qty > 100) return bad('each item needs code and qty (1-100)');
    const offer = await db.menuOffer.findUnique({
      where: { itemCode_outlet: { itemCode: code, outlet } }, include: { item: true },
    });
    if (!offer?.active) return bad(`${code} is not available at ${outlet}`);
    if (!inSlot(offer.slot)) return bad(`${code} is not served at this time`);
    if (choice !== undefined && !offer.choices.includes(choice)) return bad(`invalid choice for ${code}`);
    if (portion !== undefined && !offer.portions.includes(portion)) return bad(`invalid portion for ${code}`);
    total = total.plus(offer.price.times(qty)); // client prices are ignored
    lines.push({ code, name: offer.item.name, qty, choice, portion, price: Number(offer.price), station: offer.station });
  }

  // stock and order are saved together or not at all; sorted to avoid deadlocks
  let unavailable = '';
  const order = await db.$transaction(async (tx) => {
    for (const l of [...lines].sort((a, b) => a.code.localeCompare(b.code))) {
      if (!(await reserve(tx, l.code, outlet, l.qty))) { unavailable = l.code; throw new Error('sold out'); }
    }
    return tx.order.create({ data: { source, outlet, total, lines } });
  }).catch((e) => { if (unavailable) return null; throw e; });
  if (!order) { res.status(409).json({ error: `${unavailable} is sold out` }); return; }
  io.to(outlet).emit('stock');
  for (const station of new Set(lines.map((l) => l.station))) {
    io.to(`${outlet}:${station}`).emit('new-ticket', { id: order.id, source, createdAt: order.createdAt, lines: lines.filter((l) => l.station === station) });
  }
  res.status(201).json({ ...order, total: Number(order.total) });
});

app.get('/api/v1/orders/:id', async (req, res) => {
  const order = await db.order.findUnique({ where: { id: String(req.params.id) } });
  if (!order) { res.status(404).json({ error: 'Order not found' }); return; }
  res.json({ ...order, total: Number(order.total) });
});

app.post('/api/v1/orders/:id/status', async (req, res) => {
  const user = await requireStaff(req, res, ['ADMINISTRATOR', 'SITE_MANAGER', 'COUNTER']);
  if (!user) return;
  const id = String(req.params.id);
  const to = req.body?.status as OrderStatus;
  const from = Object.values(OrderStatus).filter((s) => NEXT[s].includes(to));
  const order = await db.order.findUnique({ where: { id } });
  if (!order || !canUseOutlet(user, order.outlet)) { res.status(404).json({ error: 'Order not found' }); return; }
  const count = await db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({ where: { id, status: { in: from } }, data: { status: to } });
    if (count && to === 'CANCELLED') {
      for (const l of order.lines as unknown as { code: string; qty: number }[]) {
        await release(tx, l.code, order.outlet, l.qty, today(order.createdAt));
      }
    }
    return count;
  });
  if (!count) { res.status(409).json({ error: `Cannot change ${order.status} to ${to}` }); return; }
  if (!OPEN.includes(to)) io.emit('ticket-closed', id);
  if (to === 'CANCELLED') io.to(order.outlet).emit('stock');
  res.json({ id, status: to });
});

// mark sold out, or set the daily limit (null = no limit)
app.post('/api/v1/outlets/:outlet/items/:code/stock', async (req, res) => {
  const user = await requireStaff(req, res, ['ADMINISTRATOR', 'SITE_MANAGER', 'COUNTER']);
  if (!user) return;
  const outlet = String(req.params.outlet).toUpperCase();
  const { soldOut, dailyLimit } = req.body ?? {};
  if ((soldOut !== undefined && typeof soldOut !== 'boolean') ||
      (dailyLimit !== undefined && dailyLimit !== null && !(Number.isInteger(dailyLimit) && dailyLimit >= 0))) {
    res.status(400).json({ error: 'soldOut must be true/false; dailyLimit a whole number or null' }); return;
  }
  const { count } = canUseOutlet(user, outlet)
    ? await db.menuOffer.updateMany({ where: { outlet, itemCode: String(req.params.code) }, data: { soldOut, dailyLimit } })
    : { count: 0 };
  if (!count) { res.status(404).json({ error: 'Item not found' }); return; }
  io.to(outlet).emit('stock');
  res.json({ ok: true });
});

const queue = menuQueue();

app.post('/api/v1/imports/menu', async (req, res) => {
  if (!(await requireStaff(req, res, ['ADMINISTRATOR']))) return;
  if (!queue) { res.status(503).json({ error: 'REDIS_URL is not set' }); return; }
  const job = await queue.add('load', {});
  res.status(202).json({ jobId: job.id });
});

app.get('/api/v1/imports/menu/:jobId', async (req, res) => {
  if (!(await requireStaff(req, res, ['ADMINISTRATOR']))) return;
  const job = await queue?.getJob(String(req.params.jobId));
  if (!job) { res.status(404).json({ error: 'Job not found' }); return; }
  res.json({ jobId: job.id, state: await job.getState(), error: job.failedReason, result: job.returnvalue });
});

server.listen(Number(process.env.PORT) || 3000, '0.0.0.0', () => console.log('TableTurn running'));
