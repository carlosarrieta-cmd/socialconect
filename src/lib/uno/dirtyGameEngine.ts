import { Card, GameState, Player, PowerUp, PowerUpType } from "./types";
import { shuffle } from "./deck";

// ==================== POWER-UP UTILITIES ====================

const POWERUP_TYPES: PowerUpType[] = ["steal_discard", "force_swap", "sabotage", "lie_card"];
const PILLADO_WINDOW_MS = 5000; // 5 segundos para pillar
const LIE_CARD_WINDOW_MS = 3000; // 3 segundos para pillar mentira piadosa

/**
 * Genera un power-up aleatorio
 */
export function generateRandomPowerUp(): PowerUp {
    const type = POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)];
    return {
        id: `pu_${Date.now()}_${Math.random().toString(36).substring(7)}`,
        type,
    };
}

/**
 * Da power-ups iniciales a todos los jugadores (2 cada uno)
 */
export function giveInitialPowerUps(state: GameState): GameState {
    if (!state.isDirtyGame) return state;

    const players = state.players.map(player => ({
        ...player,
        powerUps: [generateRandomPowerUp(), generateRandomPowerUp()],
        coins: 0,
    }));

    return { ...state, players };
}

/**
 * Usa un power-up y aplica su efecto
 */
export function usePowerUp(
    state: GameState,
    playerId: string,
    powerUpType: PowerUpType,
    targetPlayerId?: string,
    targetCardId?: string
): GameState {
    if (!state.isDirtyGame) return state;

    const playerIndex = state.players.findIndex(p => p.id === playerId);
    if (playerIndex === -1) return state;

    const player = state.players[playerIndex];
    const powerUpIndex = player.powerUps?.findIndex(pu => pu.type === powerUpType);

    if (powerUpIndex === undefined || powerUpIndex === -1) {
        return { ...state, lastAction: `${player.name} no tiene ese power-up.` };
    }

    // Remover el power-up usado
    const newPowerUps = [...(player.powerUps || [])];
    newPowerUps.splice(powerUpIndex, 1);

    let newState: GameState = {
        ...state,
        players: state.players.map((p, i) =>
            i === playerIndex ? { ...p, powerUps: newPowerUps } : p
        ),
        pilladoWindow: {
            oderId: playerId,
            expiresAt: Date.now() + PILLADO_WINDOW_MS,
            powerUpUsed: powerUpType,
        },
    };

    // Aplicar efecto según el tipo
    switch (powerUpType) {
        case "steal_discard":
            newState = applyStealDiscard(newState, playerId, targetCardId);
            break;
        case "force_swap":
            newState = applyForceSwap(newState, playerId, targetPlayerId);
            break;
        case "sabotage":
            newState = applySabotage(newState, playerId, targetPlayerId);
            break;
        case "lie_card":
            // La mentira piadosa se maneja diferente, solo marca la carta como "sospechosa"
            newState = {
                ...newState,
                lieCardPending: {
                    playerId,
                    cardId: targetCardId || "",
                    expiresAt: Date.now() + LIE_CARD_WINDOW_MS,
                },
            };
            break;
    }

    return newState;
}

/**
 * Robacarta Sigilosa: Roba una carta específica del descarte
 */
function applyStealDiscard(state: GameState, playerId: string, cardId?: string): GameState {
    if (!cardId || state.discardPile.length < 2) {
        return { ...state, lastAction: "No hay cartas para robar del descarte." };
    }

    // Buscar la carta en el descarte (no la del tope)
    const cardIndex = state.discardPile.findIndex(c => c.id === cardId);
    if (cardIndex === -1 || cardIndex === state.discardPile.length - 1) {
        return { ...state, lastAction: "Carta no disponible para robar." };
    }

    const stolenCard = state.discardPile[cardIndex];
    const newDiscardPile = state.discardPile.filter((_, i) => i !== cardIndex);

    const players = state.players.map(p =>
        p.id === playerId
            ? { ...p, hand: [...p.hand, stolenCard] }
            : p
    );

    const playerName = state.players.find(p => p.id === playerId)?.name;
    return {
        ...state,
        players,
        discardPile: newDiscardPile,
        lastAction: `🎭 ${playerName} usó Robacarta Sigilosa!`,
    };
}

/**
 * Intercambio Forzado: Cambia una carta random tuya por una random del oponente
 */
function applyForceSwap(state: GameState, playerId: string, targetPlayerId?: string): GameState {
    if (!targetPlayerId) {
        return { ...state, lastAction: "Debes seleccionar un jugador objetivo." };
    }

    const player = state.players.find(p => p.id === playerId);
    const target = state.players.find(p => p.id === targetPlayerId);

    if (!player || !target || player.hand.length === 0 || target.hand.length === 0) {
        return { ...state, lastAction: "Intercambio no posible." };
    }

    // Seleccionar cartas aleatorias para intercambiar
    const playerCardIdx = Math.floor(Math.random() * player.hand.length);
    const targetCardIdx = Math.floor(Math.random() * target.hand.length);

    const playerCard = player.hand[playerCardIdx];
    const targetCard = target.hand[targetCardIdx];

    const players = state.players.map(p => {
        if (p.id === playerId) {
            const newHand = [...p.hand];
            newHand[playerCardIdx] = targetCard;
            return { ...p, hand: newHand };
        }
        if (p.id === targetPlayerId) {
            const newHand = [...p.hand];
            newHand[targetCardIdx] = playerCard;
            return { ...p, hand: newHand };
        }
        return p;
    });

    return {
        ...state,
        players,
        lastAction: `🎭 ${player.name} usó Intercambio Forzado con ${target.name}!`,
    };
}

/**
 * Sabotaje: Salta el turno de un jugador específico
 */
function applySabotage(state: GameState, playerId: string, targetPlayerId?: string): GameState {
    if (!targetPlayerId) {
        return { ...state, lastAction: "Debes seleccionar un jugador objetivo." };
    }

    const player = state.players.find(p => p.id === playerId);
    const target = state.players.find(p => p.id === targetPlayerId);

    if (!player || !target) {
        return { ...state, lastAction: "Jugador no encontrado." };
    }

    // Si el objetivo es el jugador actual, saltamos a su siguiente
    const targetIndex = state.players.findIndex(p => p.id === targetPlayerId);
    let newCurrentIndex = state.currentPlayerIndex;

    if (targetIndex === state.currentPlayerIndex) {
        // Saltar al siguiente jugador
        newCurrentIndex = (state.currentPlayerIndex + state.direction + state.players.length) % state.players.length;
    }

    return {
        ...state,
        currentPlayerIndex: newCurrentIndex,
        lastAction: `🎭 ${player.name} saboteó a ${target.name}! Turno saltado.`,
    };
}

/**
 * Maneja un intento de "¡PILLADO!"
 */
export function handlePillado(
    state: GameState,
    accuserId: string,
    targetId: string
): GameState {
    if (!state.isDirtyGame) return state;

    const accuser = state.players.find(p => p.id === accuserId);
    const target = state.players.find(p => p.id === targetId);

    if (!accuser || !target) return state;

    const now = Date.now();

    // Verificar si hay una ventana de pillado activa
    if (state.pilladoWindow && state.pilladoWindow.oderId === targetId && now < state.pilladoWindow.expiresAt) {
        // ¡PILLADO CORRECTO! El tramposo roba 2 cartas de penalización
        let newState = { ...state };

        // El tramposo roba 2 cartas
        const drawPile = [...state.drawPile];
        const targetHand = [...target.hand];

        for (let i = 0; i < 2 && drawPile.length > 0; i++) {
            const card = drawPile.shift();
            if (card) targetHand.push(card);
        }

        const players = state.players.map(p =>
            p.id === targetId ? { ...p, hand: targetHand } : p
        );

        // El acusador gana monedas
        const accuserWithCoins = players.find(p => p.id === accuserId);
        if (accuserWithCoins) {
            accuserWithCoins.coins = (accuserWithCoins.coins || 0) + 10;
        }

        return {
            ...newState,
            players,
            drawPile,
            pilladoWindow: undefined,
            lastAction: `🚨 ${accuser.name} PILLÓ a ${target.name}! +2 cartas de penalización.`,
        };
    }

    // Verificar mentira piadosa
    if (state.lieCardPending && state.lieCardPending.playerId === targetId && now < state.lieCardPending.expiresAt) {
        // Revertir la jugada de mentira piadosa
        // TODO: Implementar reversión de carta
        return {
            ...state,
            lieCardPending: undefined,
            lastAction: `🚨 ${accuser.name} PILLÓ la mentira de ${target.name}!`,
        };
    }

    // PILLADO INCORRECTO - El acusador roba 2 cartas
    const drawPile = [...state.drawPile];
    const accuserHand = [...accuser.hand];

    for (let i = 0; i < 2 && drawPile.length > 0; i++) {
        const card = drawPile.shift();
        if (card) accuserHand.push(card);
    }

    const players = state.players.map(p =>
        p.id === accuserId ? { ...p, hand: accuserHand } : p
    );

    return {
        ...state,
        players,
        drawPile,
        lastAction: `❌ ${accuser.name} acusó falsamente! +2 cartas de penalización.`,
    };
}

/**
 * Limpia ventanas de pillado expiradas
 */
export function cleanupExpiredWindows(state: GameState): GameState {
    const now = Date.now();
    let newState = { ...state };

    if (state.pilladoWindow && now >= state.pilladoWindow.expiresAt) {
        newState.pilladoWindow = undefined;
    }

    if (state.lieCardPending && now >= state.lieCardPending.expiresAt) {
        newState.lieCardPending = undefined;
    }

    return newState;
}

/**
 * Da un power-up random como recompensa
 */
export function rewardPowerUp(state: GameState, playerId: string): GameState {
    const players = state.players.map(p => {
        if (p.id === playerId) {
            const powerUps = [...(p.powerUps || []), generateRandomPowerUp()];
            return { ...p, powerUps };
        }
        return p;
    });

    return { ...state, players };
}

/**
 * Verifica si un jugador puede usar el power-up "Mentira Piadosa"
 * (jugar carta inválida)
 */
export function canPlayLieCard(state: GameState, playerId: string): boolean {
    if (!state.isDirtyGame) return false;

    const player = state.players.find(p => p.id === playerId);
    return player?.powerUps?.some(pu => pu.type === "lie_card") || false;
}
