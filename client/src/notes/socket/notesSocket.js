import { io } from "socket.io-client";

export const createNotesSocket = (token) => {
  const base = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";
  return io(`${base}/notes`, {
    transports: ["websocket"],
    auth: { token }
  });
};
