import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import { WebSocket, WebSocketServer } from 'ws';
import { FRANCHISES, IPL_DEFAULT_PURSE_CR } from '../src/data/franchises';
import { AUCTION_PLAYERS } from '../src/data/players';
import {
  computeLotValuations,
  createInitialTeamsState,
  getMaxAffordableBid,
  pickNextAiBidder,
  pickVoiceLine,
} from '../src/engine/auctionEngine';
import {
  AuctionLotStatus,
  AuctionPlayer,
  BidEntry,
  FeedEvent,
  MultiplayerRoomSnapshot,
  RoomSlotInfo,
  SeasonVerdict,
  SimSpeed,
  SoldRecord,
  TeamId,
  TeamLiveState,
} from '../src/types';
import { formatCr, getNextBidAmount, roundCr } from '../src/utils/format';
import { decideSeasonWinnerWithAi, getAiKeyStatus, setActiveApiKey } from './aiService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const LOBBY_AUTOFILL_MS = 2 * 60 * 1000; // Exact 2-minute autofill rule!
const ROOM_IDLE_TTL_MS = 20 * 60 * 1000;

const PLAYER_MAP: Record<string, AuctionPlayer> = AUCTION_PLAYERS.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<string, AuctionPlayer>
);

interface RoomInstance {
  roomCode: string;
  hostPlayerId: string;
  budgetCr: number;
  speed: SimSpeed;
  isPaused: boolean;
  phase: 'LOBBY' | 'AUCTION' | 'COMPLETE';
  createdAt: number;
  lastActivityAt: number;
  lobbyAutofillAt: number;
  slots: Record<TeamId, RoomSlotInfo>;
  queue: string[];
  lotIndex: number;
  lotStatus: AuctionLotStatus;
  currentBidCr: number | null;
  highestBidder: TeamId | null;
  bidHistory: BidEntry[];
  passedTeams: Set<TeamId>;
  valuations: Record<TeamId, number>;
  countdownMs: number;
  maxCountdownMs: number;
  teams: Record<TeamId, TeamLiveState>;
  soldRecords: Record<string, SoldRecord>;
  unsoldIds: Set<string>;
  feed: FeedEvent[];
  lotSeed: number;
  clients: Map<WebSocket, { playerId: string; playerName: string }>;
}

const rooms = new Map<string, RoomInstance>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'IPL';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function createInitialSlots(): Record<TeamId, RoomSlotInfo> {
  const slots = {} as Record<TeamId, RoomSlotInfo>;
  for (const f of FRANCHISES) {
    slots[f.id] = {
      teamId: f.id,
      controllerType: 'OPEN',
      playerName: null,
      playerId: null,
      connected: false,
    };
  }
  return slots;
}

function pushRoomFeed(room: RoomInstance, ev: Omit<FeedEvent, 'id' | 'timestamp'>) {
  room.feed = [
    {
      ...ev,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: Date.now(),
    },
    ...room.feed.slice(0, 55),
  ];
}

function getRoomSnapshot(room: RoomInstance): MultiplayerRoomSnapshot {
  const currentPlayer =
    room.lotIndex < room.queue.length ? PLAYER_MAP[room.queue[room.lotIndex]] : null;
  const upcomingPlayers = room.queue
    .slice(room.lotIndex + 1, room.lotIndex + 4)
    .map((id) => PLAYER_MAP[id])
    .filter(Boolean);

  return {
    roomCode: room.roomCode,
    hostPlayerId: room.hostPlayerId,
    budgetCr: room.budgetCr,
    speed: room.speed,
    phase: room.phase,
    lobbyAutofillAt: room.lobbyAutofillAt,
    serverNow: Date.now(),
    slots: room.slots,
    lotIndex: room.lotIndex,
    totalLots: room.queue.length,
    currentPlayer,
    upcomingPlayers,
    lotStatus: room.lotStatus,
    currentBidCr: room.currentBidCr,
    highestBidder: room.highestBidder,
    bidHistory: room.bidHistory,
    passedTeams: Array.from(room.passedTeams),
    countdownMs: room.countdownMs,
    maxCountdownMs: room.maxCountdownMs,
    teams: room.teams,
    soldRecords: room.soldRecords,
    unsoldIds: Array.from(room.unsoldIds),
    feed: room.feed,
  };
}

function broadcastRoom(room: RoomInstance) {
  const payload = JSON.stringify({ type: 'ROOM_STATE', snapshot: getRoomSnapshot(room) });
  for (const ws of room.clients.keys()) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

function sendError(ws: WebSocket, message: string) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'ERROR', message }));
  }
}

function initLot(room: RoomInstance, idx: number) {
  if (idx >= room.queue.length) {
    room.phase = 'COMPLETE';
    room.lotStatus = 'AUCTION_COMPLETE';
    broadcastRoom(room);
    return;
  }

  room.lotIndex = idx;
  const p = PLAYER_MAP[room.queue[idx]];
  room.lotSeed += 1;
  room.valuations = computeLotValuations(room.teams, p, room.lotSeed);
  room.currentBidCr = null;
  room.highestBidder = null;
  room.bidHistory = [];
  room.passedTeams = new Set();
  room.countdownMs = 2400;
  room.maxCountdownMs = 2400;
  room.lotStatus = 'INTRO';

  pushRoomFeed(room, {
    type: 'INFO',
    playerName: p.name,
    message: `LOT #${idx + 1}: ${p.name} (${p.setCode} • ${p.role}) enters at base price ${formatCr(p.basePriceCr)}.`,
  });
}

function startRoomAuction(room: RoomInstance, reason: string) {
  if (room.phase !== 'LOBBY') return;

  // Autofill any remaining OPEN slots as AI
  const controllers = {} as Partial<
    Record<TeamId, { controllerType: 'AI' | 'HUMAN'; ownerName?: string | null }>
  >;

  let aiCount = 0;
  for (const f of FRANCHISES) {
    const s = room.slots[f.id];
    if (s.controllerType === 'HUMAN' && s.playerId) {
      controllers[f.id] = { controllerType: 'HUMAN', ownerName: s.playerName };
    } else {
      s.controllerType = 'AI';
      s.playerName = `${f.persona.codename} (AI)`;
      s.connected = true;
      controllers[f.id] = { controllerType: 'AI', ownerName: null };
      aiCount += 1;
    }
  }

  room.teams = createInitialTeamsState(room.budgetCr, controllers);
  room.phase = 'AUCTION';
  pushRoomFeed(room, {
    type: 'INFO',
    message: `${reason} ${10 - aiCount} human owners + ${aiCount} AI franchises ready at ₹${room.budgetCr} Cr each!`,
  });
  initLot(room, 0);
  broadcastRoom(room);
}

function finalizeSale(room: RoomInstance, player: AuctionPlayer, winner: TeamId, priceCr: number) {
  const winTeam = room.teams[winner];
  winTeam.remainingPurseCr = roundCr(winTeam.remainingPurseCr - priceCr);
  winTeam.squad.push({
    id: player.id,
    name: player.name,
    role: player.role,
    country: player.country,
    isOverseas: player.isOverseas,
    isUncapped: player.isUncapped,
    priceCr,
    wikiTitle: player.wikiTitle,
    tags: player.tags,
  });

  room.soldRecords[player.id] = {
    playerId: player.id,
    playerName: player.name,
    setCode: player.setCode,
    role: player.role,
    isOverseas: player.isOverseas,
    basePriceCr: player.basePriceCr,
    soldPriceCr: priceCr,
    teamId: winner,
    bidsCount: room.bidHistory.length,
  };

  room.currentBidCr = priceCr;
  room.highestBidder = winner;
  room.lotStatus = 'SOLD';
  room.countdownMs = 1700;
  room.maxCountdownMs = 1700;

  const ownerTag =
    winTeam.controllerType === 'HUMAN' && winTeam.ownerName
      ? ` (${winTeam.ownerName})`
      : ' (AI)';

  pushRoomFeed(room, {
    type: 'SOLD',
    teamId: winner,
    playerName: player.name,
    amountCr: priceCr,
    message: `SOLD! ${player.name} joins ${winner}${ownerTag} for ${formatCr(priceCr)}!`,
  });
}

function finalizeUnsold(room: RoomInstance, player: AuctionPlayer) {
  room.unsoldIds.add(player.id);
  room.lotStatus = 'UNSOLD';
  room.countdownMs = 1400;
  room.maxCountdownMs = 1400;
  pushRoomFeed(room, {
    type: 'UNSOLD',
    playerName: player.name,
    message: `UNSOLD: No franchise bid for ${player.name} at ${formatCr(player.basePriceCr)}.`,
  });
}

function placeBidInRoom(room: RoomInstance, teamId: TeamId, amountCr: number, note?: string) {
  const player = PLAYER_MAP[room.queue[room.lotIndex]];
  if (!player) return;

  const isWar = amountCr >= player.basePriceCr * 3.5 || amountCr >= 12;
  const isOpening = room.currentBidCr === null;

  room.currentBidCr = amountCr;
  room.highestBidder = teamId;
  room.lotStatus = 'BIDDING';
  room.countdownMs = 2600;
  room.maxCountdownMs = 2600;

  room.bidHistory = [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      teamId,
      amountCr,
      timestamp: Date.now(),
      note,
    },
    ...room.bidHistory,
  ];

  const team = room.teams[teamId];
  const line =
    team.controllerType === 'AI'
      ? isOpening
        ? pickVoiceLine(team, 'openingBid')
        : isWar
          ? pickVoiceLine(team, 'warEscalation')
          : ''
      : team.ownerName
        ? `(${team.ownerName})`
        : '';

  pushRoomFeed(room, {
    type: isWar ? 'WAR' : 'BID',
    teamId,
    playerName: player.name,
    amountCr,
    message: `${teamId} bids ${formatCr(amountCr)} for ${player.name}${line ? ` — ${line}` : ''}`,
  });
}

function tickRoom(room: RoomInstance) {
  const now = Date.now();

  if (room.phase === 'LOBBY') {
    const filledCount = Object.values(room.slots).filter((s) => s.controllerType === 'HUMAN').length;
    if (filledCount === 10) {
      startRoomAuction(room, 'All 10 human slots filled!');
      return;
    }
    if (now >= room.lobbyAutofillAt) {
      startRoomAuction(room, '2:00 lobby timer complete — unfilled slots auto-filled with AI!');
      return;
    }
    return;
  }

  if (room.phase !== 'AUCTION' || room.isPaused) return;
  const player = PLAYER_MAP[room.queue[room.lotIndex]];
  if (!player) return;

  const stepMs = 250 * room.speed;

  if (room.lotStatus === 'INTRO') {
    room.countdownMs -= stepMs;
    if (room.countdownMs <= 1400) {
      room.lotStatus = 'BIDDING';
      room.countdownMs = 2600;
      room.maxCountdownMs = 2600;
    }
    broadcastRoom(room);
    return;
  }

  if (room.lotStatus === 'SOLD' || room.lotStatus === 'UNSOLD') {
    room.countdownMs -= stepMs;
    if (room.countdownMs <= 0) {
      initLot(room, room.lotIndex + 1);
    }
    broadcastRoom(room);
    return;
  }

  const nextBid = getNextBidAmount(room.currentBidCr, player.basePriceCr);

  // Mark AI teams priced out as passed
  (Object.keys(room.teams) as TeamId[]).forEach((tid) => {
    const t = room.teams[tid];
    if (t.controllerType === 'HUMAN' || tid === room.highestBidder || room.passedTeams.has(tid)) {
      return;
    }
    const maxAfford = getMaxAffordableBid(t, player);
    if ((room.valuations[tid] ?? 0) < nextBid || maxAfford < nextBid) {
      room.passedTeams.add(tid);
    }
  });

  // Check if an AI team wants to bid
  const aiBidder = pickNextAiBidder(
    room.teams,
    room.valuations,
    player,
    room.highestBidder,
    nextBid,
    room.passedTeams
  );

  if (aiBidder && room.countdownMs <= 2150) {
    placeBidInRoom(room, aiBidder, nextBid);
    broadcastRoom(room);
    return;
  }

  room.countdownMs -= stepMs;
  if (room.countdownMs <= 0) {
    if (room.lotStatus === 'BIDDING') {
      room.lotStatus = 'GOING_ONCE';
      room.countdownMs = 1500;
      room.maxCountdownMs = 1500;
    } else if (room.lotStatus === 'GOING_ONCE') {
      room.lotStatus = 'GOING_TWICE';
      room.countdownMs = 1400;
      room.maxCountdownMs = 1400;
    } else if (room.lotStatus === 'GOING_TWICE') {
      if (!room.highestBidder || room.currentBidCr === null) {
        finalizeUnsold(room, player);
      } else {
        finalizeSale(room, player, room.highestBidder, room.currentBidCr);
      }
    }
  }
  broadcastRoom(room);
}

// Global authoritative tick (every 250ms) + 1s lobby countdown broadcast + GC
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    if (room.clients.size === 0 && now - room.lastActivityAt > ROOM_IDLE_TTL_MS) {
      rooms.delete(code);
      continue;
    }
    tickRoom(room);
  }
}, 250);

// Broadcast lobby countdown once per second so timer stays silky smooth
setInterval(() => {
  for (const room of rooms.values()) {
    if (room.phase === 'LOBBY' && room.clients.size > 0) {
      broadcastRoom(room);
    }
  }
}, 1000);

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  let clientsOnline = 0;
  rooms.forEach((r) => {
    clientsOnline += r.clients.size;
  });
  res.json({
    ok: true,
    activeRooms: rooms.size,
    clientsOnline,
    totalPlayersInPool: AUCTION_PLAYERS.length,
  });
});

app.get('/api/ai/status', (_req, res) => {
  res.json(getAiKeyStatus());
});

app.post('/api/ai/set-key', (req, res) => {
  const key = String(req.body?.apiKey || '').trim();
  if (!key) {
    res.status(400).json({ error: 'API key is required.' });
    return;
  }
  const status = setActiveApiKey(key);
  res.json(status);
});

app.post('/api/ai/decide-winner', async (req, res) => {
  try {
    const teamsPayload = req.body?.teams as Record<TeamId, TeamLiveState> | undefined;
    const overrideKey = typeof req.body?.apiKey === 'string' ? req.body.apiKey : undefined;
    if (!teamsPayload) {
      res.status(400).json({ error: 'Missing teams payload.' });
      return;
    }
    const verdict: SeasonVerdict = await decideSeasonWinnerWithAi(teamsPayload, overrideKey);
    res.json({ verdict, keyStatus: getAiKeyStatus() });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to decide winner' });
  }
});

app.use(express.static(DIST_DIR));
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(DIST_DIR, 'index.html'));
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  let boundRoom: RoomInstance | null = null;
  let boundPlayerId = '';

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());

      if (msg.type === 'CREATE_ROOM') {
        const playerId = String(msg.playerId || `p-${Math.random().toString(36).slice(2, 9)}`);
        const playerName = String(msg.playerName || 'Host').trim().slice(0, 20) || 'Host';
        const budgetCr = Math.min(200, Math.max(80, Number(msg.budgetCr) || IPL_DEFAULT_PURSE_CR));
        const speed: SimSpeed = msg.speed === 2 || msg.speed === 4 ? msg.speed : 1;
        const preferredTeam: TeamId =
          FRANCHISES.some((f) => f.id === msg.teamId) ? msg.teamId : 'CSK';

        const roomCode = generateRoomCode();
        const slots = createInitialSlots();
        slots[preferredTeam] = {
          teamId: preferredTeam,
          controllerType: 'HUMAN',
          playerName,
          playerId,
          connected: true,
        };

        const room: RoomInstance = {
          roomCode,
          hostPlayerId: playerId,
          budgetCr,
          speed,
          isPaused: false,
          phase: 'LOBBY',
          createdAt: Date.now(),
          lastActivityAt: Date.now(),
          lobbyAutofillAt: Date.now() + LOBBY_AUTOFILL_MS,
          slots,
          queue: AUCTION_PLAYERS.map((p) => p.id),
          lotIndex: 0,
          lotStatus: 'LOBBY_WAITING',
          currentBidCr: null,
          highestBidder: null,
          bidHistory: [],
          passedTeams: new Set(),
          valuations: {} as Record<TeamId, number>,
          countdownMs: 2400,
          maxCountdownMs: 2400,
          teams: createInitialTeamsState(budgetCr),
          soldRecords: {},
          unsoldIds: new Set(),
          feed: [
            {
              id: `init-${Date.now()}`,
              type: 'INFO',
              message: `Room ${roomCode} created by ${playerName}! Unfilled slots autofill as AI in 2:00.`,
              timestamp: Date.now(),
            },
          ],
          lotSeed: 1,
          clients: new Map([[ws, { playerId, playerName }]]),
        };

        rooms.set(roomCode, room);
        boundRoom = room;
        boundPlayerId = playerId;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'JOIN_ROOM') {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendError(ws, `Room "${code}" not found. Check the code or create a new room.`);
          return;
        }
        const playerId = String(msg.playerId || `p-${Math.random().toString(36).slice(2, 9)}`);
        const playerName = String(msg.playerName || 'Player').trim().slice(0, 20) || 'Player';

        room.lastActivityAt = Date.now();
        room.clients.set(ws, { playerId, playerName });
        boundRoom = room;
        boundPlayerId = playerId;

        // Reconnect existing slot if player already claimed one
        const existingSlot = Object.values(room.slots).find((s) => s.playerId === playerId);
        if (existingSlot) {
          existingSlot.connected = true;
          existingSlot.playerName = playerName;
          if (room.teams[existingSlot.teamId]) {
            room.teams[existingSlot.teamId].connected = true;
            room.teams[existingSlot.teamId].ownerName = playerName;
          }
        } else if (room.phase === 'LOBBY') {
          // Auto-assign first open slot if any
          const openSlot = Object.values(room.slots).find((s) => s.controllerType === 'OPEN');
          if (openSlot) {
            openSlot.controllerType = 'HUMAN';
            openSlot.playerId = playerId;
            openSlot.playerName = playerName;
            openSlot.connected = true;
          }
        }
        broadcastRoom(room);
        return;
      }

      if (!boundRoom) return;
      const room = boundRoom;
      room.lastActivityAt = Date.now();

      if (msg.type === 'CLAIM_SLOT' && room.phase === 'LOBBY') {
        const targetTeam = msg.teamId as TeamId;
        const targetSlot = room.slots[targetTeam];
        if (!targetSlot) return;
        if (targetSlot.controllerType === 'HUMAN' && targetSlot.playerId !== boundPlayerId) {
          sendError(ws, `${targetTeam} is already claimed by ${targetSlot.playerName}.`);
          return;
        }
        const clientMeta = room.clients.get(ws);
        // Free previous slot held by this player
        for (const s of Object.values(room.slots)) {
          if (s.playerId === boundPlayerId) {
            s.controllerType = 'OPEN';
            s.playerId = null;
            s.playerName = null;
            s.connected = false;
          }
        }
        targetSlot.controllerType = 'HUMAN';
        targetSlot.playerId = boundPlayerId;
        targetSlot.playerName = clientMeta?.playerName || 'Player';
        targetSlot.connected = true;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'START_NOW') {
        if (boundPlayerId !== room.hostPlayerId) {
          sendError(ws, 'Only the room host can start the auction early.');
          return;
        }
        startRoomAuction(room, 'Host started early — remaining slots auto-filled with AI!');
        return;
      }

      if (msg.type === 'PLACE_BID' && room.phase === 'AUCTION') {
        const slot = Object.values(room.slots).find((s) => s.playerId === boundPlayerId);
        if (!slot) return;
        const teamId = slot.teamId;
        const player = PLAYER_MAP[room.queue[room.lotIndex]];
        if (!player) return;
        if (
          room.lotStatus !== 'BIDDING' &&
          room.lotStatus !== 'GOING_ONCE' &&
          room.lotStatus !== 'GOING_TWICE'
        ) {
          return;
        }
        if (room.highestBidder === teamId || room.passedTeams.has(teamId)) return;
        const nextBid = getNextBidAmount(room.currentBidCr, player.basePriceCr);
        if (getMaxAffordableBid(room.teams[teamId], player) < nextBid) {
          sendError(ws, 'Insufficient safe purse or squad limit reached for this bid.');
          return;
        }
        placeBidInRoom(room, teamId, nextBid);
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'PASS_LOT' && room.phase === 'AUCTION') {
        const slot = Object.values(room.slots).find((s) => s.playerId === boundPlayerId);
        if (!slot) return;
        if (room.highestBidder === slot.teamId) return;
        room.passedTeams.add(slot.teamId);
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'TOGGLE_PAUSE' && boundPlayerId === room.hostPlayerId) {
        room.isPaused = !room.isPaused;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'SET_SPEED' && boundPlayerId === room.hostPlayerId) {
        const s: SimSpeed = msg.speed === 2 || msg.speed === 4 ? msg.speed : 1;
        room.speed = s;
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'SUMMON_PLAYER' && boundPlayerId === room.hostPlayerId) {
        const targetId = String(msg.playerIdToSummon || '');
        if (!PLAYER_MAP[targetId] || room.soldRecords[targetId] || room.unsoldIds.has(targetId)) {
          return;
        }
        const before = room.queue.slice(0, room.lotIndex + 1);
        const after = room.queue.slice(room.lotIndex + 1).filter((id) => id !== targetId);
        room.queue = [...before, targetId, ...after];
        initLot(room, room.lotIndex + 1);
        broadcastRoom(room);
        return;
      }

      if (msg.type === 'END_AND_DECIDE_WINNER' && boundPlayerId === room.hostPlayerId) {
        room.phase = 'COMPLETE';
        room.lotStatus = 'AUCTION_COMPLETE';
        room.isPaused = true;
        broadcastRoom(room);
        decideSeasonWinnerWithAi(room.teams)
          .then((verdict) => {
            const payload = JSON.stringify({ type: 'SEASON_VERDICT', verdict, keyStatus: getAiKeyStatus() });
            for (const clientWs of room.clients.keys()) {
              if (clientWs.readyState === WebSocket.OPEN) {
                clientWs.send(payload);
              }
            }
          })
          .catch(() => {});
      }
    } catch {
      // ignore malformed messages
    }
  });

  ws.on('close', () => {
    if (!boundRoom) return;
    boundRoom.clients.delete(ws);
    for (const s of Object.values(boundRoom.slots)) {
      if (s.playerId === boundPlayerId) {
        s.connected = false;
        if (boundRoom.teams[s.teamId]) {
          boundRoom.teams[s.teamId].connected = false;
        }
      }
    }
    broadcastRoom(boundRoom);
  });
});

const PORT = Number(process.env.PORT) || 3001;
server.listen(PORT, () => {
  console.log(`IPL Mega Auction Arena server running on http://localhost:${PORT}`);
});
