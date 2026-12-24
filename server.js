const express = require('express');
const app = express();

// Health check route (Render isse check karta hai ki app ready hai ya nahi)
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Apka main root route
app.get('/', (req, res) => {
  res.send('Hello from TableTurn!');
});

// PORT ko 0.0.0.0 par listen karo, nahi to Render ko pata nahi chalta
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});
