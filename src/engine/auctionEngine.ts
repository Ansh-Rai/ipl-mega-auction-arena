import {
  FRANCHISES,
  IPL_DEFAULT_PURSE_CR,
  IPL_MAX_OVERSEAS,
  IPL_MAX_SQUAD,
  IPL_MIN_SQUAD,
} from '../data/franchises';
import {
  AuctionPlayer,
  PlayerRole,
  SquadPlayer,
  TeamId,
  TeamLiveState,
} from '../types';
import { roundCr } from '../utils/format';

export function createInitialTeamsState(
  budgetCr: number = IPL_DEFAULT_PURSE_CR,
  slotControllers?: Partial<Record<TeamId, { controllerType: 'AI' | 'HUMAN'; ownerName?: string | null }>>
): Record<TeamId, TeamLiveState> {
  const result = {} as Record<TeamId, TeamLiveState>;
  for (const f of FRANCHISES) {
    const ctrl = slotControllers?.[f.id];
    result[f.id] = {
      id: f.id,
      remainingPurseCr: budgetCr,
      squad: [],
      persona: {
        ...f.persona,
        rolePriorities: { ...f.persona.rolePriorities },
      },
      controllerType: ctrl?.controllerType ?? 'AI',
      ownerName: ctrl?.ownerName ?? null,
      connected: ctrl?.controllerType === 'HUMAN',
    };
  }
  return result;
}

export function getRoleCounts(squad: SquadPlayer[]): Record<PlayerRole, number> {
  return squad.reduce(
    (acc, p) => {
      acc[p.role] += 1;
      return acc;
    },
    { BAT: 0, WK: 0, ALL: 0, PACE: 0, SPIN: 0 } as Record<PlayerRole, number>
  );
}

export function getOverseasCount(squad: SquadPlayer[]): number {
  return squad.filter((p) => p.isOverseas).length;
}

/**
 * Hard IPL Auction guardrail: team must keep ₹0.30 Cr for every remaining slot
 * needed to reach the 18-player minimum squad.
 */
export function getMaxAffordableBid(team: TeamLiveState, player: AuctionPlayer): number {
  const squadLen = team.squad.length;
  if (squadLen >= IPL_MAX_SQUAD) return 0;
  if (player.isOverseas && getOverseasCount(team.squad) >= IPL_MAX_OVERSEAS) return 0;

  const slotsNeededAfterThis = Math.max(0, IPL_MIN_SQUAD - (squadLen + 1));
  const mandatoryReserve = roundCr(slotsNeededAfterThis * 0.3);
  const spendable = roundCr(team.remainingPurseCr - mandatoryReserve);
  return Math.max(0, spendable);
}

function baseMarketValueCr(player: AuctionPlayer): number {
  const r = player.rating;
  if (r >= 97) return 22.0;
  if (r >= 95) return 18.5;
  if (r >= 93) return 14.5;
  if (r >= 91) return 11.5;
  if (r >= 89) return 9.0;
  if (r >= 86) return 6.5;
  if (r >= 83) return 4.2;
  if (r >= 80) return 2.5;
  if (r >= 78) return 1.6;
  return 0.75;
}

/**
 * Computes each AI franchise's realistic willingness-to-pay for the current lot,
 * factoring in persona, live squad role gaps, overseas cap, remaining minimum slots,
 * and equal-purse pacing so teams build complete 18-25 player squads intelligently.
 */
export function computeLotValuations(
  teams: Record<TeamId, TeamLiveState>,
  player: AuctionPlayer,
  lotSeed: number
): Record<TeamId, number> {
  const valuations = {} as Record<TeamId, number>;
  const baseVal = baseMarketValueCr(player);
  const isTopTier = player.setCode === 'ICON' || player.setCode === 'M1' || player.setCode === 'M2';

  (Object.keys(teams) as TeamId[]).forEach((teamId, idx) => {
    const team = teams[teamId];
    if (team.controllerType === 'HUMAN') {
      valuations[teamId] = 0;
      return;
    }

    const maxAffordable = getMaxAffordableBid(team, player);
    if (maxAffordable < player.basePriceCr) {
      valuations[teamId] = 0;
      return;
    }

    const counts = getRoleCounts(team.squad);
    const currentRoleCount = counts[player.role];
    const targetByRole: Record<PlayerRole, number> = {
      BAT: 5,
      WK: 2,
      ALL: 5,
      PACE: 5,
      SPIN: 3,
    };

    const roleNeedDelta =
      currentRoleCount >= targetByRole[player.role] + 1
        ? -0.45
        : currentRoleCount >= targetByRole[player.role]
          ? -0.22
          : currentRoleCount === 0
            ? 0.2
            : 0.05;

    const p = team.persona;
    const rolePriorityDelta = ((p.rolePriorities[player.role] ?? 1) - 1) * 0.42;
    const aggressionDelta = (p.aggression - 1) * 0.34;
    const marqueeDelta = isTopTier ? (p.marqueeHunger - 1) * 0.28 : -0.05;

    // Purse pacing relative to remaining mandatory slots
    const slotsLeft = Math.max(1, IPL_MIN_SQUAD - team.squad.length);
    const avgPerSlot = team.remainingPurseCr / slotsLeft;
    const purseDelta = Math.max(-0.3, Math.min(0.22, (avgPerSlot - 6.0) / 14));

    const hash = Math.sin(lotSeed * 19.3 + idx * 7.13 + player.name.length * 3.7) * 10000;
    const frac = hash - Math.floor(hash);
    const jitterDelta = (frac - 0.45) * 0.32;

    if (player.rating <= 77 && player.basePriceCr >= 2.0 && frac < 0.72) {
      valuations[teamId] = 0;
      return;
    }

    const rawMultiplier =
      1.0 +
      roleNeedDelta +
      rolePriorityDelta +
      aggressionDelta +
      marqueeDelta +
      purseDelta +
      jitterDelta;

    const clampedMultiplier = Math.max(0.42, Math.min(isTopTier ? 1.26 : 1.2, rawMultiplier));
    let rawMax = baseVal * clampedMultiplier;

    // Preserve realistic funds for remaining mandatory slots
    const smartSlotReserve = Math.max(0, (slotsLeft - 1) * (avgPerSlot > 5 ? 2.2 : 0.85));
    const smartPurseCap = Math.max(player.basePriceCr, team.remainingPurseCr - smartSlotReserve);
    const singlePlayerCeiling = isTopTier ? 28.0 : 18.0;

    rawMax = Math.min(rawMax, smartPurseCap, singlePlayerCeiling, maxAffordable);

    if (!isTopTier && rawMax > baseVal * (1.26 - p.purseDiscipline * 0.16)) {
      rawMax = baseVal * (1.26 - p.purseDiscipline * 0.16);
    }

    const capped = Math.min(maxAffordable, Math.max(0, rawMax));
    valuations[teamId] = capped < player.basePriceCr ? 0 : roundCr(Math.floor(capped * 20) / 20);
  });

  return valuations;
}

export function pickNextAiBidder(
  teams: Record<TeamId, TeamLiveState>,
  valuations: Record<TeamId, number>,
  player: AuctionPlayer,
  highestBidder: TeamId | null,
  nextBidCr: number,
  passedTeams: Set<TeamId>
): TeamId | null {
  const candidates: { teamId: TeamId; headroom: number }[] = [];

  for (const teamId of Object.keys(teams) as TeamId[]) {
    const team = teams[teamId];
    if (team.controllerType === 'HUMAN') continue;
    if (teamId === highestBidder) continue;
    if (passedTeams.has(teamId)) continue;

    const maxAffordable = getMaxAffordableBid(team, player);
    if (nextBidCr > maxAffordable) continue;

    const val = valuations[teamId] ?? 0;
    if (val >= nextBidCr) {
      candidates.push({
        teamId,
        headroom: val - nextBidCr + (team.persona.aggression - 1) * 2.4,
      });
    }
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => b.headroom - a.headroom);
  const topPool = candidates.slice(0, Math.min(3, candidates.length));
  return topPool[Math.floor(Math.random() * topPool.length)].teamId;
}

export function pickVoiceLine(
  team: TeamLiveState,
  category: keyof TeamLiveState['persona']['voiceLines']
): string {
  const lines = team.persona.voiceLines[category];
  if (!lines || lines.length === 0) return '';
  return lines[Math.floor(Math.random() * lines.length)];
}

export function analyzeTeamSquad(team: TeamLiveState) {
  const counts = getRoleCounts(team.squad);
  const overseasCount = getOverseasCount(team.squad);
  const totalSpent = roundCr(team.squad.reduce((s, p) => s + p.priceCr, 0));

  const sorted = [...team.squad].sort((a, b) => b.priceCr - a.priceCr);
  const xi: SquadPlayer[] = [];
  let osInXi = 0;

  const wk = sorted.find((p) => p.role === 'WK');
  if (wk) {
    xi.push(wk);
    if (wk.isOverseas) osInXi++;
  }

  for (const p of sorted) {
    if (xi.length >= 11) break;
    if (xi.some((x) => x.id === p.id)) continue;
    if (p.isOverseas && osInXi >= 4) continue;
    xi.push(p);
    if (p.isOverseas) osInXi++;
  }

  const impactSub = sorted.find((p) => !xi.some((x) => x.id === p.id)) || null;

  let score = 48;
  if (counts.WK >= 2) score += 10;
  else if (counts.WK === 1) score += 6;
  if (counts.BAT >= 4) score += 12;
  else if (counts.BAT >= 2) score += 6;
  if (counts.ALL >= 3) score += 10;
  else if (counts.ALL >= 1) score += 5;
  if (counts.PACE >= 4) score += 12;
  else if (counts.PACE >= 2) score += 6;
  if (counts.SPIN >= 2) score += 8;
  else if (counts.SPIN >= 1) score += 4;
  if (team.squad.length >= IPL_MIN_SQUAD) score += 5;

  const grade =
    score >= 92 ? 'S+' : score >= 84 ? 'A+' : score >= 76 ? 'A' : score >= 66 ? 'B+' : 'B';

  return {
    counts,
    overseasCount,
    totalSpent,
    bestXi: xi,
    impactSub,
    balanceScore: Math.min(100, score),
    grade,
  };
}
