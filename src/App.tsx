import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  RotateCcw,
  Gavel,
  Users,
  Wallet,
  Trophy,
  Flame,
  KeyRound,
} from 'lucide-react';
import { AiKeyModal } from './components/AiKeyModal';
import { AuctionStage } from './components/AuctionStage';
import { FranchiseGuideView } from './components/FranchiseGuideView';
import { PlayerPoolExplorer } from './components/PlayerPoolExplorer';
import { TeamBadge } from './components/TeamBadge';
import { TeamInspectorModal } from './components/TeamInspectorModal';
import { WinnerVerdictModal } from './components/WinnerVerdictModal';
import { FRANCHISES, FRANCHISE_MAP, IPL_DEFAULT_PURSE_CR } from './data/franchises';
import { AUCTION_PLAYERS } from './data/players';
import {
  analyzeTeamSquad,
  computeLotValuations,
  createInitialTeamsState,
  getMaxAffordableBid,
  pickNextAiBidder,
  pickVoiceLine,
  simulateSeasonPlayoffs,
} from './engine/auctionEngine';
import {
  AiKeyStatus,
  AuctionLotStatus,
  AuctionPlayer,
  BidEntry,
  FeedEvent,
  MultiplayerRoomSnapshot,
  SeasonVerdict,
  SimSpeed,
  SoldRecord,
  TeamId,
  TeamLiveState,
  TeamPersona,
} from './types';
import { formatCr, formatCrShort, getNextBidAmount, roundCr } from './utils/format';
import { soundEngine } from './utils/soundEffects';

const PLAYER_MAP: Record<string, AuctionPlayer> = AUCTION_PLAYERS.reduce(
  (acc, p) => {
    acc[p.id] = p;
    return acc;
  },
  {} as Record<string, AuctionPlayer>
);

function getOrCreateClientId(): string {
  const key = 'ipl_arena_client_player_id';
  try {
    const existing = localStorage.getItem(key);
    if (existing) return existing;
    const created = `usr-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, created);
    return created;
  } catch {
    return `usr-${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<'STAGE' | 'POOL' | 'FRANCHISES'>('STAGE');
  const [mode, setMode] = useState<'SOLO' | 'MULTIPLAYER'>('SOLO');
  const [budgetCr, setBudgetCr] = useState<number>(IPL_DEFAULT_PURSE_CR);
  const [muted, setMuted] = useState(false);

  // Solo state
  const [teams, setTeams] = useState<Record<TeamId, TeamLiveState>>(() =>
    createInitialTeamsState(IPL_DEFAULT_PURSE_CR)
  );
  const [queue, setQueue] = useState<string[]>(() => AUCTION_PLAYERS.map((p) => p.id));
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [lotStatus, setLotStatus] = useState<AuctionLotStatus>('PRE_AUCTION');
  const [humanTeamId, setHumanTeamId] = useState<TeamId | null>('RCB');
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState<SimSpeed>(1);
  const [currentBidCr, setCurrentBidCr] = useState<number | null>(null);
  const [highestBidder, setHighestBidder] = useState<TeamId | null>(null);
  const [bidHistory, setBidHistory] = useState<BidEntry[]>([]);
  const [passedTeams, setPassedTeams] = useState<Set<TeamId>>(new Set());
  const [valuations, setValuations] = useState<Record<TeamId, number>>({} as Record<TeamId, number>);
  const [countdownMs, setCountdownMs] = useState<number>(2400);
  const [soldRecords, setSoldRecords] = useState<Record<string, SoldRecord>>({});
  const [unsoldIds, setUnsoldIds] = useState<Set<string>>(new Set());
  const [feed, setFeed] = useState<FeedEvent[]>([]);
  const [inspectedTeamId, setInspectedTeamId] = useState<TeamId | null>(null);
  const [seasonVerdict, setSeasonVerdict] = useState<SeasonVerdict | null>(null);
  const [decidingWinner, setDecidingWinner] = useState(false);
  const [showAiKeyModal, setShowAiKeyModal] = useState(false);
  const [aiKeyStatus, setAiKeyStatus] = useState<AiKeyStatus>({
    hasKey: false,
    keyBlocked: false,
    blockReason: null,
    callsUsed: 0,
    model: 'default',
  });

  // Multiplayer WebSocket state
  const clientPlayerId = useMemo(() => getOrCreateClientId(), []);
  const initialJoinCode = useMemo(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('room')?.toUpperCase() || '';
  }, []);
  const wsRef = useRef<WebSocket | null>(null);
  const [mpSnapshot, setMpSnapshot] = useState<MultiplayerRoomSnapshot | null>(null);
  const [mpError, setMpError] = useState<string | null>(null);
  const [wsConnecting, setWsConnecting] = useState(false);
  const [lobbySecondsLeft, setLobbySecondsLeft] = useState(120);
  const prevMpBidLenRef = useRef(0);
  const prevMpStatusRef = useRef<AuctionLotStatus>('PRE_AUCTION');

  const lotSeedRef = useRef(1);
  const currentPlayer: AuctionPlayer | null =
    currentIndex < queue.length ? PLAYER_MAP[queue[currentIndex]] : null;

  useEffect(() => {
    fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setAiKeyStatus(data);
      })
      .catch(() => {});
  }, []);

  const pushFeed = useCallback((ev: Omit<FeedEvent, 'id' | 'timestamp'>) => {
    setFeed((prev) => [
      {
        ...ev,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
      },
      ...prev.slice(0, 55),
    ]);
  }, []);

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      soundEngine.muted = next;
      return next;
    });
  };

  // ================= SOLO ENGINE =================
  const initSoloLot = useCallback(
    (idx: number, currentTeams: Record<TeamId, TeamLiveState>, nextQueue: string[]) => {
      if (idx >= nextQueue.length) {
        setLotStatus('AUCTION_COMPLETE');
        return;
      }
      const p = PLAYER_MAP[nextQueue[idx]];
      lotSeedRef.current += 1;
      const vals = computeLotValuations(currentTeams, p, lotSeedRef.current);
      setValuations(vals);
      setCurrentBidCr(null);
      setHighestBidder(null);
      setBidHistory([]);
      setPassedTeams(new Set());
      setCountdownMs(2400);
      setLotStatus('INTRO');
      pushFeed({
        type: 'INFO',
        playerName: p.name,
        message: `LOT #${idx + 1}: ${p.name} (${p.setCode} • ${p.role}) enters at base price ${formatCr(p.basePriceCr)}.`,
      });
    },
    [pushFeed]
  );

  const startSoloAuction = () => {
    setMode('SOLO');
    const controllers = {} as Partial<
      Record<TeamId, { controllerType: 'AI' | 'HUMAN'; ownerName?: string | null }>
    >;
    FRANCHISES.forEach((f) => {
      controllers[f.id] =
        humanTeamId === f.id
          ? { controllerType: 'HUMAN', ownerName: 'You' }
          : { controllerType: 'AI', ownerName: null };
    });

    const freshTeams = createInitialTeamsState(budgetCr, controllers);
    const freshQueue = AUCTION_PLAYERS.map((p) => p.id);
    setTeams(freshTeams);
    setQueue(freshQueue);
    setCurrentIndex(0);
    setSoldRecords({});
    setUnsoldIds(new Set());
    setFeed([]);
    setSeasonVerdict(null);
    setDecidingWinner(false);
    setIsPaused(false);
    initSoloLot(0, freshTeams, freshQueue);
  };

  const resetAll = () => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setMpSnapshot(null);
    setMpError(null);
    setMode('SOLO');
    setTeams(createInitialTeamsState(budgetCr));
    setQueue(AUCTION_PLAYERS.map((p) => p.id));
    setCurrentIndex(0);
    setSoldRecords({});
    setUnsoldIds(new Set());
    setFeed([]);
    setSeasonVerdict(null);
    setDecidingWinner(false);
    setCurrentBidCr(null);
    setHighestBidder(null);
    setBidHistory([]);
    setPassedTeams(new Set());
    setLotStatus('PRE_AUCTION');
    setIsPaused(false);
  };

  const finalizeSoloSale = useCallback(
    (player: AuctionPlayer, winner: TeamId, finalPriceCr: number, bids: BidEntry[]) => {
      soundEngine.playSold();
      const updatedTeams = { ...teams };
      const winTeam = { ...updatedTeams[winner] };
      winTeam.remainingPurseCr = roundCr(winTeam.remainingPurseCr - finalPriceCr);
      winTeam.squad = [
        ...winTeam.squad,
        {
          id: player.id,
          name: player.name,
          role: player.role,
          country: player.country,
          isOverseas: player.isOverseas,
          isUncapped: player.isUncapped,
          priceCr: finalPriceCr,
          wikiTitle: player.wikiTitle,
          tags: player.tags,
        },
      ];
      updatedTeams[winner] = winTeam;
      setTeams(updatedTeams);

      setSoldRecords((prev) => ({
        ...prev,
        [player.id]: {
          playerId: player.id,
          playerName: player.name,
          setCode: player.setCode,
          role: player.role,
          isOverseas: player.isOverseas,
          basePriceCr: player.basePriceCr,
          soldPriceCr: finalPriceCr,
          teamId: winner,
          bidsCount: bids.length,
        },
      }));

      setCurrentBidCr(finalPriceCr);
      setHighestBidder(winner);
      setLotStatus('SOLD');
      setCountdownMs(1600);

      const line = winTeam.controllerType === 'AI' ? pickVoiceLine(winTeam, 'winReaction') : '';
      pushFeed({
        type: 'SOLD',
        teamId: winner,
        playerName: player.name,
        amountCr: finalPriceCr,
        message: `SOLD! ${player.name} joins ${winner} for ${formatCr(finalPriceCr)}! ${line}`,
      });
    },
    [teams, pushFeed]
  );

  const finalizeSoloUnsold = useCallback(
    (player: AuctionPlayer) => {
      soundEngine.playUnsold();
      setUnsoldIds((prev) => new Set(prev).add(player.id));
      setLotStatus('UNSOLD');
      setCountdownMs(1400);
      pushFeed({
        type: 'UNSOLD',
        playerName: player.name,
        message: `UNSOLD: No franchise bid for ${player.name} at ${formatCr(player.basePriceCr)}.`,
      });
    },
    [pushFeed]
  );

  const placeSoloBid = useCallback(
    (teamId: TeamId, amountCr: number, note?: string) => {
      if (!currentPlayer) return;
      const isWar = amountCr >= currentPlayer.basePriceCr * 3.5 || amountCr >= 12;
      soundEngine.playBid(isWar);

      setCurrentBidCr(amountCr);
      setHighestBidder(teamId);
      setLotStatus('BIDDING');
      setCountdownMs(2500);

      setBidHistory((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          teamId,
          amountCr,
          timestamp: Date.now(),
          note,
        },
        ...prev,
      ]);

      const team = teams[teamId];
      const line =
        team.controllerType === 'AI'
          ? currentBidCr === null
            ? pickVoiceLine(team, 'openingBid')
            : isWar
              ? pickVoiceLine(team, 'warEscalation')
              : ''
          : '';

      pushFeed({
        type: isWar ? 'WAR' : 'BID',
        teamId,
        playerName: currentPlayer.name,
        amountCr,
        message: `${teamId} bids ${formatCr(amountCr)} for ${currentPlayer.name}${line ? ` — ${line}` : ''}`,
      });
    },
    [currentPlayer, currentBidCr, teams, pushFeed]
  );

  useEffect(() => {
    if (
      mode !== 'SOLO' ||
      isPaused ||
      lotStatus === 'PRE_AUCTION' ||
      lotStatus === 'AUCTION_COMPLETE' ||
      !currentPlayer
    ) {
      return;
    }

    const tickInterval = 220;
    const stepMs = tickInterval * speed;

    const timer = window.setInterval(() => {
      if (lotStatus === 'INTRO') {
        setCountdownMs((prev) => {
          if (prev - stepMs <= 1400) {
            setLotStatus('BIDDING');
            return 2500;
          }
          return prev - stepMs;
        });
        return;
      }

      if (lotStatus === 'SOLD' || lotStatus === 'UNSOLD') {
        setCountdownMs((prev) => {
          if (prev - stepMs <= 0) {
            const nextIdx = currentIndex + 1;
            setCurrentIndex(nextIdx);
            initSoloLot(nextIdx, teams, queue);
            return 0;
          }
          return prev - stepMs;
        });
        return;
      }

      const nextBid = getNextBidAmount(currentBidCr, currentPlayer.basePriceCr);
      const newlyOut: TeamId[] = [];
      (Object.keys(teams) as TeamId[]).forEach((tid) => {
        if (teams[tid].controllerType === 'HUMAN' || tid === highestBidder || passedTeams.has(tid)) {
          return;
        }
        const maxAfford = getMaxAffordableBid(teams[tid], currentPlayer);
        if ((valuations[tid] ?? 0) < nextBid || maxAfford < nextBid) {
          newlyOut.push(tid);
        }
      });
      if (newlyOut.length > 0) {
        setPassedTeams((prev) => {
          const nextSet = new Set(prev);
          newlyOut.forEach((t) => nextSet.add(t));
          return nextSet;
        });
      }

      const aiBidder = pickNextAiBidder(
        teams,
        valuations,
        currentPlayer,
        highestBidder,
        nextBid,
        passedTeams
      );

      if (aiBidder && countdownMs <= 2150) {
        placeSoloBid(aiBidder, nextBid);
        return;
      }

      setCountdownMs((prev) => {
        const nextMs = prev - stepMs;
        if (nextMs <= 0) {
          if (lotStatus === 'BIDDING') {
            setLotStatus('GOING_ONCE');
            return 1400;
          }
          if (lotStatus === 'GOING_ONCE') {
            setLotStatus('GOING_TWICE');
            return 1300;
          }
          if (lotStatus === 'GOING_TWICE') {
            if (!highestBidder || currentBidCr === null) {
              finalizeSoloUnsold(currentPlayer);
            } else {
              finalizeSoloSale(currentPlayer, highestBidder, currentBidCr, bidHistory);
            }
            return 0;
          }
        }
        return nextMs;
      });
    }, tickInterval);

    return () => window.clearInterval(timer);
  });

  // ================= MULTIPLAYER WEBSOCKET =================
  const connectAndSend = useCallback((initialPayload: Record<string, unknown>) => {
    setMpError(null);
    setWsConnecting(true);
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnecting(false);
      setMode('MULTIPLAYER');
      ws.send(JSON.stringify(initialPayload));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'ERROR') {
          setMpError(data.message);
        } else if (data.type === 'SEASON_VERDICT') {
          setSeasonVerdict(data.verdict as SeasonVerdict);
          if (data.keyStatus) setAiKeyStatus(data.keyStatus as AiKeyStatus);
          setDecidingWinner(false);
        } else if (data.type === 'ROOM_STATE') {
          const snap = data.snapshot as MultiplayerRoomSnapshot;
          setMpSnapshot(snap);
          // Sound cues on incoming multiplayer transitions
          if (snap.bidHistory.length > prevMpBidLenRef.current) {
            soundEngine.playBid((snap.currentBidCr ?? 0) >= 12);
          }
          prevMpBidLenRef.current = snap.bidHistory.length;
          if (snap.lotStatus !== prevMpStatusRef.current) {
            if (snap.lotStatus === 'SOLD') soundEngine.playSold();
            if (snap.lotStatus === 'UNSOLD') soundEngine.playUnsold();
            prevMpStatusRef.current = snap.lotStatus;
          }
        }
      } catch {
        // ignore
      }
    };

    ws.onerror = () => {
      setWsConnecting(false);
      setMpError('Could not connect to multiplayer room server. Make sure the server is running.');
    };

    ws.onclose = () => {
      setWsConnecting(false);
    };
  }, []);

  useEffect(() => {
    if (!mpSnapshot || mpSnapshot.phase !== 'LOBBY') return;
    const updateTimer = () => {
      const left = Math.max(0, Math.ceil((mpSnapshot.lobbyAutofillAt - Date.now()) / 1000));
      setLobbySecondsLeft(left);
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 500);
    return () => window.clearInterval(id);
  }, [mpSnapshot]);

  const sendWs = (payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  // ================= UNIFIED ACTIVE VIEW STATE =================
  const isMpActive = mode === 'MULTIPLAYER' && mpSnapshot !== null;
  const activeTeams = isMpActive ? mpSnapshot.teams : teams;
  const activeBudgetCr = isMpActive ? mpSnapshot.budgetCr : budgetCr;
  const activeLotStatus: AuctionLotStatus = isMpActive
    ? mpSnapshot.phase === 'LOBBY'
      ? 'LOBBY_WAITING'
      : mpSnapshot.lotStatus
    : lotStatus;
  const activePlayer = isMpActive ? mpSnapshot.currentPlayer : currentPlayer;
  const activeUpcoming = isMpActive
    ? mpSnapshot.upcomingPlayers
    : queue.slice(currentIndex + 1, currentIndex + 4).map((id) => PLAYER_MAP[id]).filter(Boolean);
  const activeCurrentBid = isMpActive ? mpSnapshot.currentBidCr : currentBidCr;
  const activeHighestBidder = isMpActive ? mpSnapshot.highestBidder : highestBidder;
  const activeBidHistory = isMpActive ? mpSnapshot.bidHistory : bidHistory;
  const activePassedTeams = useMemo(
    () => (isMpActive ? new Set(mpSnapshot.passedTeams) : passedTeams),
    [isMpActive, mpSnapshot, passedTeams]
  );
  const activeSoldRecords = isMpActive ? mpSnapshot.soldRecords : soldRecords;
  const activeUnsoldIds = useMemo(
    () => (isMpActive ? new Set(mpSnapshot.unsoldIds) : unsoldIds),
    [isMpActive, mpSnapshot, unsoldIds]
  );
  const activeFeed = isMpActive ? mpSnapshot.feed : feed;

  const mpMyTeamId = useMemo(() => {
    if (!mpSnapshot) return null;
    const found = Object.values(mpSnapshot.slots).find((s) => s.playerId === clientPlayerId);
    return found?.teamId ?? null;
  }, [mpSnapshot, clientPlayerId]);

  const activeHumanTeamId = isMpActive ? mpMyTeamId : humanTeamId;
  const activeIsHost = isMpActive ? mpSnapshot.hostPlayerId === clientPlayerId : true;

  const maxCountdown = isMpActive
    ? mpSnapshot.maxCountdownMs || 2500
    : lotStatus === 'GOING_ONCE'
      ? 1400
      : lotStatus === 'GOING_TWICE'
        ? 1300
        : 2500;
  const activeCountdownMs = isMpActive ? mpSnapshot.countdownMs : countdownMs;
  const countdownPct = Math.max(0, Math.min(100, (activeCountdownMs / maxCountdown) * 100));

  const topBuys = useMemo(() => {
    return Object.values(activeSoldRecords)
      .sort((a, b) => b.soldPriceCr - a.soldPriceCr)
      .slice(0, 6);
  }, [activeSoldRecords]);

  // Handlers
  const handleHumanBid = () => {
    if (isMpActive) {
      sendWs({ type: 'PLACE_BID', roomCode: mpSnapshot.roomCode, playerId: clientPlayerId });
      return;
    }
    if (!humanTeamId || !currentPlayer || highestBidder === humanTeamId) return;
    const next = getNextBidAmount(currentBidCr, currentPlayer.basePriceCr);
    if (getMaxAffordableBid(teams[humanTeamId], currentPlayer) < next) return;
    placeSoloBid(humanTeamId, next);
  };

  const handleHumanPass = () => {
    if (isMpActive) {
      sendWs({ type: 'PASS_LOT', roomCode: mpSnapshot.roomCode, playerId: clientPlayerId });
      return;
    }
    if (!humanTeamId) return;
    setPassedTeams((prev) => new Set(prev).add(humanTeamId));
    pushFeed({ type: 'INFO', teamId: humanTeamId, message: `${humanTeamId} (You) passed this lot.` });
  };

  const handleInstantResolve = () => {
    if (isMpActive || !currentPlayer) return;
    if (lotStatus === 'SOLD' || lotStatus === 'UNSOLD') {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      initSoloLot(nextIdx, teams, queue);
      return;
    }

    const entries = (Object.keys(valuations) as TeamId[])
      .filter((tid) => !passedTeams.has(tid) && (valuations[tid] ?? 0) >= currentPlayer.basePriceCr)
      .map((tid) => ({ tid, val: valuations[tid] }))
      .sort((a, b) => b.val - a.val);

    if (entries.length === 0 && currentBidCr === null) {
      finalizeSoloUnsold(currentPlayer);
      return;
    }

    const top = entries[0];
    const second = entries[1];
    let finalPrice = currentBidCr ?? currentPlayer.basePriceCr;
    let winner = highestBidder ?? top?.tid;

    if (top) {
      if (second && (!highestBidder || top.tid !== highestBidder)) {
        const secondCeiling = Math.max(currentBidCr ?? currentPlayer.basePriceCr, second.val);
        finalPrice = Math.min(top.val, getNextBidAmount(secondCeiling, currentPlayer.basePriceCr));
        winner = top.tid;
      } else if (highestBidder && top.tid !== highestBidder && top.val > (currentBidCr ?? 0)) {
        winner = top.tid;
        finalPrice = getNextBidAmount(currentBidCr, currentPlayer.basePriceCr);
      }
    }

    if (!winner) {
      finalizeSoloUnsold(currentPlayer);
      return;
    }

    finalizeSoloSale(currentPlayer, winner, finalPrice, [
      { id: `${Date.now()}-q`, teamId: winner, amountCr: finalPrice, timestamp: Date.now() },
      ...bidHistory,
    ]);
  };

  const handleSummonPlayer = (playerId: string) => {
    if (activeSoldRecords[playerId] || activeUnsoldIds.has(playerId)) return;
    setActiveTab('STAGE');
    if (isMpActive) {
      sendWs({
        type: 'SUMMON_PLAYER',
        roomCode: mpSnapshot.roomCode,
        playerId: clientPlayerId,
        playerIdToSummon: playerId,
      });
      return;
    }

    if (lotStatus === 'PRE_AUCTION') {
      const rest = queue.filter((id) => id !== playerId);
      const nextQueue = [playerId, ...rest];
      setQueue(nextQueue);
      setCurrentIndex(0);
      initSoloLot(0, teams, nextQueue);
      return;
    }

    const upcomingIdx = queue.indexOf(playerId);
    if (upcomingIdx <= currentIndex) return;
    const before = queue.slice(0, currentIndex + 1);
    const after = queue.slice(currentIndex + 1).filter((id) => id !== playerId);
    const nextQueue = [...before, playerId, ...after];
    setQueue(nextQueue);
    setCurrentIndex(currentIndex + 1);
    initSoloLot(currentIndex + 1, teams, nextQueue);
  };

  const handleUpdatePersona = (teamId: TeamId, patch: Partial<TeamPersona>) => {
    setTeams((prev) => ({
      ...prev,
      [teamId]: { ...prev[teamId], persona: { ...prev[teamId].persona, ...patch } },
    }));
  };

  const handleDecideWinner = async () => {
    if (decidingWinner) return;
    setDecidingWinner(true);

    if (isMpActive) {
      sendWs({
        type: 'END_AND_DECIDE_WINNER',
        roomCode: mpSnapshot.roomCode,
        playerId: clientPlayerId,
      });
      return;
    }

    setIsPaused(true);
    setLotStatus('AUCTION_COMPLETE');
    try {
      const res = await fetch('/api/ai/decide-winner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teams }),
      });
      if (res.ok) {
        const data = await res.json();
        setSeasonVerdict(data.verdict as SeasonVerdict);
        if (data.keyStatus) setAiKeyStatus(data.keyStatus as AiKeyStatus);
        setDecidingWinner(false);
        return;
      }
    } catch {
      // Fallback to local engine if backend unreachable
    }
    const ratingMap: Record<string, number> = {};
    AUCTION_PLAYERS.forEach((p) => {
      ratingMap[p.id] = p.rating;
    });
    setSeasonVerdict(simulateSeasonPlayoffs(teams, ratingMap));
    setDecidingWinner(false);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(4, 9, 24, 0.88)',
          backdropFilter: 'blur(16px)',
          borderBottom: '1px solid rgba(245, 184, 46, 0.25)',
          padding: '10px 20px',
        }}
      >
        <div
          style={{
            maxWidth: 1460,
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                background: 'linear-gradient(135deg, #f5b82e, #ea580c)',
                display: 'grid',
                placeItems: 'center',
                color: '#091124',
                boxShadow: '0 4px 16px rgba(245,184,46,0.35)',
              }}
            >
              <Gavel size={22} />
            </div>
            <div>
              <div className="font-display gold-shimmer-text" style={{ fontSize: 26, lineHeight: 0.95 }}>
                IPL MEGA AUCTION ARENA
              </div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                {isMpActive
                  ? `Multiplayer Room ${mpSnapshot.roomCode} • ₹${activeBudgetCr} Cr Equal Cap`
                  : `Solo vs AI & 10-Player Multiplayer • ₹${activeBudgetCr} Cr Equal Cap`}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'STAGE', label: 'Auction Stage', icon: Flame },
              { id: 'POOL', label: `All Players (${AUCTION_PLAYERS.length})`, icon: Users },
              { id: 'FRANCHISES', label: 'Teams & Personas', icon: Wallet },
            ].map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as typeof activeTab)}
                  className={active ? 'btn-ipl-primary' : 'btn-ipl-ghost'}
                  style={{
                    padding: '8px 14px',
                    fontSize: 12.5,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Icon size={14} />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              onClick={() => setShowAiKeyModal(true)}
              className="btn-ipl-ghost"
              style={{
                padding: '7px 11px',
                fontSize: 12,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                borderColor: aiKeyStatus.keyBlocked
                  ? 'rgba(239,68,68,0.55)'
                  : aiKeyStatus.hasKey
                    ? 'rgba(16,185,129,0.5)'
                    : 'rgba(255,255,255,0.14)',
                color: aiKeyStatus.keyBlocked
                  ? '#fca5a5'
                  : aiKeyStatus.hasKey
                    ? '#6ee7b7'
                    : '#e2e8f0',
              }}
              title="AI Judge & API Key Quota Guard status"
            >
              <KeyRound size={13} />
              {aiKeyStatus.keyBlocked
                ? 'Key Blocked'
                : aiKeyStatus.hasKey
                  ? 'AI Judge: ON'
                  : 'AI Judge'}
            </button>

            <button
              onClick={toggleMute}
              className="btn-ipl-ghost"
              style={{ width: 34, height: 34, display: 'grid', placeItems: 'center' }}
              title={muted ? 'Unmute SFX' : 'Mute SFX'}
            >
              {muted ? <VolumeX size={15} color="#94a3b8" /> : <Volume2 size={15} color="#ffd970" />}
            </button>

            <button
              onClick={resetAll}
              className="btn-ipl-ghost"
              style={{ padding: '7px 11px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <RotateCcw size={13} />
              Lobby / Reset
            </button>
          </div>
        </div>
      </header>

      <main
        style={{
          maxWidth: 1460,
          width: '100%',
          margin: '0 auto',
          padding: '18px 20px 36px',
          flex: 1,
        }}
      >
        {activeTab === 'STAGE' && (
          <div
            className="auction-main-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 340px',
              gap: 16,
              alignItems: 'start',
            }}
          >
            <AuctionStage
              mode={mode}
              lotNumber={isMpActive ? mpSnapshot.lotIndex + 1 : currentIndex + 1}
              totalLots={isMpActive ? mpSnapshot.totalLots : queue.length}
              player={activePlayer}
              upcomingPlayers={activeUpcoming}
              lotStatus={activeLotStatus}
              currentBidCr={activeCurrentBid}
              highestBidder={activeHighestBidder}
              bidHistory={activeBidHistory}
              passedTeams={activePassedTeams}
              teams={activeTeams}
              humanTeamId={activeHumanTeamId}
              isHost={activeIsHost}
              isPaused={isPaused}
              speed={isMpActive ? mpSnapshot.speed : speed}
              countdownPct={countdownPct}
              feed={activeFeed}
              budgetCr={activeBudgetCr}
              roomCode={mpSnapshot?.roomCode ?? null}
              lobbySecondsLeft={lobbySecondsLeft}
              slots={mpSnapshot?.slots ?? null}
              mpError={mpError}
              wsConnecting={wsConnecting}
              initialJoinCode={initialJoinCode}
              onChangeBudget={(cr) => {
                setBudgetCr(cr);
                if (lotStatus === 'PRE_AUCTION') {
                  setTeams(createInitialTeamsState(cr));
                }
              }}
              onSelectHumanTeam={setHumanTeamId}
              onStartSolo={startSoloAuction}
              onCreateRoom={(name, team, cr) =>
                connectAndSend({
                  type: 'CREATE_ROOM',
                  playerId: clientPlayerId,
                  playerName: name,
                  teamId: team,
                  budgetCr: cr,
                  speed,
                })
              }
              onJoinRoom={(code, name) =>
                connectAndSend({
                  type: 'JOIN_ROOM',
                  roomCode: code,
                  playerId: clientPlayerId,
                  playerName: name,
                })
              }
              onClaimSlot={(tid) =>
                sendWs({
                  type: 'CLAIM_SLOT',
                  roomCode: mpSnapshot?.roomCode,
                  playerId: clientPlayerId,
                  teamId: tid,
                })
              }
              onStartRoomNow={() =>
                sendWs({ type: 'START_NOW', roomCode: mpSnapshot?.roomCode, playerId: clientPlayerId })
              }
              onLeaveRoom={resetAll}
              onTogglePause={() => {
                if (isMpActive) {
                  sendWs({ type: 'TOGGLE_PAUSE', roomCode: mpSnapshot.roomCode, playerId: clientPlayerId });
                }
                setIsPaused((p) => !p);
              }}
              onChangeSpeed={(s) => {
                if (isMpActive) {
                  sendWs({
                    type: 'SET_SPEED',
                    roomCode: mpSnapshot.roomCode,
                    playerId: clientPlayerId,
                    speed: s,
                  });
                }
                setSpeed(s);
              }}
              onHumanBid={handleHumanBid}
              onHumanPass={handleHumanPass}
              onInstantResolve={handleInstantResolve}
              onNextLot={() => {
                const nextIdx = currentIndex + 1;
                setCurrentIndex(nextIdx);
                initSoloLot(nextIdx, teams, queue);
              }}
              onInspectTeam={setInspectedTeamId}
              decidingWinner={decidingWinner}
              onDecideWinner={handleDecideWinner}
            />

            <aside style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="ipl-panel" style={{ padding: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', letterSpacing: 0.8 }}>
                    FRANCHISE PURSES & GRADES
                  </span>
                  <span style={{ fontSize: 11, color: '#64748b' }}>Click to inspect</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {FRANCHISES.map((f) => {
                    const live = activeTeams[f.id];
                    const analysis = analyzeTeamSquad(live);
                    const pct = Math.min(100, Math.round((live.remainingPurseCr / activeBudgetCr) * 100));
                    const isMe = activeHumanTeamId === f.id;

                    return (
                      <button
                        key={f.id}
                        onClick={() => setInspectedTeamId(f.id)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '8px 10px',
                          borderRadius: 11,
                          background: isMe ? 'rgba(34, 211, 238, 0.1)' : 'rgba(255,255,255,0.035)',
                          border: isMe ? '1px solid rgba(34, 211, 238, 0.45)' : '1px solid rgba(255,255,255,0.07)',
                          color: '#fff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <TeamBadge teamId={f.id} size={30} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 700, fontSize: 12.5 }}>
                              {f.id}{' '}
                              {live.controllerType === 'HUMAN' && (
                                <span style={{ fontSize: 9.5, color: '#22d3ee' }}>
                                  ({isMe ? 'YOU' : live.ownerName || 'P'})
                                </span>
                              )}
                            </span>
                            <span className="font-mono" style={{ fontSize: 12, fontWeight: 700, color: '#ffd970' }}>
                              {formatCrShort(live.remainingPurseCr)}
                            </span>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                            <div style={{ flex: 1, height: 4, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                              <div
                                style={{
                                  width: `${pct}%`,
                                  height: '100%',
                                  background: f.primaryColor,
                                }}
                              />
                            </div>
                            <span style={{ fontSize: 10.5, color: '#94a3b8' }}>
                              {live.squad.length}/25 • {analysis.grade}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ipl-panel" style={{ padding: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                  <Trophy size={15} color="#ffd970" />
                  <span style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', letterSpacing: 0.8 }}>
                    TOP AUCTION BUYS
                  </span>
                </div>
                {topBuys.length === 0 ? (
                  <div style={{ fontSize: 12, color: '#64748b', padding: '10px 0' }}>
                    Start an auction to watch marquee bidding wars unfold!
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {topBuys.map((rec, idx) => (
                      <div
                        key={rec.playerId}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '7px 9px',
                          borderRadius: 10,
                          background: 'rgba(255,255,255,0.035)',
                          borderLeft: `3px solid ${FRANCHISE_MAP[rec.teamId].primaryColor}`,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span className="font-mono" style={{ fontSize: 11, color: '#64748b' }}>
                            #{idx + 1}
                          </span>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 700, fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {rec.playerName}
                            </div>
                            <div style={{ fontSize: 10.5, color: '#94a3b8' }}>{rec.teamId}</div>
                          </div>
                        </div>
                        <span className="font-mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#ffd970' }}>
                          {formatCr(rec.soldPriceCr)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'POOL' && (
          <PlayerPoolExplorer
            soldRecords={activeSoldRecords}
            unsoldIds={activeUnsoldIds}
            currentPlayerId={activeLotStatus === 'PRE_AUCTION' || activeLotStatus === 'LOBBY_WAITING' ? null : activePlayer?.id ?? null}
            canSummon={activeIsHost}
            onSummonPlayer={handleSummonPlayer}
          />
        )}

        {activeTab === 'FRANCHISES' && (
          <FranchiseGuideView budgetCr={activeBudgetCr} onInspectTeam={setInspectedTeamId} />
        )}
      </main>

      {inspectedTeamId && (
        <TeamInspectorModal
          team={activeTeams[inspectedTeamId]}
          startingPurseCr={activeBudgetCr}
          allowPersonaEdit={mode === 'SOLO'}
          onClose={() => setInspectedTeamId(null)}
          onUpdatePersona={handleUpdatePersona}
        />
      )}

      {seasonVerdict && (
        <WinnerVerdictModal
          verdict={seasonVerdict}
          onClose={() => setSeasonVerdict(null)}
        />
      )}

      {showAiKeyModal && (
        <AiKeyModal
          status={aiKeyStatus}
          onUpdatedStatus={setAiKeyStatus}
          onClose={() => setShowAiKeyModal(false)}
        />
      )}
    </div>
  );
}

export default App;
