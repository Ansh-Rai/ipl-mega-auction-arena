import React, { useMemo, useState } from 'react';
import { Search, PlayCircle } from 'lucide-react';
import { AUCTION_PLAYERS, AUCTION_SETS_META } from '../data/players';
import { AuctionSetCode, PlayerRole, SoldRecord } from '../types';
import { formatCr, getCountryFlag, ROLE_LABELS } from '../utils/format';
import { PlayerPortrait } from './PlayerPortrait';
import { TeamBadge } from './TeamBadge';

interface PlayerPoolExplorerProps {
  soldRecords: Record<string, SoldRecord>;
  unsoldIds: Set<string>;
  currentPlayerId: string | null;
  canSummon: boolean;
  onSummonPlayer: (playerId: string) => void;
}

export const PlayerPoolExplorer: React.FC<PlayerPoolExplorerProps> = ({
  soldRecords,
  unsoldIds,
  currentPlayerId,
  canSummon,
  onSummonPlayer,
}) => {
  const [query, setQuery] = useState('');
  const [setFilter, setSetFilter] = useState<AuctionSetCode | 'ALL'>('ALL');
  const [roleFilter, setRoleFilter] = useState<PlayerRole | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'UPCOMING' | 'SOLD' | 'UNSOLD'>('ALL');

  const filtered = useMemo(() => {
    return AUCTION_PLAYERS.filter((p) => {
      if (setFilter !== 'ALL' && p.setCode !== setFilter) return false;
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      const isSold = Boolean(soldRecords[p.id]);
      const isUnsold = unsoldIds.has(p.id);
      if (statusFilter === 'SOLD' && !isSold) return false;
      if (statusFilter === 'UNSOLD' && !isUnsold) return false;
      if (statusFilter === 'UPCOMING' && (isSold || isUnsold || p.id === currentPlayerId)) return false;

      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q) ||
          p.setCode.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [query, setFilter, roleFilter, statusFilter, soldRecords, unsoldIds, currentPlayerId]);

  return (
    <div className="ipl-panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ position: 'relative', flex: '1 1 240px', maxWidth: 340 }}>
          <Search
            size={15}
            color="#94a3b8"
            style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)' }}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player, country, or skill..."
            style={{
              width: '100%',
              padding: '9px 12px 9px 34px',
              borderRadius: 10,
              background: 'rgba(4,9,26,0.85)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#fff',
              fontSize: 13,
            }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <select
            value={setFilter}
            onChange={(e) => setSetFilter(e.target.value as AuctionSetCode | 'ALL')}
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: 'rgba(4,9,26,0.85)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#fff',
              fontSize: 12.5,
            }}
          >
            <option value="ALL">All Sets ({AUCTION_PLAYERS.length})</option>
            {AUCTION_SETS_META.map((s) => (
              <option key={s.code} value={s.code}>
                {s.code} — {s.label}
              </option>
            ))}
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as PlayerRole | 'ALL')}
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: 'rgba(4,9,26,0.85)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#fff',
              fontSize: 12.5,
            }}
          >
            <option value="ALL">All Roles</option>
            <option value="BAT">Batters</option>
            <option value="WK">Wicketkeepers</option>
            <option value="ALL">All-Rounders</option>
            <option value="PACE">Fast Bowlers</option>
            <option value="SPIN">Spinners</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              background: 'rgba(4,9,26,0.85)',
              border: '1px solid rgba(255,255,255,0.14)',
              color: '#fff',
              fontSize: 12.5,
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="SOLD">Sold</option>
            <option value="UNSOLD">Unsold</option>
          </select>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: 12,
        }}
      >
        {filtered.map((p) => {
          const sold = soldRecords[p.id];
          const isUnsold = unsoldIds.has(p.id);
          const isLive = p.id === currentPlayerId;

          return (
            <div
              key={p.id}
              style={{
                padding: 12,
                borderRadius: 14,
                background: isLive
                  ? 'rgba(245,184,46,0.12)'
                  : sold
                    ? 'rgba(16,185,129,0.06)'
                    : 'rgba(255,255,255,0.035)',
                border: isLive
                  ? '1px solid rgba(245,184,46,0.55)'
                  : sold
                    ? '1px solid rgba(16,185,129,0.28)'
                    : '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <PlayerPortrait
                  name={p.name}
                  wikiTitle={p.wikiTitle}
                  role={p.role}
                  teamId={sold?.teamId ?? null}
                  size={60}
                  rounded={12}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: 14.5 }}>{p.name}</span>
                    <span style={{ fontSize: 12 }}>{getCountryFlag(p.country)}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 2 }}>
                    <strong style={{ color: '#ffd970' }}>{p.setCode}</strong> • {ROLE_LABELS[p.role]} • Base{' '}
                    <span className="font-mono">{formatCr(p.basePriceCr)}</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                    {p.tags.slice(0, 2).join(' • ')}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 8,
                  borderTop: '1px solid rgba(255,255,255,0.07)',
                  fontSize: 12,
                }}
              >
                {sold ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <TeamBadge teamId={sold.teamId} size={26} />
                    <span style={{ color: '#6ee7b7', fontWeight: 700 }}>
                      SOLD • {formatCr(sold.soldPriceCr)}
                    </span>
                  </div>
                ) : isUnsold ? (
                  <span style={{ color: '#fca5a5', fontWeight: 700 }}>UNSOLD</span>
                ) : isLive ? (
                  <span style={{ color: '#ffd970', fontWeight: 700 }}>LIVE ON STAGE NOW</span>
                ) : (
                  <>
                    <span style={{ color: '#94a3b8' }}>Eligible in Pool</span>
                    {canSummon && (
                      <button
                        onClick={() => onSummonPlayer(p.id)}
                        className="btn-ipl-ghost"
                        style={{
                          padding: '4px 10px',
                          fontSize: 11.5,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <PlayCircle size={13} color="#ffd970" />
                        Bring Next
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
