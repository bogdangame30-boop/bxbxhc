import express from "express";
import { createServer as createViteServer } from "vite";
import { createServer } from "http";
import { Server } from "socket.io";
import path from "path";

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: { origin: "*" }
  });
  const PORT = 3000;

  // Socket.io logic
  io.on("connection", (socket) => {
    socket.on("join_lobby", (lobbyId, userData) => {
      socket.join(lobbyId);
      socket.to(lobbyId).emit("player_joined", { id: socket.id, ...userData });
    });
    
    socket.on("leave_lobby", (lobbyId) => {
      socket.leave(lobbyId);
      socket.to(lobbyId).emit("player_left", socket.id);
    });
    
    socket.on("send_transfer", (lobbyId, transferData) => {
      socket.to(lobbyId).emit("receive_transfer", transferData);
    });
    
    socket.on("update_state", (lobbyId, userData) => {
      socket.to(lobbyId).emit("player_updated", { id: socket.id, ...userData });
    });
    
    socket.on("disconnecting", () => {
      for (const room of socket.rooms) {
        if (room !== socket.id) {
          socket.to(room).emit("player_left", socket.id);
        }
      }
    });
  });

  // API routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
