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
  PlayoffMatchResult,
  SeasonVerdict,
  SquadPlayer,
  TeamId,
  TeamLiveState,
  TeamPowerRanking,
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

/**
 * Evaluates all 10 squads' batting, bowling, depth & balance and simulates
 * IPL Playoffs (Q1, Eliminator, Q2, Grand Final) as the built-in winner engine
 * or deterministic fallback when external AI credits are unavailable/blocked.
 */
export function simulateSeasonPlayoffs(
  teams: Record<TeamId, TeamLiveState>,
  playerRatingMap: Record<string, number>
): SeasonVerdict {
  const scored: TeamPowerRanking[] = (Object.keys(teams) as TeamId[]).map((tid) => {
    const team = teams[tid];
    const analysis = analyzeTeamSquad(team);
    const xi = analysis.bestXi;

    const getRating = (p: SquadPlayer) => playerRatingMap[p.id] ?? 82;

    const batters = xi.filter((p) => p.role === 'BAT' || p.role === 'WK' || p.role === 'ALL');
    const bowlers = xi.filter((p) => p.role === 'PACE' || p.role === 'SPIN' || p.role === 'ALL');

    const batSum = batters.reduce((s, p) => s + getRating(p) * (p.role === 'ALL' ? 0.78 : 1), 0);
    const bowlSum = bowlers.reduce((s, p) => s + getRating(p) * (p.role === 'ALL' ? 0.75 : 1), 0);

    const battingScore = Math.min(99, Math.round(45 + batSum / Math.max(4, batters.length) * 0.52 + Math.min(8, batters.length)));
    const bowlingScore = Math.min(99, Math.round(45 + bowlSum / Math.max(4, bowlers.length) * 0.52 + Math.min(8, bowlers.length)));
    const xiStarAvg =
      xi.length > 0 ? xi.reduce((s, p) => s + getRating(p), 0) / xi.length : 72;
    const squadDepthBonus = Math.min(8, team.squad.length * 0.4);

    const powerScore = Math.min(
      99,
      Math.round(
        battingScore * 0.34 +
          bowlingScore * 0.34 +
          analysis.balanceScore * 0.22 +
          xiStarAvg * 0.1 +
          squadDepthBonus * 0.4
      )
    );

    const topNames = xi.slice(0, 3).map((p) => p.name).join(', ');
    const verdict =
      xi.length === 0
        ? 'Incomplete roster — no players acquired yet.'
        : `Led by ${topNames}; Batting ${battingScore}, Bowling ${bowlingScore}, Balance ${analysis.grade}.`;

    return {
      rank: 0,
      teamId: tid,
      powerScore,
      battingScore,
      bowlingScore,
      balanceScore: analysis.balanceScore,
      grade: analysis.grade,
      verdict,
    };
  });

  scored.sort((a, b) => b.powerScore - a.powerScore || b.bowlingScore - a.bowlingScore);
  scored.forEach((s, idx) => {
    s.rank = idx + 1;
  });

  const bestBattingTeam = [...scored].sort((a, b) => b.battingScore - a.battingScore)[0].teamId;
  const bestBowlingTeam = [...scored].sort((a, b) => b.bowlingScore - a.bowlingScore)[0].teamId;

  // Best value buy = highest (rating / priceCr) among players bought >= ₹1 Cr
  let bestValueBuy: SeasonVerdict['bestValueBuy'] = null;
  let bestRatio = -1;
  (Object.keys(teams) as TeamId[]).forEach((tid) => {
    for (const p of teams[tid].squad) {
      const rating = playerRatingMap[p.id] ?? 80;
      const ratio = rating / Math.max(0.5, p.priceCr);
      if (rating >= 85 && ratio > bestRatio) {
        bestRatio = ratio;
        bestValueBuy = { playerName: p.name, teamId: tid, priceCr: p.priceCr };
      }
    }
  });

  const playMatch = (
    stage: PlayoffMatchResult['stage'],
    a: TeamPowerRanking,
    b: TeamPowerRanking
  ): PlayoffMatchResult => {
    const diff = a.powerScore - b.powerScore;
    const probA = Math.min(0.84, Math.max(0.16, 0.5 + diff * 0.03));
    const aWins = Math.random() < probA;
    const winner = aWins ? a.teamId : b.teamId;
    const margins = ['by 6 wickets', 'by 14 runs', 'in a last-over thriller', 'by 4 wickets', 'by 21 runs'];
    const margin = margins[Math.floor(Math.random() * margins.length)];
    return { stage, teamA: a.teamId, teamB: b.teamId, winner, margin };
  };

  const t1 = scored[0];
  const t2 = scored[1];
  const t3 = scored[2];
  const t4 = scored[3];

  const q1 = playMatch('Qualifier 1', t1, t2);
  const q1Loser = q1.winner === t1.teamId ? t2 : t1;
  const elim = playMatch('Eliminator', t3, t4);
  const elimWinner = elim.winner === t3.teamId ? t3 : t4;
  const q2 = playMatch('Qualifier 2', q1Loser, elimWinner);
  const f1 = scored.find((s) => s.teamId === q1.winner)!;
  const f2 = scored.find((s) => s.teamId === q2.winner)!;
  const finalMatch = playMatch('Grand Final', f1, f2);

  const champion = finalMatch.winner;
  const runnerUp = champion === f1.teamId ? f2.teamId : f1.teamId;
  const champTeam = teams[champion];
  const champStars = champTeam.squad.slice(0, 3).map((p) => p.name).join(', ') || champion;

  return {
    champion,
    runnerUp,
    championHeadline: `${champion} Crowned IPL Auction Champions!`,
    championReason: `${champion} defeated ${runnerUp} ${finalMatch.margin} in the Grand Final behind a balanced core (${champStars}) and league-leading squad depth.`,
    bestBattingTeam,
    bestBowlingTeam,
    bestValueBuy,
    playoffs: [q1, elim, q2, finalMatch],
    rankings: scored,
    decidedBy: 'TOURNAMENT_ENGINE',
    keyBlocked: false,
    blockReason: null,
  };
}
