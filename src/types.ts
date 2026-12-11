export type TeamId =
  | 'CSK'
  | 'MI'
  | 'RCB'
  | 'KKR'
  | 'SRH'
  | 'DC'
  | 'GT'
  | 'LSG'
  | 'PBKS'
  | 'RR';

export type PlayerRole = 'BAT' | 'WK' | 'ALL' | 'PACE' | 'SPIN';

export type AuctionSetCode =
  | 'ICON'
  | 'M1'
  | 'M2'
  | 'BA1'
  | 'BA2'
  | 'AL1'
  | 'AL2'
  | 'WK1'
  | 'WK2'
  | 'FA1'
  | 'FA2'
  | 'SP1'
  | 'SP2'
  | 'UNCAPPED';

export interface TeamPersona {
  codename: string;
  archetype: string;
  historicalAuctionDna: string;
  aggression: number;
  marqueeHunger: number;
  purseDiscipline: number;
  rolePriorities: Record<PlayerRole, number>;
  needsSummary: string;
  voiceLines: {
    openingBid: string[];
    warEscalation: string[];
    winReaction: string[];
    dropOut: string[];
  };
}

export interface FranchiseConfig {
  id: TeamId;
  name: string;
  shortName: TeamId;
  city: string;
  homeGround: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  textOnPrimary: string;
  titles: number[];
  persona: TeamPersona;
}

export interface AuctionPlayer {
  id: string;
  name: string;
  setCode: AuctionSetCode;
  setName: string;
  role: PlayerRole;
  country: string;
  isOverseas: boolean;
  isUncapped: boolean;
  basePriceCr: number;
  rating: number;
  tags: string[];
  wikiTitle?: string;
}

export interface SquadPlayer {
  id: string;
  name: string;
  role: PlayerRole;
  country: string;
  isOverseas: boolean;
  isUncapped: boolean;
  priceCr: number;
  wikiTitle?: string;
  tags: string[];
}

export interface TeamLiveState {
  id: TeamId;
  remainingPurseCr: number;
  squad: SquadPlayer[];
  persona: TeamPersona;
  controllerType: 'AI' | 'HUMAN';
  ownerName?: string | null;
  connected?: boolean;
}

export type AuctionLotStatus =
  | 'PRE_AUCTION'
  | 'LOBBY_WAITING'
  | 'INTRO'
  | 'BIDDING'
  | 'GOING_ONCE'
  | 'GOING_TWICE'
  | 'SOLD'
  | 'UNSOLD'
  | 'AUCTION_COMPLETE';

export interface BidEntry {
  id: string;
  teamId: TeamId;
  amountCr: number;
  timestamp: number;
  note?: string;
}

export interface FeedEvent {
  id: string;
  type: 'BID' | 'WAR' | 'SOLD' | 'UNSOLD' | 'INFO';
  teamId?: TeamId;
  playerName?: string;
  amountCr?: number;
  message: string;
  timestamp: number;
}

export interface SoldRecord {
  playerId: string;
  playerName: string;
  setCode: AuctionSetCode;
  role: PlayerRole;
  isOverseas: boolean;
  basePriceCr: number;
  soldPriceCr: number;
  teamId: TeamId;
  bidsCount: number;
}

export type SimSpeed = 1 | 2 | 4;

// ================= MULTIPLAYER ROOM PROTOCOL =================
export interface RoomSlotInfo {
  teamId: TeamId;
  controllerType: 'OPEN' | 'HUMAN' | 'AI';
  playerName: string | null;
  playerId: string | null;
  connected: boolean;
}

export interface MultiplayerRoomSnapshot {
  roomCode: string;
  hostPlayerId: string;
  budgetCr: number;
  speed: SimSpeed;
  phase: 'LOBBY' | 'AUCTION' | 'COMPLETE';
  lobbyAutofillAt: number; // epoch ms (2 minutes from room creation)
  serverNow: number;
  slots: Record<TeamId, RoomSlotInfo>;
  // Active auction fields
  lotIndex: number;
  totalLots: number;
  currentPlayer: AuctionPlayer | null;
  upcomingPlayers: AuctionPlayer[];
  lotStatus: AuctionLotStatus;
  currentBidCr: number | null;
  highestBidder: TeamId | null;
  bidHistory: BidEntry[];
  passedTeams: TeamId[];
  countdownMs: number;
  maxCountdownMs: number;
  teams: Record<TeamId, TeamLiveState>;
  soldRecords: Record<string, SoldRecord>;
  unsoldIds: string[];
  feed: FeedEvent[];
}

export interface TeamPowerRanking {
  rank: number;
  teamId: TeamId;
  powerScore: number;
  battingScore: number;
  bowlingScore: number;
  balanceScore: number;
  grade: string;
  verdict: string;
}

export interface PlayoffMatchResult {
  stage: 'Qualifier 1' | 'Eliminator' | 'Qualifier 2' | 'Grand Final';
  teamA: TeamId;
  teamB: TeamId;
  winner: TeamId;
  margin: string;
}

export interface SeasonVerdict {
  champion: TeamId;
  runnerUp: TeamId;
  championHeadline: string;
  championReason: string;
  bestBattingTeam: TeamId;
  bestBowlingTeam: TeamId;
  bestValueBuy: { playerName: string; teamId: TeamId; priceCr: number } | null;
  playoffs: PlayoffMatchResult[];
  rankings: TeamPowerRanking[];
  decidedBy: 'AI_JUDGE' | 'TOURNAMENT_ENGINE';
  keyBlocked: boolean;
  blockReason?: string | null;
}

export interface AiKeyStatus {
  hasKey: boolean;
  keyBlocked: boolean;
  blockReason: string | null;
  callsUsed: number;
  model: string;
}
