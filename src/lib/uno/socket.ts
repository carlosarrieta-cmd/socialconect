import { io, Socket } from "socket.io-client";

// In production, this would be the server's public IP
const SOCKET_URL = typeof window !== "undefined"
    ? `http://${window.location.hostname}:3005`
    : "http://localhost:3005";

export const socket: Socket = io(SOCKET_URL);

export function joinRoom(roomCode: string) {
    if (!roomCode || roomCode === "solo") return; // Skip socket for solo mode
    socket.emit("join-room", roomCode.toUpperCase());
}

export function syncState(roomCode: string, state: any) {
    if (!roomCode || roomCode === "solo") return; // Skip socket for solo mode
    socket.emit("sync-state", { roomCode: roomCode.toUpperCase(), state });
}

export function emitAction(roomCode: string, action: any) {
    if (!roomCode || roomCode === "solo") return; // Skip socket for solo mode
    socket.emit("emit-action", { roomCode: roomCode.toUpperCase(), action });
}
export function validateRoom(roomCode: string): Promise<{ valid: boolean; message?: string; state?: any }> {
    return new Promise((resolve) => {
        if (!socket.connected) {
            console.log("Socket not connected, attempting to connect...");
            socket.connect();
        }

        const timeout = setTimeout(() => {
            resolve({ valid: false, message: "Validation timeout. Is the server running?" });
        }, 5000);

        socket.emit("validate-room", roomCode.toUpperCase(), (response: { valid: boolean; message?: string; state?: any }) => {
            clearTimeout(timeout);
            resolve(response);
        });
    });
}
