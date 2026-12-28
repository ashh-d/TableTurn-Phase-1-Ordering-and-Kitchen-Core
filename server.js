const express = require('express');
const app = express();
app.use(express.json());

// Menu (server-side prices)
const menuItems = [
  { code: 'P303', name: 'Paneer Butter Masala', price: 140 },
  { code: 'P333', name: 'Hakka Noodles', price: 110 },
  { code: 'P316', name: 'Masala Dosa', price: 70 },
  { code: 'P395', name: 'Cold Coffee', price: 90 }
];

// Allowed order sources
const allowedSources = ['counter', 'captain', 'table_qr', 'order_desk'];

// Allowed status flow
const statusFlow = {
  pending:   ['preparing'],
  preparing: ['ready'],
  ready:     ['completed'],
  completed: []
};

// In-memory orders
const orders = [];

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/v1/health', (req, res) => res.json({ status: 'ok' }));

// CREATE ORDER (source + server-side total)
app.post('/api/v1/orders', (req, res) => {
  const { source, items } = req.body;

  if (!allowedSources.includes(source)) {
    return res.status(400).json({ error: 'Invalid source' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Items required' });
  }

  let total = 0;
  const lines = [];
  for (const it of items) {
    const m = menuItems.find(x => x.code.toUpperCase() === it.code.toUpperCase());
    if (!m) return res.status(400).json({ error: `Item ${it.code} not found` });
    const qty = it.qty || 1;
    total += m.price * qty; // SERVER calculates, client price ignored
    lines.push({ code: m.code, name: m.name, qty, unitPrice: m.price });
  }

  const order = {
    id: 'ord_' + Date.now(),
    source,
    lines,
    total,
    status: 'pending',
    createdAt: new Date().toISOString()
  };
  orders.push(order);
  res.status(201).json(order);
});

// CHANGE STATUS (illegal changes blocked)
app.post('/api/v1/orders/:id/status', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  const { status } = req.body;
  const allowed = statusFlow[order.status] || [];
  if (!allowed.includes(status)) {
    return res.status(400).json({
      error: `Illegal status change: ${order.status} -> ${status}`,
      currentStatus: order.status
    });
  }
  order.status = status;
  res.json(order);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => console.log(`Running on ${PORT}`));
