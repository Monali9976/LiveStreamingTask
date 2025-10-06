require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const Chat = require('./models/Chat');
const Participant = require('./models/Participant');
const jwt = require('jsonwebtoken');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/rooms', roomRoutes);

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

const rooms = {};

io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    socket.user = { id: payload.id, username: payload.username };
  } catch (e) { }
  next();
});

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);

  socket.on('join-room', async ({ roomId, username }) => {
    socket.join(roomId);
    socket.username = username || (socket.user && socket.user.username) || 'Anonymous';
    if (!rooms[roomId]) rooms[roomId] = [];
    rooms[roomId].push({ socketId: socket.id, username: socket.username, joinedAt: new Date() });
    await Participant.create({ roomId, username: socket.username, joinedAt: new Date(), socketId: socket.id });
    io.to(roomId).emit('participants', rooms[roomId].map(p => p.socketId));
    socket.to(roomId).emit('user-joined', { socketId: socket.id, username: socket.username });
  });

  socket.on('signal', ({ to, data }) => {
    io.to(to).emit('signal', { from: socket.id, data });
  });

  socket.on('chat-message', async (payload) => {
    const { roomId, text } = payload;
    const chat = await Chat.create({ roomId, username: socket.username || 'Anonymous', text, timestamp: new Date() });
    io.to(roomId).emit('chat-message', chat);
  });

  socket.on('whiteboard-data', ({ roomId, payload }) => {
    socket.to(roomId).emit('whiteboard-data', payload);
  });

  socket.on('disconnecting', async () => {
    const roomsJoined = Array.from(socket.rooms).filter(r => r !== socket.id);
    for (const roomId of roomsJoined) {
      rooms[roomId] = (rooms[roomId] || []).filter(p => p.socketId !== socket.id);
      await Participant.findOneAndUpdate({ socketId: socket.id }, { leftAt: new Date() });
      socket.to(roomId).emit('user-left', { socketId: socket.id });
      io.to(roomId).emit('participants', rooms[roomId].map(p => p.socketId));
    }
  });
});

const PORT = process.env.PORT || 5000;
const MONGO = process.env.MONGO_URI || 'mongodb://mongo:27017/live_stream';
mongoose.connect(MONGO)
  .then(()=> {
    console.log('Mongo connected');
    server.listen(PORT, ()=> console.log('Server listening', PORT));
  }).catch(err => {
    console.error('Mongo connection error', err);
  });
