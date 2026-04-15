import { Server } from "socket.io";
import { env } from "../config/env.js";
import { verifyToken } from "../utils/jwt.js";

let io = null;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigin,
      credentials: true
    }
  });

  io.on("connection", (socket) => {
    const token = socket.handshake.auth?.token || null;

    if (token) {
      try {
        const payload = verifyToken(token);
        socket.join("user:" + payload.userId);
      } catch {
        // Ignore bad token and keep anonymous connection.
      }
    }

    socket.on("subscribe", (payload = {}) => {
      if (!payload.userId) {
        return;
      }
      socket.join("user:" + payload.userId);
    });
  });

  return io;
};

export const emitToUser = (userId, eventName, payload) => {
  if (!io || !userId) {
    return;
  }
  io.to("user:" + userId).emit(eventName, payload);
};
