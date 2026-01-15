import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";

import { connectDB } from "./lib/db.js";
import userRouter from "./routes/userRoutes.js";
import messageRouter from "./routes/messageRoute.js";

/* ===================== APP SETUP ===================== */
const app = express();
const server = http.createServer(app);

/* ===================== MIDDLEWARE ===================== */
app.use(
  cors({
    origin: process.env.CLIENT_URL || "*",
    credentials: true,
  })
);

app.use(express.json({ limit: "4mb" }));

/* ===================== ROUTES ===================== */
app.use("/api/auth", userRouter);
app.use("/api/message", messageRouter);

/* ===================== SOCKET.IO ===================== */
export const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || "*",
  },
});

// userId -> socketId map
export const userSocketMap = {};

io.on("connection", (socket) => {
  const userId = socket.handshake.query.userId;

  if (userId) {
    userSocketMap[userId] = socket.id;
    console.log("🟢 User connected:", userId);

    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  }

  socket.on("sendMessage", ({ to, message }) => {
    const receiverSocketId = userSocketMap[to];
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("newMessage", message);
    }
  });

  socket.on("disconnect", () => {
    if (userId) {
      delete userSocketMap[userId];
      console.log("🔴 User disconnected:", userId);
      io.emit("getOnlineUsers", Object.keys(userSocketMap));
    }
  });
});

/* ===================== START SERVER ===================== */

// Connect DB asynchronously (DO NOT await)
connectDB();

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
});

/* ===================== GRACEFUL SHUTDOWN ===================== */
process.on("SIGTERM", async () => {
  console.log("SIGTERM received. Shutting down...");
  server.close();
  process.exit(0);
});
