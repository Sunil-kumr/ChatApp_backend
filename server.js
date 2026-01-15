import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import { connectDB } from './lib/db.js';
import userRouter from './routes/userRoutes.js';
import messageRouter from './routes/messageRoute.js';
import { Server } from 'socket.io';

// Create express app and HTTP server
const app = express();
const server = http.createServer(app);

// Middleware
app.use(cors({
  origin: process.env.CLIENT_URL || '*', 
  credentials: true,
}));
app.use(express.json({ limit: '4mb' }));

// Routes
app.get('/', (req, res) => {
  res.json({ status: 'API is running...' });
});

app.use('/api/auth', userRouter);
app.use('/api/message', messageRouter);

// Socket.io setup
export const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || '*' },
});

// Map to store userId ↔ socketId
export const userSocketMap = {};

// Socket events
io.on('connection', (socket) => {
  const userId = socket.handshake.query.userId;
  console.log(" User connected:", userId);

  if (userId) {
    userSocketMap[userId] = socket.id;

    // Notify others about new user
    io.emit('newUser', { _id: userId });

    // Broadcast online users
    io.emit('getOnlineUsers', Object.keys(userSocketMap));
  }

  // Handle message sending
  socket.on('sendMessage', ({ to, message }) => {
    const receiverSocketId = userSocketMap[to];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit('newMessage', message);
    }
  });

  socket.on('disconnect', () => {
    if (userId) {
      delete userSocketMap[userId];
      console.log(" User disconnected:", userId);
      io.emit('getOnlineUsers', Object.keys(userSocketMap));
    }
  });
});

// Connect to MongoDB
await connectDB();
//console.log("JWT Secret =>", process.env.JWT_SECRET);


const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
