import React from 'react';
import { Trophy, Sparkles, Award, ShieldAlert, X, Swords } from 'lucide-react';
import { FRANCHISE_MAP } from '../data/franchises';
import { SeasonVerdict } from '../types';
import { formatCr } from '../utils/format';
import { TeamBadge } from './TeamBadge';

interface WinnerVerdictModalProps {
  verdict: SeasonVerdict;
  onClose: () => void;
}

export const WinnerVerdictModal: React.FC<WinnerVerdictModalProps> = ({ verdict, onClose }) => {
  const champ = FRANCHISE_MAP[verdict.champion];
  const runner = FRANCHISE_MAP[verdict.runnerUp];

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        background: 'rgba(2, 6, 18, 0.84)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ipl-panel-gold stadium-grid-bg"
        style={{
          width: '100%',
          maxWidth: 920,
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          borderColor: `${champ.primaryColor}aa`,
        }}
      >
        {/* Champion Banner */}
        <div
          style={{
            padding: '22px 24px',
            background: `linear-gradient(125deg, ${champ.primaryColor}44 0%, rgba(9, 17, 42, 0.96) 65%)`,
            borderBottom: '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <TeamBadge teamId={champ.id} size={74} showStars />
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    fontSize: 11,
                    fontWeight: 800,
                    padding: '3px 10px',
                    borderRadius: 999,
                    background: 'rgba(245,184,46,0.2)',
                    border: '1px solid rgba(245,184,46,0.5)',
                    color: '#ffd970',
                  }}
                >
                  <Trophy size={13} />
                  {verdict.decidedBy === 'AI_JUDGE' ? 'AI CHAMPIONSHIP VERDICT' : 'PLAYOFF ENGINE VERDICT'}
                </span>
                {verdict.keyBlocked && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: 999,
                      background: 'rgba(239,68,68,0.18)',
                      border: '1px solid rgba(239,68,68,0.45)',
                      color: '#fca5a5',
                    }}
                  >
                    <ShieldAlert size={12} />
                    Free Credits Ended — Key Auto-Blocked
                  </span>
                )}
              </div>
              <h2 className="font-display gold-shimmer-text" style={{ margin: '6px 0 4px', fontSize: 40, lineHeight: 0.95 }}>
                {verdict.championHeadline}
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: '#e2e8f0', lineHeight: 1.5, maxWidth: 660 }}>
                {verdict.championReason}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="btn-ipl-ghost"
            style={{ width: 36, height: 36, display: 'grid', placeItems: 'center', flexShrink: 0 }}
            aria-label="Close champion verdict"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Awards Strip */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ fontSize: 10.5, color: '#94a3b8' }}>RUNNER-UP</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                <TeamBadge teamId={runner.id} size={32} />
                <span style={{ fontWeight: 700, fontSize: 15 }}>{runner.name}</span>
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ fontSize: 10.5, color: '#94a3b8' }}>BEST BATTING UNIT</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                <TeamBadge teamId={verdict.bestBattingTeam} size={32} />
                <span style={{ fontWeight: 700, fontSize: 15 }}>{FRANCHISE_MAP[verdict.bestBattingTeam].name}</span>
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)' }}>
              <div style={{ fontSize: 10.5, color: '#94a3b8' }}>BEST BOWLING ATTACK</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                <TeamBadge teamId={verdict.bestBowlingTeam} size={32} />
                <span style={{ fontWeight: 700, fontSize: 15 }}>{FRANCHISE_MAP[verdict.bestBowlingTeam].name}</span>
              </div>
            </div>

            {verdict.bestValueBuy && (
              <div style={{ padding: 12, borderRadius: 12, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.3)' }}>
                <div style={{ fontSize: 10.5, color: '#6ee7b7', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Award size={12} /> STEAL OF THE AUCTION
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, marginTop: 6 }}>{verdict.bestValueBuy.playerName}</div>
                <div className="font-mono" style={{ fontSize: 12, color: '#ffd970' }}>
                  {verdict.bestValueBuy.teamId} • {formatCr(verdict.bestValueBuy.priceCr)}
                </div>
              </div>
            )}
          </div>

          {/* Playoff Bracket */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 10 }}>
              <Swords size={14} color="#ffd970" />
              SIMULATED PLAYOFF BRACKET
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              {verdict.playoffs.map((m) => (
                <div
                  key={m.stage}
                  style={{
                    padding: 11,
                    borderRadius: 12,
                    background: m.stage === 'Grand Final' ? 'rgba(245,184,46,0.12)' : 'rgba(255,255,255,0.035)',
                    border: m.stage === 'Grand Final' ? '1px solid rgba(245,184,46,0.45)' : '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: '#ffd970' }}>{m.stage.toUpperCase()}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4 }}>
                    {m.teamA} vs {m.teamB}
                  </div>
                  <div style={{ fontSize: 12, color: '#6ee7b7', marginTop: 3 }}>
                    Winner: <strong>{m.winner}</strong> ({m.margin})
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Power Rankings Table */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#94a3b8', marginBottom: 10 }}>
              <Sparkles size={14} color="#38bdf8" />
              FRANCHISE POWER RANKINGS (1–10)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {verdict.rankings.map((r) => (
                <div
                  key={r.teamId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '9px 12px',
                    borderRadius: 12,
                    background: r.teamId === verdict.champion ? 'rgba(245,184,46,0.12)' : 'rgba(255,255,255,0.035)',
                    border: r.teamId === verdict.champion ? '1px solid rgba(245,184,46,0.4)' : '1px solid rgba(255,255,255,0.07)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 260px' }}>
                    <span className="font-mono" style={{ width: 24, fontWeight: 800, color: r.rank <= 4 ? '#ffd970' : '#64748b' }}>
                      #{r.rank}
                    </span>
                    <TeamBadge teamId={r.teamId} size={32} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{FRANCHISE_MAP[r.teamId].name}</div>
                      <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{r.verdict}</div>
                    </div>
                  </div>
                  <div className="font-mono" style={{ display: 'flex', gap: 12, fontSize: 11.5, color: '#cbd5e1' }}>
                    <span>BAT {r.battingScore}</span>
                    <span>BOWL {r.bowlingScore}</span>
                    <span style={{ color: '#ffd970', fontWeight: 700 }}>PWR {r.powerScore} ({r.grade})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
