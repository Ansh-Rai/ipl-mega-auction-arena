import React, { useState } from 'react';
import {
  Gavel,
  Flame,
  Play,
  Pause,
  SkipForward,
  FastForward,
  Hand,
  Ban,
  ShieldAlert,
  Users,
  Bot,
  Copy,
  Check,
  Clock,
  LogOut,
  PlusCircle,
  DoorOpen,
  Trophy,
  Loader2,
} from 'lucide-react';
import { FRANCHISES, FRANCHISE_MAP } from '../data/franchises';
import { getMaxAffordableBid } from '../engine/auctionEngine';
import {
  AuctionLotStatus,
  AuctionPlayer,
  BidEntry,
  FeedEvent,
  RoomSlotInfo,
  SimSpeed,
  TeamId,
  TeamLiveState,
} from '../types';
import {
  formatCr,
  formatCrShort,
  getCountryFlag,
  getNextBidAmount,
  ROLE_LABELS,
} from '../utils/format';
import { PlayerPortrait } from './PlayerPortrait';
import { TeamBadge } from './TeamBadge';

interface AuctionStageProps {
  mode: 'SOLO' | 'MULTIPLAYER';
  lotNumber: number;
  totalLots: number;
  player: AuctionPlayer | null;
  upcomingPlayers: AuctionPlayer[];
  lotStatus: AuctionLotStatus;
  currentBidCr: number | null;
  highestBidder: TeamId | null;
  bidHistory: BidEntry[];
  passedTeams: Set<TeamId>;
  teams: Record<TeamId, TeamLiveState>;
  humanTeamId: TeamId | null;
  isHost: boolean;
  isPaused: boolean;
  speed: SimSpeed;
  countdownPct: number;
  feed: FeedEvent[];
  budgetCr: number;
  // Multiplayer lobby props
  roomCode: string | null;
  lobbySecondsLeft: number;
  slots: Record<TeamId, RoomSlotInfo> | null;
  mpError: string | null;
  wsConnecting: boolean;
  initialJoinCode: string;
  // Callbacks
  onChangeBudget: (cr: number) => void;
  onSelectHumanTeam: (teamId: TeamId | null) => void;
  onStartSolo: () => void;
  onCreateRoom: (playerName: string, preferredTeam: TeamId, budgetCr: number) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onClaimSlot: (teamId: TeamId) => void;
  onStartRoomNow: () => void;
  onLeaveRoom: () => void;
  onTogglePause: () => void;
  onChangeSpeed: (s: SimSpeed) => void;
  onHumanBid: () => void;
  onHumanPass: () => void;
  onInstantResolve: () => void;
  onNextLot: () => void;
  onInspectTeam: (teamId: TeamId) => void;
  decidingWinner: boolean;
  onDecideWinner: () => void;
}

export const AuctionStage: React.FC<AuctionStageProps> = ({
  mode,
  lotNumber,
  totalLots,
  player,
  upcomingPlayers,
  lotStatus,
  currentBidCr,
  highestBidder,
  bidHistory,
  passedTeams,
  teams,
  humanTeamId,
  isHost,
  isPaused,
  speed,
  countdownPct,
  feed,
  budgetCr,
  roomCode,
  lobbySecondsLeft,
  slots,
  mpError,
  wsConnecting,
  initialJoinCode,
  onChangeBudget,
  onSelectHumanTeam,
  onStartSolo,
  onCreateRoom,
  onJoinRoom,
  onClaimSlot,
  onStartRoomNow,
  onLeaveRoom,
  onTogglePause,
  onChangeSpeed,
  onHumanBid,
  onHumanPass,
  onInstantResolve,
  onNextLot,
  onInspectTeam,
  decidingWinner,
  onDecideWinner,
}) => {
  const [lobbyTab, setLobbyTab] = useState<'SOLO' | 'MULTIPLAYER'>(
    initialJoinCode ? 'MULTIPLAYER' : 'SOLO'
  );
  const [playerName, setPlayerName] = useState('Captain');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [mpPreferredTeam, setMpPreferredTeam] = useState<TeamId>('CSK');
  const [copiedLink, setCopiedLink] = useState(false);

  const handleCopyInvite = () => {
    if (!roomCode) return;
    const url = `${window.location.origin}/?room=${roomCode}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  if (lotStatus === 'PRE_AUCTION') {
    return (
      <div className="ipl-panel-gold stadium-grid-bg" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#ffd970', fontSize: 12, fontWeight: 700, letterSpacing: 1.4 }}>
            <Gavel size={15} />
            OPEN MEGA AUCTION • EQUAL PURSE • ALL STARS ELIGIBLE
          </div>
          <h1 className="font-display gold-shimmer-text" style={{ margin: 0, fontSize: 48, lineHeight: 0.96 }}>
            IPL MEGA AUCTION ARENA
          </h1>
          <p style={{ margin: 0, color: '#cbd5e1', fontSize: 14, maxWidth: 780, lineHeight: 1.55 }}>
            Every franchise starts with an <strong>equal ₹{budgetCr} Cr purse</strong> and <strong>0 retained players</strong>. Virat Kohli, Jasprit Bumrah, MS Dhoni, Rohit Sharma, Rashid Khan, Rishabh Pant &amp; {totalLots} stars all enter the auction pool! Play solo against 9 AI personas or host a live <strong>10-player multiplayer room</strong>.
          </p>
        </div>

        {/* Mode Selector Tabs */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            onClick={() => setLobbyTab('SOLO')}
            className={lobbyTab === 'SOLO' ? 'btn-ipl-primary' : 'btn-ipl-ghost'}
            style={{ padding: '11px 20px', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <Bot size={17} />
            Single Player vs AI
          </button>
          <button
            onClick={() => setLobbyTab('MULTIPLAYER')}
            className={lobbyTab === 'MULTIPLAYER' ? 'btn-ipl-primary' : 'btn-ipl-ghost'}
            style={{ padding: '11px 20px', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <Users size={17} />
            Multiplayer Room (Up to 10 Players)
          </button>

          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: '#94a3b8' }}>Equal Purse:</span>
            {[100, 120, 150].map((cr) => (
              <button
                key={cr}
                onClick={() => onChangeBudget(cr)}
                className={budgetCr === cr ? 'btn-ipl-primary' : 'btn-ipl-ghost'}
                style={{ padding: '6px 11px', fontSize: 12 }}
              >
                ₹{cr} Cr
              </button>
            ))}
          </div>
        </div>

        {lobbyTab === 'SOLO' ? (
          <>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 10, letterSpacing: 0.8 }}>
                PICK YOUR FRANCHISE (OR SPECTATE ALL 10 AI PERSONAS)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 10 }}>
                <button
                  onClick={() => onSelectHumanTeam(null)}
                  style={{
                    textAlign: 'left',
                    padding: '12px 14px',
                    borderRadius: 14,
                    cursor: 'pointer',
                    background: humanTeamId === null ? 'rgba(245,184,46,0.16)' : 'rgba(255,255,255,0.04)',
                    border: humanTeamId === null ? '2px solid #f5b82e' : '1px solid rgba(255,255,255,0.12)',
                    color: '#fff',
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 14, color: '#ffd970' }}>Spectate 10 AI Teams</div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                    Watch all 10 AI personas clash with ₹{budgetCr} Cr each
                  </div>
                </button>

                {FRANCHISES.map((f) => {
                  const selected = humanTeamId === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => onSelectHumanTeam(f.id)}
                      style={{
                        textAlign: 'left',
                        padding: '10px 12px',
                        borderRadius: 14,
                        cursor: 'pointer',
                        background: selected ? `${f.primaryColor}33` : 'rgba(255,255,255,0.04)',
                        border: selected ? `2px solid ${f.accentColor}` : '1px solid rgba(255,255,255,0.1)',
                        color: '#fff',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <TeamBadge teamId={f.id} size={38} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>Play as {f.id}</div>
                        <div className="font-mono" style={{ fontSize: 11.5, color: '#ffd970' }}>
                          ₹{budgetCr} Cr • 0/25
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <button
                onClick={onStartSolo}
                className="btn-ipl-primary"
                style={{ padding: '14px 28px', fontSize: 16, display: 'inline-flex', alignItems: 'center', gap: 10 }}
              >
                <Gavel size={20} />
                START SOLO AUCTION ({humanTeamId ? `Playing as ${humanTeamId}` : '10 AI Spectate'})
              </button>
              <span style={{ fontSize: 12.5, color: '#94a3b8' }}>
                Lot #1 starts with <strong>Icon Superstars</strong> — Virat Kohli, Jasprit Bumrah, Rohit Sharma, MS Dhoni!
              </span>
            </div>
          </>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
            {/* Create Room Card */}
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                background: 'rgba(4,9,26,0.72)',
                border: '1px solid rgba(245,184,46,0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 16, color: '#ffd970' }}>
                <PlusCircle size={18} />
                Create Multiplayer Room
              </div>
              <div style={{ fontSize: 12.5, color: '#94a3b8', lineHeight: 1.45 }}>
                10 franchise slots open for <strong>2 minutes</strong>. Any unfilled slots automatically become smart AI teams when the timer ends (or start early anytime).
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, color: '#cbd5e1', marginBottom: 4 }}>
                  Your Name
                </label>
                <input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={18}
                  placeholder="Enter your name"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 10,
                    background: 'rgba(13,25,58,0.85)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#fff',
                    fontSize: 13.5,
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, color: '#cbd5e1', marginBottom: 4 }}>
                  Starting Franchise
                </label>
                <select
                  value={mpPreferredTeam}
                  onChange={(e) => setMpPreferredTeam(e.target.value as TeamId)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 10,
                    background: 'rgba(13,25,58,0.85)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#fff',
                    fontSize: 13.5,
                  }}
                >
                  {FRANCHISES.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.id} — {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={() => onCreateRoom(playerName, mpPreferredTeam, budgetCr)}
                disabled={wsConnecting || !playerName.trim()}
                className="btn-ipl-primary"
                style={{ padding: '11px 18px', fontSize: 14, marginTop: 'auto' }}
              >
                {wsConnecting ? 'Connecting...' : `Create 10-Slot Room (₹${budgetCr} Cr)`}
              </button>
            </div>

            {/* Join Room Card */}
            <div
              style={{
                padding: 18,
                borderRadius: 16,
                background: 'rgba(4,9,26,0.72)',
                border: '1px solid rgba(56,189,248,0.35)',
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 16, color: '#7dd3fc' }}>
                <DoorOpen size={18} />
                Join Existing Room
              </div>
              <div style={{ fontSize: 12.5, color: '#94a3b8', lineHeight: 1.45 }}>
                Have a room code or invite link from a friend? Enter it below to claim one of the 10 IPL franchises!
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, color: '#cbd5e1', marginBottom: 4 }}>
                  Your Name
                </label>
                <input
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={18}
                  placeholder="Enter your name"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 10,
                    background: 'rgba(13,25,58,0.85)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#fff',
                    fontSize: 13.5,
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, color: '#cbd5e1', marginBottom: 4 }}>
                  Room Code
                </label>
                <input
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="e.g. IPL4829"
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 10,
                    background: 'rgba(13,25,58,0.85)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    color: '#fff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 14,
                    textTransform: 'uppercase',
                  }}
                />
              </div>

              <button
                onClick={() => onJoinRoom(joinCode, playerName)}
                disabled={wsConnecting || !joinCode.trim() || !playerName.trim()}
                className="btn-ipl-ghost"
                style={{
                  padding: '11px 18px',
                  fontSize: 14,
                  marginTop: 'auto',
                  borderColor: 'rgba(56,189,248,0.5)',
                  color: '#7dd3fc',
                }}
              >
                {wsConnecting ? 'Joining...' : 'Join Room'}
              </button>
            </div>
          </div>
        )}

        {mpError && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 10,
              background: 'rgba(239,68,68,0.14)',
              border: '1px solid rgba(239,68,68,0.45)',
              color: '#fca5a5',
              fontSize: 13,
            }}
          >
            {mpError}
          </div>
        )}
      </div>
    );
  }

  // ===================== MULTIPLAYER 10-SLOT LOBBY =====================
  if (lotStatus === 'LOBBY_WAITING' && slots) {
    const mins = Math.floor(lobbySecondsLeft / 60);
    const secs = lobbySecondsLeft % 60;
    const timerStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const humanCount = Object.values(slots).filter((s) => s.controllerType === 'HUMAN').length;

    return (
      <div className="ipl-panel-gold stadium-grid-bg" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#7dd3fc', letterSpacing: 1 }}>
              LIVE MULTIPLAYER LOBBY • EQUAL PURSE ₹{budgetCr} CR
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 4 }}>
              <h2 className="font-display gold-shimmer-text" style={{ margin: 0, fontSize: 40, lineHeight: 1 }}>
                ROOM: {roomCode}
              </h2>
              <button
                onClick={handleCopyInvite}
                className="btn-ipl-ghost"
                style={{ padding: '7px 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {copiedLink ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                {copiedLink ? 'Invite Link Copied!' : 'Copy Invite Link'}
              </button>
            </div>
          </div>

          <div
            style={{
              padding: '10px 16px',
              borderRadius: 14,
              background: 'rgba(245,184,46,0.14)',
              border: '1px solid rgba(245,184,46,0.45)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Clock size={20} color="#ffd970" />
            <div>
              <div style={{ fontSize: 10.5, color: '#cbd5e1' }}>AI AUTO-FILL COUNTDOWN</div>
              <div className="font-mono" style={{ fontSize: 22, fontWeight: 800, color: '#ffd970', lineHeight: 1.1 }}>
                {timerStr}
              </div>
            </div>
          </div>
        </div>

        <div style={{ fontSize: 13, color: '#cbd5e1' }}>
          <strong>{humanCount} / 10</strong> human slots filled. Click any <strong>OPEN</strong> franchise below to claim it. Unfilled slots automatically fill as AI teams when the 2:00 timer hits 00:00!
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 10 }}>
          {FRANCHISES.map((f) => {
            const slot = slots[f.id];
            const isMine = humanTeamId === f.id;
            const isHuman = slot.controllerType === 'HUMAN';

            return (
              <button
                key={f.id}
                onClick={() => (!isHuman ? onClaimSlot(f.id) : undefined)}
                disabled={isHuman && !isMine}
                style={{
                  textAlign: 'left',
                  padding: 12,
                  borderRadius: 14,
                  cursor: isHuman ? 'default' : 'pointer',
                  background: isMine
                    ? `${f.primaryColor}33`
                    : isHuman
                      ? 'rgba(16,185,129,0.08)'
                      : 'rgba(255,255,255,0.04)',
                  border: isMine
                    ? `2px solid ${f.accentColor}`
                    : isHuman
                      ? '1px solid rgba(16,185,129,0.4)'
                      : '1px dashed rgba(255,255,255,0.2)',
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <TeamBadge teamId={f.id} size={42} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5 }}>{f.id}</div>
                  {isHuman ? (
                    <div style={{ fontSize: 12, color: isMine ? '#ffd970' : '#6ee7b7', fontWeight: 600 }}>
                      {slot.playerName} {isMine ? '(You)' : ''}
                    </div>
                  ) : (
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>OPEN • Click to Claim</div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {isHost ? (
              <button
                onClick={onStartRoomNow}
                className="btn-ipl-primary"
                style={{ padding: '12px 24px', fontSize: 14.5, display: 'inline-flex', alignItems: 'center', gap: 8 }}
              >
                <Gavel size={18} />
                Start Now &amp; Autofill {10 - humanCount} Slots as AI
              </button>
            ) : (
              <span style={{ fontSize: 13, color: '#94a3b8', padding: '10px 0' }}>
                Waiting for host to start early or 2:00 auto-start...
              </span>
            )}
          </div>

          <button
            onClick={onLeaveRoom}
            className="btn-ipl-ghost"
            style={{ padding: '9px 14px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <LogOut size={14} />
            Leave Room
          </button>
        </div>
      </div>
    );
  }

  if (lotStatus === 'AUCTION_COMPLETE' || !player) {
    return (
      <div className="ipl-panel-gold stadium-grid-bg" style={{ padding: 34, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
        <Trophy size={48} color="#ffd970" />
        <h2 className="font-display gold-shimmer-text" style={{ fontSize: 46, margin: 0, lineHeight: 1 }}>
          MEGA AUCTION COMPLETE!
        </h2>
        <p style={{ color: '#cbd5e1', fontSize: 14, maxWidth: 560, margin: 0 }}>
          All squads are locked! Run the AI Season Judge &amp; Playoff Simulator to crown the IPL Champion, or click any franchise on the right to inspect their squad.
        </p>
        <button
          onClick={onDecideWinner}
          disabled={decidingWinner}
          className="btn-ipl-primary"
          style={{ padding: '13px 26px', fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8 }}
        >
          {decidingWinner ? <Loader2 size={18} className="animate-spin" /> : <Trophy size={18} />}
          {decidingWinner ? 'Evaluating All 10 Squads...' : 'Reveal AI Season Champion & Rankings'}
        </button>
      </div>
    );
  }

  const nextBid = getNextBidAmount(currentBidCr, player.basePriceCr);
  const leadingTeam = highestBidder ? FRANCHISE_MAP[highestBidder] : null;
  const isWar = currentBidCr !== null && (currentBidCr >= player.basePriceCr * 4 || currentBidCr >= 14);
  const isRecordTerritory = currentBidCr !== null && currentBidCr >= 23;

  const humanTeam = humanTeamId ? teams[humanTeamId] : null;
  const humanMaxAfford = humanTeam ? getMaxAffordableBid(humanTeam, player) : 0;
  const humanCanBid =
    Boolean(humanTeam) &&
    highestBidder !== humanTeamId &&
    !passedTeams.has(humanTeamId!) &&
    (lotStatus === 'BIDDING' || lotStatus === 'GOING_ONCE' || lotStatus === 'GOING_TWICE') &&
    humanMaxAfford >= nextBid;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Control Strip */}
      <div
        className="ipl-panel"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {mode === 'MULTIPLAYER' && roomCode && (
            <span
              className="font-mono"
              style={{
                padding: '4px 9px',
                borderRadius: 8,
                background: 'rgba(56,189,248,0.16)',
                border: '1px solid rgba(56,189,248,0.4)',
                color: '#7dd3fc',
                fontSize: 11.5,
                fontWeight: 700,
              }}
            >
              ROOM {roomCode}
            </span>
          )}
          <span
            style={{
              padding: '4px 10px',
              borderRadius: 8,
              background: 'rgba(245,184,46,0.16)',
              border: '1px solid rgba(245,184,46,0.42)',
              color: '#ffd970',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            SET {player.setCode} • {player.setName.toUpperCase()}
          </span>
          <span className="font-mono" style={{ fontSize: 12, color: '#94a3b8' }}>
            LOT {lotNumber} / {totalLots}
          </span>
          {upcomingPlayers.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#64748b' }}>
              <span>Next:</span>
              {upcomingPlayers.slice(0, 2).map((up) => (
                <span
                  key={up.id}
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.05)',
                    color: '#cbd5e1',
                  }}
                >
                  {up.name}
                </span>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {isHost && (
            <>
              <button
                onClick={onTogglePause}
                className="btn-ipl-ghost"
                style={{ padding: '6px 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                {isPaused ? <Play size={14} color="#34d399" /> : <Pause size={14} color="#ffd970" />}
                {isPaused ? 'Resume' : 'Pause'}
              </button>

              <div style={{ display: 'inline-flex', background: 'rgba(255,255,255,0.05)', borderRadius: 9, padding: 2 }}>
                {([1, 2, 4] as SimSpeed[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => onChangeSpeed(s)}
                    style={{
                      border: 'none',
                      borderRadius: 7,
                      padding: '4px 9px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      background: speed === s ? '#f5b82e' : 'transparent',
                      color: speed === s ? '#091124' : '#94a3b8',
                    }}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </>
          )}

          {mode === 'SOLO' && (
            <>
              <button
                onClick={onInstantResolve}
                disabled={lotStatus === 'SOLD' || lotStatus === 'UNSOLD'}
                className="btn-ipl-ghost"
                style={{ padding: '6px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <FastForward size={14} />
                Quick Hammer
              </button>
              <button
                onClick={onNextLot}
                className="btn-ipl-ghost"
                style={{ padding: '6px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <SkipForward size={14} />
                Next Lot
              </button>
            </>
          )}

          {isHost && (
            <button
              onClick={onDecideWinner}
              disabled={decidingWinner}
              className="btn-ipl-primary"
              style={{ padding: '6px 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 5 }}
              title="Finish auction and run AI Season Champion verdict"
            >
              {decidingWinner ? <Loader2 size={13} className="animate-spin" /> : <Trophy size={13} />}
              {decidingWinner ? 'Judging...' : 'Decide Winner'}
            </button>
          )}
        </div>
      </div>

      {/* Main Spotlight Card */}
      <div
        className={`ipl-panel-gold stadium-grid-bg ${isWar ? 'animate-war-glow' : ''}`}
        style={{
          padding: 20,
          position: 'relative',
          overflow: 'hidden',
          borderColor: leadingTeam ? `${leadingTeam.primaryColor}aa` : undefined,
        }}
      >
        {leadingTeam && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: `radial-gradient(circle at 80% 30%, ${leadingTeam.primaryColor}28, transparent 62%)`,
            }}
          />
        )}

        {(lotStatus === 'SOLD' || lotStatus === 'UNSOLD') && (
          <div
            className="animate-gavel"
            style={{
              position: 'absolute',
              top: 16,
              right: 20,
              zIndex: 5,
              padding: '6px 18px',
              borderRadius: 10,
              border: `3px solid ${lotStatus === 'SOLD' ? '#10b981' : '#ef4444'}`,
              background: lotStatus === 'SOLD' ? 'rgba(6, 78, 59, 0.92)' : 'rgba(127, 29, 29, 0.92)',
              color: '#fff',
              fontFamily: 'var(--font-display)',
              fontSize: 30,
              letterSpacing: 2,
              boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            }}
          >
            {lotStatus === 'SOLD' ? `SOLD TO ${highestBidder}!` : 'UNSOLD'}
          </div>
        )}

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1.35fr) minmax(260px, 1fr)',
            gap: 20,
            position: 'relative',
            zIndex: 2,
          }}
        >
          {/* Player Spotlight */}
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
            <PlayerPortrait
              name={player.name}
              wikiTitle={player.wikiTitle}
              role={player.role}
              teamId={highestBidder ?? null}
              size={146}
              rounded={20}
            />

            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 18 }}>{getCountryFlag(player.country)}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: '#94a3b8', letterSpacing: 0.6 }}>
                  {player.country.toUpperCase()} • {player.isOverseas ? 'OVERSEAS' : 'INDIAN'} •{' '}
                  {player.isUncapped ? 'UNCAPPED' : 'CAPPED'}
                </span>
              </div>

              <h2 className="font-display" style={{ margin: '4px 0', fontSize: 44, lineHeight: 0.95 }}>
                {player.name}
              </h2>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                <span
                  style={{
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: 'rgba(56, 189, 248, 0.16)',
                    border: '1px solid rgba(56, 189, 248, 0.36)',
                    color: '#7dd3fc',
                    fontSize: 11.5,
                    fontWeight: 700,
                  }}
                >
                  {ROLE_LABELS[player.role]}
                </span>
                <span
                  className="font-mono"
                  style={{
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: 'rgba(255,255,255,0.07)',
                    fontSize: 11.5,
                    color: '#e2e8f0',
                  }}
                >
                  Base: {formatCr(player.basePriceCr)}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                {player.tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      fontSize: 11,
                      padding: '2px 8px',
                      borderRadius: 6,
                      background: 'rgba(255,255,255,0.05)',
                      color: '#cbd5e1',
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Live Bid Box */}
          <div
            style={{
              padding: 16,
              borderRadius: 16,
              background: 'rgba(4, 9, 26, 0.78)',
              border: '1px solid rgba(255,255,255,0.12)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: '#94a3b8', letterSpacing: 1 }}>
                {currentBidCr ? 'CURRENT HIGHEST BID' : 'OPENING BASE PRICE'}
              </span>
              {isWar && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: isRecordTerritory ? 'rgba(239,68,68,0.24)' : 'rgba(245,158,11,0.22)',
                    border: `1px solid ${isRecordTerritory ? '#ef4444' : '#f59e0b'}`,
                    color: isRecordTerritory ? '#fca5a5' : '#fde68a',
                    fontSize: 10.5,
                    fontWeight: 800,
                  }}
                >
                  <Flame size={12} />
                  {isRecordTerritory ? 'RECORD ZONE!' : 'BIDDING WAR!'}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div
                  key={currentBidCr ?? 'base'}
                  className="font-display gold-shimmer-text animate-bid-pop"
                  style={{ fontSize: 54, lineHeight: 0.9 }}
                >
                  {formatCr(currentBidCr ?? player.basePriceCr)}
                </div>
                <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 4 }}>
                  {bidHistory.length} {bidHistory.length === 1 ? 'bid' : 'bids'} placed • Next:{' '}
                  <span className="font-mono" style={{ color: '#e2e8f0' }}>
                    {formatCr(nextBid)}
                  </span>
                </div>
              </div>

              {leadingTeam ? (
                <div
                  onClick={() => onInspectTeam(leadingTeam.id)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    cursor: 'pointer',
                    gap: 4,
                  }}
                  title="Inspect leading team squad"
                >
                  <TeamBadge teamId={leadingTeam.id} size={58} />
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#ffd970' }}>
                    LEADING
                  </span>
                </div>
              ) : (
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 14,
                    border: '1px dashed rgba(255,255,255,0.2)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: 11,
                    color: '#64748b',
                    textAlign: 'center',
                  }}
                >
                  Awaiting Paddle
                </div>
              )}
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
                <span
                  style={{
                    fontWeight: 700,
                    color:
                      lotStatus === 'GOING_TWICE'
                        ? '#f87171'
                        : lotStatus === 'GOING_ONCE'
                          ? '#fbbf24'
                          : '#38bdf8',
                  }}
                >
                  {lotStatus === 'INTRO' && 'INTRODUCING PLAYER...'}
                  {lotStatus === 'BIDDING' && 'FLOOR OPEN FOR BIDS'}
                  {lotStatus === 'GOING_ONCE' && 'GOING ONCE...'}
                  {lotStatus === 'GOING_TWICE' && 'GOING TWICE — FINAL CALL!'}
                  {lotStatus === 'SOLD' && `HAMMER DOWN — SOLD TO ${highestBidder}!`}
                  {lotStatus === 'UNSOLD' && 'HAMMER DOWN — UNSOLD'}
                </span>
                <span className="font-mono" style={{ color: '#64748b' }}>
                  {Math.round(countdownPct)}%
                </span>
              </div>
              <div style={{ height: 7, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${countdownPct}%`,
                    height: '100%',
                    transition: 'width 120ms linear',
                    background:
                      lotStatus === 'GOING_TWICE'
                        ? 'linear-gradient(90deg, #ef4444, #f97316)'
                        : lotStatus === 'GOING_ONCE'
                          ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                          : 'linear-gradient(90deg, #0ea5e9, #f5b82e)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Human Controls */}
        {humanTeamId && (
          <div
            style={{
              marginTop: 14,
              padding: '12px 14px',
              borderRadius: 14,
              background: 'rgba(15, 23, 42, 0.85)',
              border: `1px solid ${FRANCHISE_MAP[humanTeamId].primaryColor}88`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              position: 'relative',
              zIndex: 3,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <TeamBadge teamId={humanTeamId} size={36} />
              <div>
                <div style={{ fontWeight: 700, fontSize: 13 }}>
                  Your Franchise: {FRANCHISE_MAP[humanTeamId].name}
                </div>
                <div className="font-mono" style={{ fontSize: 11.5, color: '#ffd970' }}>
                  Purse: {formatCr(teams[humanTeamId].remainingPurseCr)} • Max Safe Bid: {formatCr(humanMaxAfford)} •{' '}
                  {teams[humanTeamId].squad.length}/25
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <button
                onClick={onHumanBid}
                disabled={!humanCanBid}
                className="btn-ipl-primary"
                style={{
                  padding: '10px 20px',
                  fontSize: 14,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Hand size={16} />
                {highestBidder === humanTeamId
                  ? 'YOU HOLD HIGHEST BID'
                  : `RAISE PADDLE (${formatCr(nextBid)})`}
              </button>
              <button
                onClick={onHumanPass}
                disabled={
                  passedTeams.has(humanTeamId) ||
                  highestBidder === humanTeamId ||
                  lotStatus === 'SOLD' ||
                  lotStatus === 'UNSOLD'
                }
                className="btn-ipl-ghost"
                style={{ padding: '10px 14px', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <Ban size={14} />
                {passedTeams.has(humanTeamId) ? 'Passed' : 'Pass Lot'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 10-Team Table Grid */}
      <div className="ipl-panel" style={{ padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', letterSpacing: 0.9 }}>
            10 FRANCHISE TABLES (HUMAN + AI PERSONAS)
          </span>
          <span style={{ fontSize: 11, color: '#64748b' }}>
            {Object.values(teams).filter((t) => !passedTeams.has(t.id)).length} tables active
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: 8,
          }}
        >
          {FRANCHISES.map((f) => {
            const live = teams[f.id];
            const isLeader = highestBidder === f.id;
            const isPassed = passedTeams.has(f.id);
            const canAfford = getMaxAffordableBid(live, player) >= nextBid;
            const isHuman = live.controllerType === 'HUMAN';
            const isMe = humanTeamId === f.id;

            return (
              <button
                key={f.id}
                onClick={() => onInspectTeam(f.id)}
                style={{
                  textAlign: 'left',
                  padding: '9px 10px',
                  borderRadius: 12,
                  cursor: 'pointer',
                  background: isLeader
                    ? `linear-gradient(135deg, ${f.primaryColor}44, rgba(13, 25, 58, 0.95))`
                    : isPassed || !canAfford
                      ? 'rgba(255,255,255,0.02)'
                      : 'rgba(255,255,255,0.05)',
                  border: isLeader
                    ? `2px solid ${f.accentColor}`
                    : isMe
                      ? '1.5px solid #22d3ee'
                      : '1px solid rgba(255,255,255,0.09)',
                  opacity: isPassed && !isLeader ? 0.55 : 1,
                  color: '#fff',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <TeamBadge teamId={f.id} size={28} />
                    <span style={{ fontWeight: 800, fontSize: 13 }}>{f.id}</span>
                  </div>
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: 6,
                      background: isLeader
                        ? '#f5b82e'
                        : !canAfford
                          ? 'rgba(239,68,68,0.2)'
                          : isPassed
                            ? 'rgba(148,163,184,0.16)'
                            : 'rgba(16,185,129,0.18)',
                      color: isLeader
                        ? '#091124'
                        : !canAfford
                          ? '#fca5a5'
                          : isPassed
                            ? '#94a3b8'
                            : '#6ee7b7',
                    }}
                  >
                    {isLeader ? 'LEADING' : !canAfford ? 'CAPPED' : isPassed ? 'OUT' : 'READY'}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#cbd5e1' }}>
                  <span className="font-mono" style={{ color: '#ffd970', fontWeight: 700 }}>
                    {formatCrShort(live.remainingPurseCr)}
                  </span>
                  <span style={{ color: '#94a3b8' }}>{live.squad.length}/25</span>
                </div>

                <div
                  style={{
                    fontSize: 10,
                    color: isHuman ? '#67e8f9' : '#94a3b8',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {isHuman ? `👤 ${live.ownerName || 'Player'}${isMe ? ' (You)' : ''}` : `🤖 AI • ${live.persona.codename}`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Feed & Bid Ladder */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 0.9fr', gap: 14 }}>
        <div className="ipl-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', letterSpacing: 0.8 }}>
            LIVE AUCTION ROOM FEED
          </span>
          <div style={{ maxHeight: 210, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 7, paddingRight: 4 }}>
            {feed.slice(0, 28).map((ev) => (
              <div
                key={ev.id}
                style={{
                  padding: '7px 10px',
                  borderRadius: 10,
                  fontSize: 12.5,
                  lineHeight: 1.4,
                  background:
                    ev.type === 'SOLD'
                      ? 'rgba(245, 184, 46, 0.12)'
                      : ev.type === 'WAR'
                        ? 'rgba(239, 68, 68, 0.1)'
                        : 'rgba(255,255,255,0.035)',
                  borderLeft: `3px solid ${
                    ev.type === 'SOLD'
                      ? '#f5b82e'
                      : ev.type === 'WAR'
                        ? '#ef4444'
                        : ev.teamId
                          ? FRANCHISE_MAP[ev.teamId].primaryColor
                          : '#475569'
                  }`,
                }}
              >
                {ev.message}
              </div>
            ))}
          </div>
        </div>

        <div className="ipl-panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, color: '#94a3b8', letterSpacing: 0.8 }}>
            LOT BID LADDER
          </div>
          <div style={{ maxHeight: 210, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {bidHistory.length === 0 ? (
              <div style={{ fontSize: 12, color: '#64748b', padding: 12, textAlign: 'center' }}>
                <ShieldAlert size={18} style={{ marginBottom: 4, opacity: 0.6 }} />
                <div>No bids placed yet for this lot.</div>
              </div>
            ) : (
              bidHistory.map((b, i) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px',
                    borderRadius: 9,
                    background: i === 0 ? 'rgba(245,184,46,0.12)' : 'rgba(255,255,255,0.03)',
                    border: i === 0 ? '1px solid rgba(245,184,46,0.35)' : '1px solid transparent',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <TeamBadge teamId={b.teamId} size={24} />
                    <span style={{ fontWeight: 700, fontSize: 12.5 }}>{b.teamId}</span>
                  </div>
                  <span className="font-mono" style={{ fontWeight: 700, fontSize: 13, color: '#ffd970' }}>
                    {formatCr(b.amountCr)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
