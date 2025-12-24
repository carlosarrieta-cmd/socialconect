const { createServer } = require("http");
const { Server } = require("socket.io");

const httpServer = createServer();
const io = new Server(httpServer, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

const PORT = 3005;

const rooms = {};

io.on("connection", (socket) => {
    console.log("User connected:", socket.id);

    socket.on("validate-room", (roomCode, callback) => {
        const code = roomCode.toUpperCase();
        const room = rooms[code];
        console.log(`Validating room: ${code}. Found: ${!!room}`);

        if (!room) {
            callback({ valid: false, message: "Room not found." });
        } else if (room.status === "playing") {
            callback({ valid: true, status: room.status, state: room.state });
        } else if (room.status === "finished") {
            callback({ valid: false, message: "This game has already finished." });
        } else {
            callback({ valid: true, status: room.status, state: room.state });
        }
    });

    socket.on("join-room", (roomCode) => {
        const code = roomCode.toUpperCase();
        socket.join(code);
        console.log(`Socket ${socket.id} joined room ${code}`);

        if (rooms[code] && rooms[code].state) {
            console.log(`Sending persisted state for room ${code} to ${socket.id}`);
            socket.emit("state-updated", rooms[code].state);
        }
    });

    socket.on("sync-state", ({ roomCode, state }) => {
        const code = roomCode.toUpperCase();
        console.log(`Syncing state for room: ${code}`);

        rooms[code] = {
            state: state,
            status: state.status, // "waiting", "playing", "finished"
            lastUpdated: Date.now()
        };

        io.to(code).emit("state-updated", state);
    });

    socket.on("request-state", (roomCode) => {
        const code = roomCode.toUpperCase();
        if (rooms[code] && rooms[code].state) {
            socket.emit("state-updated", rooms[code].state);
        } else {
            // Fallback to broadcast request if server doesn't have it yet
            socket.to(code).emit("state-requested");
        }
    });

    socket.on("emit-action", ({ roomCode, action }) => {
        const code = roomCode.toUpperCase();
        console.log(`[ACTION] Room: ${code} | Type: ${action.type} | From: ${socket.id} | Name: ${action.playerName || 'N/A'}`);

        // Server-side player management for the lobby
        if (action.type === "player-join") {
            const room = rooms[code];
            if (room && room.state) {
                // Check if player already exists (by name, case insensitive)
                const exists = room.state.players.some(p => p.name.toLowerCase() === action.playerName.toLowerCase());

                if (!exists) {
                    console.log(`[SERVER] Adding player ${action.playerName} to room ${code}`);
                    const newPlayer = {
                        id: "p" + (room.state.players.length + 1),
                        name: action.playerName,
                        hand: []
                    };
                    room.state.players.push(newPlayer);
                    room.state.lastAction = `${action.playerName} joined.`;

                    // Broadcast updated state to everyone including the guest
                    io.to(code).emit("state-updated", room.state);
                } else {
                    console.log(`[SERVER] Player ${action.playerName} already in room ${code}, skipping add.`);
                    // Still send state to ensure synchronization
                    socket.emit("state-updated", room.state);
                }
            } else {
                console.log(`[SERVER] Cannot add player, room ${code} state not found.`);
            }
        }

        socket.to(code).emit("action-received", action);
    });

    socket.on("disconnect", () => {
        console.log("User disconnected:", socket.id);
    });
});

// Bind to 0.0.0.0 to allow external connections
httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Socket relay server running on http://0.0.0.0:${PORT}`);
});
