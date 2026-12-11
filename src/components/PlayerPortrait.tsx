import React, { useEffect, useState } from 'react';
import { FRANCHISE_MAP } from '../data/franchises';
import { PlayerRole, TeamId } from '../types';

const CACHE_KEY = 'ipl_arena_wiki_portrait_cache_v1';
const memoryCache = new Map<string, string | null>();

function loadCacheFromStorage() {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, string | null>;
    for (const [k, v] of Object.entries(obj)) {
      memoryCache.set(k, v);
    }
  } catch {
    // ignore
  }
}

function saveCacheToStorage() {
  if (typeof window === 'undefined') return;
  try {
    const obj: Record<string, string | null> = {};
    memoryCache.forEach((v, k) => {
      obj[k] = v;
    });
    localStorage.setItem(CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore
  }
}

loadCacheFromStorage();

async function fetchWikiThumbnail(title: string): Promise<string | null> {
  if (memoryCache.has(title)) {
    return memoryCache.get(title) ?? null;
  }

  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      memoryCache.set(title, null);
      saveCacheToStorage();
      return null;
    }
    const data = await res.json();
    const imgUrl: string | null = data?.thumbnail?.source || data?.originalimage?.source || null;
    memoryCache.set(title, imgUrl);
    saveCacheToStorage();
    return imgUrl;
  } catch {
    return null;
  }
}

interface PlayerPortraitProps {
  name: string;
  wikiTitle?: string;
  role: PlayerRole;
  teamId?: TeamId | null;
  size?: number;
  rounded?: number;
}

export const PlayerPortrait: React.FC<PlayerPortraitProps> = ({
  name,
  wikiTitle,
  role,
  teamId,
  size = 96,
  rounded = 16,
}) => {
  const slug = wikiTitle || name.replace(/\s+/g, '_');
  const [imgUrl, setImgUrl] = useState<string | null>(() =>
    memoryCache.has(slug) ? memoryCache.get(slug) ?? null : null
  );
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setImgFailed(false);
    if (memoryCache.has(slug)) {
      setImgUrl(memoryCache.get(slug) ?? null);
      return;
    }
    fetchWikiThumbnail(slug).then((url) => {
      if (active) setImgUrl(url);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const team = teamId ? FRANCHISE_MAP[teamId] : null;
  const accent = team ? team.primaryColor : '#f5b82e';
  const secondary = team ? team.secondaryColor : '#1d4ed8';

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: rounded,
        overflow: 'hidden',
        position: 'relative',
        flexShrink: 0,
        background: `linear-gradient(155deg, ${accent}33 0%, ${secondary}66 55%, #071029 100%)`,
        border: `1.5px solid ${accent}66`,
        boxShadow: `0 10px 26px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.16)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {imgUrl && !imgFailed ? (
        <img
          src={imgUrl}
          alt={name}
          loading="lazy"
          onError={() => setImgFailed(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: '50% 18%',
            display: 'block',
          }}
        />
      ) : (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            width: '100%',
            height: '100%',
            position: 'relative',
          }}
        >
          <svg
            width={size * 0.72}
            height={size * 0.72}
            viewBox="0 0 64 64"
            style={{ opacity: 0.3, position: 'absolute', bottom: -4 }}
          >
            <circle cx="32" cy="20" r="11" fill="#e2e8f0" />
            <path d="M12 60c2-14 10-21 20-21s18 7 20 21H12z" fill="#e2e8f0" />
          </svg>
          <span
            className="font-display"
            style={{
              fontSize: Math.max(18, Math.round(size * 0.34)),
              fontWeight: 700,
              color: '#fff',
              textShadow: '0 2px 10px rgba(0,0,0,0.7)',
              zIndex: 1,
              lineHeight: 1,
            }}
          >
            {initials}
          </span>
        </div>
      )}

      {size >= 58 && (
        <div
          style={{
            position: 'absolute',
            bottom: 4,
            right: 4,
            background: 'rgba(4, 9, 26, 0.86)',
            border: '1px solid rgba(255,255,255,0.2)',
            borderRadius: 6,
            padding: '1px 5px',
            fontSize: 9,
            fontWeight: 700,
            color: '#ffd970',
            letterSpacing: 0.5,
          }}
        >
          {role}
        </div>
      )}
    </div>
  );
};
