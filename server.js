const express = require('express');
const app = express();

app.use(express.json());

// Mock DB for Multi-Tenant & RBAC validation
const companies = [{ id: 'comp-plateful', name: 'Plateful' }];
const outlets = [
  { id: 'outlet-cyb', companyId: 'comp-plateful', code: 'CYB', name: 'Cyber Towers' },
  { id: 'outlet-gachi', companyId: 'comp-plateful', code: 'GACHI', name: 'Gachibowli' }
];
const staffUsers = [
  { id: 'u1', companyId: 'comp-plateful', username: 'admin1', role: 'ADMINISTRATOR' },
  { id: 'u2', companyId: 'comp-plateful', username: 'counter1', role: 'COUNTER' }
];

// Health Route
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/v1/health', (req, res) => res.json({ status: 'ok' }));

// Multi-Tenant Guarded Outlet Route (Returns 404 for wrong company ID)
app.get('/api/v1/companies/:companyId/outlets/:outletId', (req, res) => {
  const { companyId, outletId } = req.params;
  const outlet = outlets.find(o => o.id === outletId && o.companyId === companyId);
  
  if (!outlet) {
    return res.status(404).json({ error: 'Not found or cross-company access denied' });
  }
  res.json(outlet);
});

// Role-Based Action Route (RBAC Test)
app.post('/api/v1/staff/action', (req, res) => {
  const { role, action } = req.body;
  const allowedActions = {
    ADMINISTRATOR: ['all'],
    SITE_MANAGER: ['sold_out', 'refunds', 'day_close'],
    COUNTER: ['view_tickets'],
    CASHIER: ['topup', 'help'],
    ACCOUNTS: ['bills', 'reports'],
    COMPANY_VIEWER: ['view_company_bills']
  };

  if (!allowedActions[role] || (!allowedActions[role].includes(action) && !allowedActions[role].includes('all'))) {
    return res.status(403).json({ error: 'Forbidden action for this role' });
  }
  res.json({ success: true, message: `Action ${action} permitted for ${role}` });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
