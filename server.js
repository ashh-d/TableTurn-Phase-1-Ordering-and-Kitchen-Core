const express = require('express');
const app = express();

app.use(express.json());

// Main Health Check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// API Health Check
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/', (req, res) => {
  res.send('TableTurn Server is Live!');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
