const express = require('express');
const app = express();

app.use(express.json());

// Client Menu Data (Excel sample items: P303, P333, P316)
const menuItems = [
  { code: 'P303', site: 'GACHI', counter: 'North Indian', item: 'Paneer Butter Masala + 2 Roti', price: 140, veg: true, slot: 'All day', active: true },
  { code: 'P333', site: 'NANAK', counter: 'Chinese', item: 'Hakka Noodles', price: 110, veg: true, slot: 'All day', active: true },
  { code: 'P316', site: 'NANAK', counter: 'South Indian', item: 'Masala Dosa', price: 70, veg: true, slot: 'All day', active: true },
  { code: 'P395', site: 'CYB', counter: 'Coffee', item: 'Cold Coffee', price: 90, veg: true, slot: 'All day', active: true }
];

// Health Routes
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/v1/health', (req, res) => res.json({ status: 'ok' }));

// Get Menu by Outlet Route
app.get('/api/v1/outlets/:outletCode/menu', (req, res) => {
  const { outletCode } = req.params;
  const items = menuItems.filter(m => m.site.toUpperCase() === outletCode.toUpperCase());
  res.json({ outlet: outletCode, items });
});

// Get Single Item by Code Route
app.get('/api/v1/menu/items/:code', (req, res) => {
  const item = menuItems.find(m => m.code.toUpperCase() === req.params.code.toUpperCase());
  if (!item) return res.status(404).json({ error: 'Item not found' });
  res.json(item);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
