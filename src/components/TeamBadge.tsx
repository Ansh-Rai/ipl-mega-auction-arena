import React, { useState } from 'react';
import { FRANCHISE_MAP } from '../data/franchises';
import { TeamId } from '../types';

interface TeamBadgeProps {
  teamId: TeamId;
  size?: number;
  showStars?: boolean;
}

export const TeamBadge: React.FC<TeamBadgeProps> = ({
  teamId,
  size = 44,
  showStars = false,
}) => {
  const team = FRANCHISE_MAP[teamId];
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
        flexShrink: 0,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: Math.max(8, Math.round(size * 0.24)),
          background: `radial-gradient(circle at 30% 25%, ${team.primaryColor}44, rgba(7, 15, 38, 0.92))`,
          border: `1.5px solid ${team.accentColor}77`,
          boxShadow: `0 4px 14px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.14)`,
          display: 'grid',
          placeItems: 'center',
          overflow: 'hidden',
          padding: Math.max(3, Math.round(size * 0.08)),
        }}
        title={team.name}
      >
        {!imgFailed && team.logoUrl ? (
          <img
            src={team.logoUrl}
            alt={`${team.name} logo`}
            loading="lazy"
            onError={() => setImgFailed(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.5))',
            }}
          />
        ) : (
          <span
            className="font-display"
            style={{
              fontSize: Math.max(12, Math.round(size * 0.36)),
              fontWeight: 800,
              color: '#fff',
              lineHeight: 1,
            }}
          >
            {team.id}
          </span>
        )}
      </div>

      {showStars && team.titles.length > 0 && (
        <div
          style={{
            fontSize: 9,
            color: '#f5b82e',
            letterSpacing: 1,
            lineHeight: 1,
          }}
          title={`${team.titles.length}x IPL Champions (${team.titles.join(', ')})`}
        >
          {'★'.repeat(team.titles.length)}
        </div>
      )}
    </div>
  );
};
