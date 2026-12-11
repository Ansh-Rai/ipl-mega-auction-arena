import React, { useState } from 'react';
import { ShieldAlert, CheckCircle2, KeyRound, X, Loader2 } from 'lucide-react';
import { AiKeyStatus } from '../types';

interface AiKeyModalProps {
  status: AiKeyStatus;
  onUpdatedStatus: (next: AiKeyStatus) => void;
  onClose: () => void;
}

export const AiKeyModal: React.FC<AiKeyModalProps> = ({
  status,
  onUpdatedStatus,
  onClose,
}) => {
  const [newKey, setNewKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSaveKey = async () => {
    if (!newKey.trim()) return;
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch('/api/ai/set-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: newKey.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to update key');
      onUpdatedStatus(data);
      setNewKey('');
      setMsg(data.keyBlocked ? `Key is blocked: ${data.blockReason}` : 'New AI Judge key activated.');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Server unreachable');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'rgba(2, 6, 18, 0.8)',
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
        style={{ width: '100%', maxWidth: 520, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <KeyRound size={20} color="#ffd970" />
            <div>
              <h3 className="font-display" style={{ margin: 0, fontSize: 28, lineHeight: 1 }}>
                AI Season Judge &amp; Quota Guard
              </h3>
              <div style={{ fontSize: 12, color: '#94a3b8' }}>
                Auto-blocks any key once its free credit budget ends
              </div>
            </div>
          </div>
          <button onClick={onClose} className="btn-ipl-ghost" style={{ width: 32, height: 32, display: 'grid', placeItems: 'center' }}>
            <X size={16} />
          </button>
        </div>

        <div
          style={{
            padding: 12,
            borderRadius: 12,
            background: status.keyBlocked
              ? 'rgba(239,68,68,0.12)'
              : status.hasKey
                ? 'rgba(16,185,129,0.1)'
                : 'rgba(255,255,255,0.04)',
            border: status.keyBlocked
              ? '1px solid rgba(239,68,68,0.45)'
              : status.hasKey
                ? '1px solid rgba(16,185,129,0.38)'
                : '1px solid rgba(255,255,255,0.12)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            fontSize: 12.5,
          }}
        >
          {status.keyBlocked ? (
            <ShieldAlert size={18} color="#fca5a5" style={{ flexShrink: 0, marginTop: 2 }} />
          ) : (
            <CheckCircle2 size={18} color={status.hasKey ? '#6ee7b7' : '#94a3b8'} style={{ flexShrink: 0, marginTop: 2 }} />
          )}
          <div>
            <div style={{ fontWeight: 700, color: status.keyBlocked ? '#fca5a5' : '#e2e8f0' }}>
              {status.keyBlocked
                ? 'Key Blocked (Free Budget Exhausted)'
                : status.hasKey
                  ? `AI Judge Active (${status.callsUsed} calls used)`
                  : 'Using Built-In Tournament Playoff Engine'}
            </div>
            <div style={{ color: '#94a3b8', marginTop: 3 }}>
              {status.keyBlocked
                ? `${status.blockReason} The built-in Playoff Engine seamlessly decides winners with zero errors.`
                : 'If free API credits ever run out (HTTP 401/402/403/429 quota), the key is blocked automatically and permanently.'}
            </div>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, color: '#cbd5e1', marginBottom: 6 }}>
            Replace / Add Fresh API Key (optional)
          </label>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="password"
              value={newKey}
              onChange={(e) => setNewKey(e.target.value)}
              placeholder="Paste a fresh API key..."
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 10,
                background: 'rgba(4,9,26,0.85)',
                border: '1px solid rgba(255,255,255,0.16)',
                color: '#fff',
                fontFamily: 'var(--font-mono)',
                fontSize: 12.5,
              }}
            />
            <button
              onClick={handleSaveKey}
              disabled={saving || !newKey.trim()}
              className="btn-ipl-primary"
              style={{ padding: '9px 16px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : null}
              Save Key
            </button>
          </div>
          {msg && <div style={{ fontSize: 12, color: '#ffd970', marginTop: 8 }}>{msg}</div>}
        </div>
      </div>
    </div>
  );
};
