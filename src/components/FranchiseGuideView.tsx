import React from 'react';
import { FRANCHISES, IPL_DEFAULT_PURSE_CR, IPL_MAX_OVERSEAS, IPL_MAX_SQUAD, IPL_MIN_SQUAD } from '../data/franchises';
import { AUCTION_PLAYERS } from '../data/players';
import { TeamId } from '../types';
import { TeamBadge } from './TeamBadge';

interface FranchiseGuideViewProps {
  budgetCr?: number;
  onInspectTeam: (teamId: TeamId) => void;
}

export const FranchiseGuideView: React.FC<FranchiseGuideViewProps> = ({
  budgetCr = IPL_DEFAULT_PURSE_CR,
  onInspectTeam,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div
        className="ipl-panel-gold"
        style={{
          padding: '18px 22px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: '#94a3b8', letterSpacing: 1 }}>EQUAL STARTING PURSE</div>
          <div className="font-display gold-shimmer-text" style={{ fontSize: 38, lineHeight: 1.05 }}>
            ₹{budgetCr}.00 CRORE
          </div>
          <div style={{ fontSize: 12, color: '#cbd5e1' }}>Every franchise starts on 100% equal footing</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#94a3b8', letterSpacing: 1 }}>OPEN PLAYER POOL</div>
          <div className="font-display" style={{ fontSize: 32, lineHeight: 1.1, color: '#fff' }}>
            {AUCTION_PLAYERS.length} PLAYERS
          </div>
          <div style={{ fontSize: 12, color: '#cbd5e1' }}>Zero retentions — every icon & star goes under the hammer</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#94a3b8', letterSpacing: 1 }}>SQUAD & OVERSEAS RULES</div>
          <div className="font-display" style={{ fontSize: 32, lineHeight: 1.1, color: '#38bdf8' }}>
            {IPL_MIN_SQUAD}–{IPL_MAX_SQUAD} PLAYERS
          </div>
          <div style={{ fontSize: 12, color: '#cbd5e1' }}>Max {IPL_MAX_OVERSEAS} Overseas in squad • Max 4 in Playing XI</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: '#94a3b8', letterSpacing: 1 }}>MULTIPLAYER ROOMS</div>
          <div className="font-display" style={{ fontSize: 32, lineHeight: 1.1, color: '#34d399' }}>
            UP TO 10 SLOTS
          </div>
          <div style={{ fontSize: 12, color: '#cbd5e1' }}>Unfilled slots auto-fill as AI after 2:00</div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(410px, 1fr))',
          gap: 16,
        }}
      >
        {FRANCHISES.map((f) => (
          <div
            key={f.id}
            className="ipl-panel"
            style={{
              overflow: 'hidden',
              borderColor: `${f.primaryColor}55`,
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div
              style={{
                padding: '14px 16px',
                background: `linear-gradient(125deg, ${f.primaryColor}2d 0%, rgba(10, 20, 48, 0.92) 70%)`,
                borderBottom: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <TeamBadge teamId={f.id} size={46} showStars />
                <div>
                  <div style={{ fontWeight: 700, fontSize: 16 }}>{f.name}</div>
                  <div style={{ fontSize: 11.5, color: '#94a3b8' }}>
                    {f.homeGround}
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 10, color: '#94a3b8' }}>PURSE</div>
                <div className="font-mono" style={{ fontSize: 17, fontWeight: 700, color: '#ffd970' }}>
                  ₹{budgetCr}.00 Cr
                </div>
              </div>
            </div>

            <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#ffd970' }}>
                AI Persona: {f.persona.codename} ({f.persona.archetype})
              </div>
              <div style={{ fontSize: 12.5, color: '#cbd5e1', lineHeight: 1.5 }}>
                {f.persona.needsSummary}
              </div>
              <div style={{ fontSize: 11.5, color: '#7dd3fc', lineHeight: 1.45 }}>
                <strong>Historical Auction DNA:</strong> {f.persona.historicalAuctionDna}
              </div>
            </div>

            <div
              style={{
                padding: '10px 16px',
                borderTop: '1px solid rgba(255,255,255,0.07)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 11.5,
                color: '#94a3b8',
              }}
            >
              <span>Aggression: {f.persona.aggression.toFixed(2)}x • Discipline: {Math.round(f.persona.purseDiscipline * 100)}%</span>
              <button
                onClick={() => onInspectTeam(f.id)}
                className="btn-ipl-ghost"
                style={{ padding: '5px 11px', fontSize: 11.5 }}
              >
                Open War Room
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
