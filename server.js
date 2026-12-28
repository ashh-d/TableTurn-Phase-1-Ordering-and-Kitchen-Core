const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static(__dirname)); // serve kitchen.html

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/api/v1/health', (req, res) => res.json({ status: 'ok' }));

// Kitchen station join
io.on('connection', (socket) => {
  socket.on('join_station', (station) => socket.join(station));
});

// Orders store
const orders = [];

app.post('/api/v1/orders', (req, res) => {
  const { source, station, items, total } = req.body;
  const order = { id: 'ord_' + Date.now(), source, station, items, total, status: 'pending' };
  orders.push(order);

  // Send ONLY to that station (within 2 seconds)
  io.to(station).emit('new-ticket', order);

  res.status(201).json(order);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => console.log(`Running on ${PORT}`));
