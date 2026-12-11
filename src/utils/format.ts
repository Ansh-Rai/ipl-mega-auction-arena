import { PlayerRole } from '../types';

export function formatCr(cr: number): string {
  const rounded = Math.round(cr * 100) / 100;
  if (rounded < 1 && rounded > 0) {
    const lakhs = Math.round(rounded * 100);
    return `₹${lakhs} L`;
  }
  return `₹${rounded.toFixed(2)} Cr`;
}

export function formatCrShort(cr: number): string {
  const rounded = Math.round(cr * 100) / 100;
  if (rounded < 1 && rounded > 0) {
    return `₹${Math.round(rounded * 100)}L`;
  }
  if (Number.isInteger(rounded)) {
    return `₹${rounded} Cr`;
  }
  return `₹${rounded.toFixed(2).replace(/0$/, '')} Cr`;
}

export function getNextBidAmount(currentBidCr: number | null, basePriceCr: number): number {
  if (currentBidCr === null) {
    return roundCr(basePriceCr);
  }
  if (currentBidCr < 1.0) {
    return roundCr(currentBidCr + 0.05);
  }
  if (currentBidCr < 2.0) {
    return roundCr(currentBidCr + 0.1);
  }
  if (currentBidCr < 5.0) {
    return roundCr(currentBidCr + 0.2);
  }
  return roundCr(currentBidCr + 0.25);
}

export function roundCr(val: number): number {
  return Math.round(val * 100) / 100;
}

export const ROLE_LABELS: Record<PlayerRole, string> = {
  BAT: 'Batter',
  WK: 'Wicketkeeper',
  ALL: 'All-Rounder',
  PACE: 'Fast Bowler',
  SPIN: 'Spinner',
};

export const ROLE_SHORT: Record<PlayerRole, string> = {
  BAT: 'BAT',
  WK: 'WK',
  ALL: 'ALL',
  PACE: 'PACE',
  SPIN: 'SPIN',
};

export function getCountryFlag(country: string): string {
  const map: Record<string, string> = {
    India: '🇮🇳',
    Australia: '🇦🇺',
    England: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    'South Africa': '🇿🇦',
    'New Zealand': '🇳🇿',
    'West Indies': '🌴',
    Afghanistan: '🇦🇫',
    'Sri Lanka': '🇱🇰',
    Bangladesh: '🇧🇩',
  };
  return map[country] || '🏏';
}
