import React, { useState } from 'react';
import { X, Shield, Users, Trophy, Sliders } from 'lucide-react';
import {
  FRANCHISE_MAP,
  IPL_MAX_OVERSEAS,
  IPL_MAX_SQUAD,
  IPL_MIN_SQUAD,
} from '../data/franchises';
import { analyzeTeamSquad } from '../engine/auctionEngine';
import { PlayerRole, TeamId, TeamLiveState, TeamPersona } from '../types';
import { formatCr, ROLE_LABELS } from '../utils/format';
import { PlayerPortrait } from './PlayerPortrait';
import { TeamBadge } from './TeamBadge';

interface TeamInspectorModalProps {
  team: TeamLiveState;
  startingPurseCr: number;
  allowPersonaEdit: boolean;
  onClose: () => void;
  onUpdatePersona?: (teamId: TeamId, patch: Partial<TeamPersona>) => void;
}

export const TeamInspectorModal: React.FC<TeamInspectorModalProps> = ({
  team,
  startingPurseCr,
  allowPersonaEdit,
  onClose,
  onUpdatePersona,
}) => {
  const cfg = FRANCHISE_MAP[team.id];
  const analysis = analyzeTeamSquad(team);
  const [tab, setTab] = useState<'SQUAD' | 'BEST_XI' | 'PERSONA'>('SQUAD');

  const auctionSpent = Math.max(0, Math.round((startingPurseCr - team.remainingPurseCr) * 100) / 100);

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(2, 6, 18, 0.78)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ipl-panel-gold"
        style={{
          width: '100%',
          maxWidth: 920,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderColor: `${cfg.primaryColor}88`,
        }}
      >
        <div
          style={{
            padding: '18px 22px',
            background: `linear-gradient(120deg, ${cfg.primaryColor}33 0%, rgba(9, 17, 42, 0.96) 65%)`,
            borderBottom: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <TeamBadge teamId={team.id} size={56} showStars />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h2 className="font-display" style={{ margin: 0, fontSize: 32, lineHeight: 1 }}>
                  {cfg.name}
                </h2>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: 999,
                    background:
                      team.controllerType === 'HUMAN'
                        ? 'rgba(34,211,238,0.18)'
                        : 'rgba(245,184,46,0.16)',
                    border:
                      team.controllerType === 'HUMAN'
                        ? '1px solid rgba(34,211,238,0.45)'
                        : '1px solid rgba(245,184,46,0.4)',
                    color: team.controllerType === 'HUMAN' ? '#67e8f9' : '#ffd970',
                  }}
                >
                  {team.controllerType === 'HUMAN'
                    ? `Player: ${team.ownerName || 'You'}`
                    : `AI • ${team.persona.codename}`}
                </span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 3 }}>
                {cfg.homeGround} • {cfg.titles.length > 0 ? `${cfg.titles.length}x IPL Champions` : 'Hunting Maiden Title'}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="btn-ipl-ghost"
            style={{ width: 36, height: 36, display: 'grid', placeItems: 'center' }}
            aria-label="Close war room"
          >
            <X size={18} />
          </button>
        </div>

        {/* KPI Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
            gap: 10,
            padding: '14px 22px',
            background: 'rgba(4, 9, 24, 0.65)',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>REMAINING PURSE</div>
            <div className="font-mono" style={{ fontSize: 19, fontWeight: 700, color: '#ffd970' }}>
              {formatCr(team.remainingPurseCr)}
            </div>
            <div style={{ fontSize: 10, color: '#64748b' }}>of {formatCr(startingPurseCr)} equal cap</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>SPENT SO FAR</div>
            <div className="font-mono" style={{ fontSize: 19, fontWeight: 700, color: '#38bdf8' }}>
              {formatCr(auctionSpent)}
            </div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Open auction only</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>SQUAD SLOTS</div>
            <div className="font-mono" style={{ fontSize: 19, fontWeight: 700 }}>
              {team.squad.length} <span style={{ fontSize: 12, color: '#64748b' }}>/ {IPL_MAX_SQUAD}</span>
            </div>
            <div style={{ fontSize: 10, color: team.squad.length >= IPL_MIN_SQUAD ? '#10b981' : '#f59e0b' }}>
              Min {IPL_MIN_SQUAD} required
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>OVERSEAS</div>
            <div className="font-mono" style={{ fontSize: 19, fontWeight: 700 }}>
              {analysis.overseasCount} <span style={{ fontSize: 12, color: '#64748b' }}>/ {IPL_MAX_OVERSEAS}</span>
            </div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Max 4 in XI</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>SQUAD GRADE</div>
            <div className="font-mono" style={{ fontSize: 19, fontWeight: 700, color: '#ffd970' }}>
              {analysis.grade}
            </div>
            <div style={{ fontSize: 10, color: '#64748b' }}>Balance {analysis.balanceScore}/100</div>
          </div>
        </div>

        {/* Sub-tabs */}
        <div
          style={{
            padding: '12px 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { id: 'SQUAD', label: `Squad (${team.squad.length})`, icon: Users },
              { id: 'BEST_XI', label: 'Projected Best XII', icon: Trophy },
              { id: 'PERSONA', label: 'AI Strategy Persona', icon: Sliders },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as typeof tab)}
                  className={active ? 'btn-ipl-primary' : 'btn-ipl-ghost'}
                  style={{
                    padding: '7px 14px',
                    fontSize: 12,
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

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(['BAT', 'WK', 'ALL', 'PACE', 'SPIN'] as PlayerRole[]).map((role) => (
              <span
                key={role}
                style={{
                  fontSize: 11,
                  padding: '3px 9px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  color: '#cbd5e1',
                }}
              >
                {role}: <strong style={{ color: '#fff' }}>{analysis.counts[role]}</strong>
              </span>
            ))}
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '18px 22px', overflowY: 'auto', flex: 1 }}>
          {tab === 'SQUAD' && (
            team.squad.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8', fontSize: 13.5 }}>
                No players bought yet. All teams begin with an empty squad and an equal {formatCr(startingPurseCr)} purse!
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(255px, 1fr))',
                  gap: 12,
                }}
              >
                {team.squad.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: 10,
                      borderRadius: 14,
                      background: 'rgba(255, 255, 255, 0.04)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                    }}
                  >
                    <PlayerPortrait
                      name={p.name}
                      wikiTitle={p.wikiTitle}
                      role={p.role}
                      teamId={team.id}
                      size={54}
                      rounded={12}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span
                          style={{
                            fontWeight: 700,
                            fontSize: 13.5,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {p.name}
                        </span>
                        {p.isOverseas && <span title="Overseas">✈️</span>}
                      </div>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 2 }}>
                        {ROLE_LABELS[p.role]} • {p.country}
                      </div>
                      <div className="font-mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#ffd970', marginTop: 5 }}>
                        {formatCr(p.priceCr)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'BEST_XI' && (
            analysis.bestXi.length === 0 ? (
              <div style={{ padding: 32, textAlign: 'center', color: '#94a3b8', fontSize: 13.5 }}>
                Buy players during the auction to build your Playing XII.
              </div>
            ) : (
              <div>
                <div style={{ fontSize: 12.5, color: '#94a3b8', marginBottom: 14 }}>
                  Auto-selected optimal Playing XI (max 4 overseas) + 1 Impact Sub:
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: 10,
                  }}
                >
                  {analysis.bestXi.map((p, idx) => (
                    <div
                      key={p.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '9px 11px',
                        borderRadius: 12,
                        background: 'rgba(255,255,255,0.04)',
                        border: '1px solid rgba(255,255,255,0.1)',
                      }}
                    >
                      <div
                        className="font-mono"
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 8,
                          background: cfg.primaryColor,
                          color: cfg.textOnPrimary,
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 800,
                          fontSize: 11,
                          flexShrink: 0,
                        }}
                      >
                        {idx + 1}
                      </div>
                      <PlayerPortrait
                        name={p.name}
                        wikiTitle={p.wikiTitle}
                        role={p.role}
                        teamId={team.id}
                        size={44}
                        rounded={10}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>
                          {p.name} {p.isOverseas ? '✈️' : ''}
                        </div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>
                          {p.role} • {formatCr(p.priceCr)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                {analysis.impactSub && (
                  <div
                    style={{
                      marginTop: 14,
                      padding: '10px 14px',
                      borderRadius: 12,
                      background: 'rgba(34, 211, 238, 0.08)',
                      border: '1px solid rgba(34, 211, 238, 0.28)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <Shield size={16} color="#22d3ee" />
                    <span style={{ fontSize: 12.5 }}>
                      <strong>Impact Player Sub:</strong> {analysis.impactSub.name} ({analysis.impactSub.role},{' '}
                      {formatCr(analysis.impactSub.priceCr)})
                    </span>
                  </div>
                )}
              </div>
            )
          )}

          {tab === 'PERSONA' && (
            <div
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              <div style={{ fontWeight: 700, fontSize: 15, color: '#ffd970', marginBottom: 6 }}>
                {team.persona.codename} — {team.persona.archetype}
              </div>
              <p style={{ margin: '0 0 8px', fontSize: 13, color: '#cbd5e1', lineHeight: 1.5 }}>
                {team.persona.needsSummary}
              </p>
              <p style={{ margin: 0, fontSize: 12, color: '#7dd3fc', lineHeight: 1.45 }}>
                <strong>Historical Auction DNA:</strong> {team.persona.historicalAuctionDna}
              </p>

              {allowPersonaEdit && onUpdatePersona && (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                    gap: 14,
                    marginTop: 16,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span>Bidding Aggression</span>
                      <span className="font-mono">{team.persona.aggression.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.7}
                      max={1.35}
                      step={0.05}
                      value={team.persona.aggression}
                      onChange={(e) => onUpdatePersona(team.id, { aggression: Number(e.target.value) })}
                      style={{ width: '100%', accentColor: '#f5b82e' }}
                    />
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span>Marquee Hunger</span>
                      <span className="font-mono">{team.persona.marqueeHunger.toFixed(2)}x</span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.4}
                      step={0.05}
                      value={team.persona.marqueeHunger}
                      onChange={(e) => onUpdatePersona(team.id, { marqueeHunger: Number(e.target.value) })}
                      style={{ width: '100%', accentColor: '#f5b82e' }}
                    />
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span>Purse Discipline</span>
                      <span className="font-mono">{Math.round(team.persona.purseDiscipline * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.4}
                      max={0.95}
                      step={0.05}
                      value={team.persona.purseDiscipline}
                      onChange={(e) => onUpdatePersona(team.id, { purseDiscipline: Number(e.target.value) })}
                      style={{ width: '100%', accentColor: '#22d3ee' }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
