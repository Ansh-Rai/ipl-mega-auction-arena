import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AUCTION_PLAYERS } from '../src/data/players';
import { analyzeTeamSquad, simulateSeasonPlayoffs } from '../src/engine/auctionEngine';
import { AiKeyStatus, SeasonVerdict, TeamId, TeamLiveState } from '../src/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BLOCKED_KEYS_FILE = path.join(ROOT_DIR, '.blocked-keys.json');
const DEFAULT_MODEL = 'nvidia/nemotron-3.5-bolt-e4b';

const PLAYER_RATING_MAP: Record<string, number> = AUCTION_PLAYERS.reduce(
  (acc, p) => {
    acc[p.id] = p.rating;
    return acc;
  },
  {} as Record<string, number>
);

interface BlockedKeyEntry {
  reason: string;
  blockedAt: number;
}

let activeServerKey = '';
let callsUsed = 0;
let blockedMap: Record<string, BlockedKeyEntry> = {};

function loadEnvLocalIfPresent() {
  for (const fname of ['.env.local', '.env']) {
    const fpath = path.join(ROOT_DIR, fname);
    if (!fs.existsSync(fpath)) continue;
    const lines = fs.readFileSync(fpath, 'utf8').split(/\r?\n/);
    for (const line of lines) {
      const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
      }
    }
  }
  activeServerKey = (process.env.NVIDIA_API_KEY || '').trim();
}

function loadBlockedKeys() {
  try {
    if (fs.existsSync(BLOCKED_KEYS_FILE)) {
      blockedMap = JSON.parse(fs.readFileSync(BLOCKED_KEYS_FILE, 'utf8'));
    }
  } catch {
    blockedMap = {};
  }
}

function persistBlockedKeys() {
  try {
    fs.writeFileSync(BLOCKED_KEYS_FILE, JSON.stringify(blockedMap, null, 2));
  } catch {
    // ignore disk errors
  }
}

loadEnvLocalIfPresent();
loadBlockedKeys();

function hashKey(key: string): string {
  return crypto.createHash('sha256').update(key.trim()).digest('hex').slice(0, 16);
}

export function isKeyBlocked(key: string): BlockedKeyEntry | null {
  if (!key.trim()) return null;
  return blockedMap[hashKey(key)] || null;
}

export function blockKey(key: string, reason: string) {
  if (!key.trim()) return;
  blockedMap[hashKey(key)] = {
    reason,
    blockedAt: Date.now(),
  };
  persistBlockedKeys();
}

export function setActiveApiKey(nextKey: string): AiKeyStatus {
  const trimmed = nextKey.trim();
  if (trimmed) {
    activeServerKey = trimmed;
  }
  return getAiKeyStatus();
}

export function getAiKeyStatus(): AiKeyStatus {
  const blocked = activeServerKey ? isKeyBlocked(activeServerKey) : null;
  return {
    hasKey: Boolean(activeServerKey),
    keyBlocked: Boolean(blocked),
    blockReason: blocked ? blocked.reason : null,
    callsUsed,
    model: DEFAULT_MODEL,
  };
}

/**
 * Checks HTTP status & body for free-tier budget / credit exhaustion or auth revocation.
 */
export function detectExhaustionOrAuthError(status: number, bodyText: string): string | null {
  if (status === 402) {
    return 'Free API credits exhausted (HTTP 402). Key blocked automatically.';
  }
  if (status === 401 || status === 403) {
    return `API key unauthorized or quota depleted (HTTP ${status}). Key blocked automatically.`;
  }
  if (
    status === 429 &&
    /credit|quota|balance|exhaust|limit|billing|payment|insufficient|exceeded/i.test(bodyText)
  ) {
    return 'Free budget/quota limit reached (HTTP 429). Key blocked automatically.';
  }
  if (/insufficient.*credit|quota.*exceeded|out of credits|payment required|account.*suspended/i.test(bodyText)) {
    return 'Free API credit balance ended. Key blocked automatically.';
  }
  return null;
}

export async function decideSeasonWinnerWithAi(
  teams: Record<TeamId, TeamLiveState>,
  overrideKey?: string
): Promise<SeasonVerdict> {
  // Always compute baseline tournament analytics & playoff bracket first
  const baseline = simulateSeasonPlayoffs(teams, PLAYER_RATING_MAP);

  const keyToUse = (overrideKey || activeServerKey || '').trim();
  if (!keyToUse) {
    return {
      ...baseline,
      decidedBy: 'TOURNAMENT_ENGINE',
      keyBlocked: false,
      blockReason: null,
    };
  }

  const existingBlock = isKeyBlocked(keyToUse);
  if (existingBlock) {
    return {
      ...baseline,
      decidedBy: 'TOURNAMENT_ENGINE',
      keyBlocked: true,
      blockReason: existingBlock.reason,
    };
  }

  // Require at least a few players bought across teams before calling external AI
  const totalPlayersBought = (Object.values(teams) as TeamLiveState[]).reduce(
    (sum, t) => sum + t.squad.length,
    0
  );
  if (totalPlayersBought < 6) {
    return baseline;
  }

  const squadSummaries = baseline.rankings
    .map((r) => {
      const t = teams[r.teamId];
      const analysis = analyzeTeamSquad(t);
      const xiNames = analysis.bestXi.map((p) => `${p.name}(${p.role})`).join(', ');
      return `- ${r.teamId}: Power=${r.powerScore}, Bat=${r.battingScore}, Bowl=${r.bowlingScore}, Bal=${r.grade}, Squad=${t.squad.length}, PurseLeft=₹${t.remainingPurseCr.toFixed(1)}Cr | BestXI: ${xiNames || 'Empty'}`;
    })
    .join('\n');

  const playoffSummary = baseline.playoffs
    .map((m) => `${m.stage}: ${m.teamA} vs ${m.teamB}`)
    .join(' | ');

  try {
    callsUsed += 1;
    const res = await fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${keyToUse}`,
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        temperature: 0.45,
        max_tokens: 550,
        messages: [
          {
            role: 'system',
            content:
              'You are an expert IPL Cricket Championship Panel AI Judge. Evaluate the 10 auction squads objectively on batting depth, powerplay/death bowling, spin options, and squad balance. Output strictly valid JSON only.',
          },
          {
            role: 'user',
            content: `FINAL AUCTION SQUADS:\n${squadSummaries}\n\nPLAYOFF CONTEXT: ${playoffSummary}\n\nChoose the IPL Season Champion & Runner-Up from teams that actually drafted strong Playing XIs, plus a short verdict per top team.\nReturn ONLY JSON:\n{"champion":"TEAM_CODE","runnerUp":"TEAM_CODE","championHeadline":"short headline","championReason":"2 crisp sentences explaining why their batting+bowling+balance wins the trophy","teamVerdicts":{"CSK":"1 short sentence",...}}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      const blockMsg = detectExhaustionOrAuthError(res.status, errBody);
      if (blockMsg) {
        blockKey(keyToUse, blockMsg);
        return {
          ...baseline,
          decidedBy: 'TOURNAMENT_ENGINE',
          keyBlocked: true,
          blockReason: blockMsg,
        };
      }
      return baseline;
    }

    const data = await res.json();
    const rawContent = String(data?.choices?.[0]?.message?.content || '');
    const match = rawContent.match(/\{[\s\S]*\}/);
    if (!match) return baseline;

    const parsed = JSON.parse(match[0]) as {
      champion?: string;
      runnerUp?: string;
      championHeadline?: string;
      championReason?: string;
      teamVerdicts?: Record<string, string>;
    };

    const validTeams = new Set(Object.keys(teams));
    const champion = (parsed.champion && validTeams.has(parsed.champion)
      ? parsed.champion
      : baseline.champion) as TeamId;
    const runnerUp = (parsed.runnerUp && validTeams.has(parsed.runnerUp) && parsed.runnerUp !== champion
      ? parsed.runnerUp
      : baseline.runnerUp === champion
        ? baseline.rankings.find((r) => r.teamId !== champion)?.teamId || baseline.runnerUp
        : baseline.runnerUp) as TeamId;

    // Align Grand Final winner with AI Judge's verdict
    const updatedPlayoffs = baseline.playoffs.map((m) =>
      m.stage === 'Grand Final'
        ? { ...m, teamA: champion, teamB: runnerUp, winner: champion }
        : m
    );

    const updatedRankings = baseline.rankings.map((r) => ({
      ...r,
      verdict: parsed.teamVerdicts?.[r.teamId] || r.verdict,
    }));

    return {
      ...baseline,
      champion,
      runnerUp,
      championHeadline: parsed.championHeadline || `${champion} Crowned AI Season Champions!`,
      championReason: parsed.championReason || baseline.championReason,
      playoffs: updatedPlayoffs,
      rankings: updatedRankings,
      decidedBy: 'AI_JUDGE',
      keyBlocked: false,
      blockReason: null,
    };
  } catch {
    return baseline;
  }
}
