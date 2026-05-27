import React, { useState, useCallback } from 'react';
import { slidesAPI } from '../services/api';

function UsageStats() {
  const [isOpen, setIsOpen] = useState(false);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await slidesAPI.getUsageStats();
      setStats(response.data);
    } catch (err) {
      setError(err.message || 'Failed to load usage stats');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleToggle = () => {
    const opening = !isOpen;
    setIsOpen(opening);
    if (opening) {
      fetchStats();
    }
  };

  const formatDuration = (totalMs, count) => {
    if (!count) return '0ms';
    return `${Math.round(totalMs / count)}ms`;
  };

  const formatDate = (iso) => {
    if (!iso) return 'N/A';
    return new Date(iso).toLocaleString();
  };

  const endpointLabels = {
    generate: 'Generate',
    upload: 'Upload',
    enhance: 'Enhance',
    export: 'Export',
    speakerNotes: 'Speaker Notes',
    providerSwitch: 'Provider Switch'
  };

  return (
    <>
      <style>{`
        .usage-toggle-btn:hover {
          transform: scale(1.1);
          box-shadow: 0 6px 20px rgba(102, 126, 234, 0.5);
        }
      `}</style>

      {isOpen && stats && (
        <div style={{
          position: 'fixed',
          bottom: '80px',
          right: '20px',
          width: '380px',
          maxHeight: '70vh',
          overflowY: 'auto',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: '16px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          padding: '20px',
          zIndex: 999,
          fontFamily: 'inherit'
        }}>
          {/* Header */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>Usage Statistics</h3>
            <button
              className="btn btn-secondary"
              onClick={fetchStats}
              disabled={loading}
              style={{ padding: '4px 12px', fontSize: '13px' }}
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>

          {error && (
            <div className="error-message" style={{ marginBottom: '12px', padding: '8px', fontSize: '13px' }}>
              {error}
            </div>
          )}

          {/* Summary Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px', marginBottom: '16px' }}>
            {[
              { label: 'Total Slides', value: stats.totals.slidesGenerated },
              { label: 'AI Calls', value: stats.totals.aiEnhancements },
              { label: 'Errors', value: stats.totals.errors }
            ].map(({ label, value }) => (
              <div key={label} style={{
                background: 'linear-gradient(135deg, #667eea11, #764ba211)',
                borderRadius: '10px',
                padding: '10px',
                textAlign: 'center'
              }}>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#667eea' }}>{value}</div>
                <div style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Endpoint Breakdown */}
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: '13px', color: '#888' }}>Endpoint Breakdown</h4>
            {Object.entries(stats.endpoints).map(([key, ep]) => (
              <div key={key} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 0',
                borderBottom: '1px solid #f0f0f0',
                fontSize: '13px'
              }}>
                <span style={{ fontWeight: 500 }}>{endpointLabels[key] || key}</span>
                <span style={{ color: '#666' }}>
                  {ep.count} calls
                  {ep.count > 0 && <> &middot; {formatDuration(ep.totalDurationMs, ep.count)} avg</>}
                  {ep.errors > 0 && <span style={{ color: '#e53e3e' }}> &middot; {ep.errors} err</span>}
                </span>
              </div>
            ))}
          </div>

          {/* AI Providers */}
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ margin: '0 0 8px', fontSize: '13px', color: '#888' }}>AI Providers</h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {Object.entries(stats.ai).map(([provider, data]) => (
                <div key={provider} style={{
                  background: '#f7f7f8',
                  borderRadius: '8px',
                  padding: '10px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '16px', fontWeight: 700 }}>{data.count}</div>
                  <div style={{ fontSize: '11px', color: '#666', textTransform: 'uppercase' }}>{provider}</div>
                  {data.errors > 0 && (
                    <div style={{ fontSize: '11px', color: '#e53e3e' }}>{data.errors} errors</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Exports & Themes */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '13px', color: '#888' }}>Exports</h4>
              {Object.entries(stats.exports).map(([fmt, count]) => (
                <div key={fmt} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '2px 0' }}>
                  <span style={{ textTransform: 'uppercase' }}>{fmt}</span>
                  <span style={{ fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '13px', color: '#888' }}>Themes</h4>
              {Object.entries(stats.themes).map(([name, count]) => (
                <div key={name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '2px 0' }}>
                  <span style={{ textTransform: 'capitalize' }}>{name}</span>
                  <span style={{ fontWeight: 600 }}>{count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Timestamps */}
          <div style={{ borderTop: '1px solid #eee', paddingTop: '10px', fontSize: '11px', color: '#999' }}>
            <div>Tracking since: {formatDate(stats.startedAt)}</div>
            <div>Last updated: {formatDate(stats.lastUpdatedAt)}</div>
          </div>
        </div>
      )}

      {/* Loading/Error state when panel is open but no stats yet */}
      {isOpen && !stats && (
        <div style={{
          position: 'fixed',
          bottom: '80px',
          right: '20px',
          width: '380px',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: '16px',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          padding: '20px',
          zIndex: 999,
          textAlign: 'center'
        }}>
          {loading && (
            <div className="loading">
              <div className="spinner"></div>
              <span>Loading stats...</span>
            </div>
          )}
          {error && (
            <div className="error-message" style={{ fontSize: '13px' }}>
              {error}
              <br />
              <button className="btn btn-secondary" onClick={fetchStats} style={{ marginTop: '8px', fontSize: '13px' }}>
                Retry
              </button>
            </div>
          )}
        </div>
      )}

      {/* Toggle Button */}
      <button
        className="usage-toggle-btn"
        onClick={handleToggle}
        title={isOpen ? 'Close usage stats' : 'View usage stats'}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '48px',
          height: '48px',
          borderRadius: '50%',
          border: 'none',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontSize: '20px',
          cursor: 'pointer',
          boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'transform 0.2s ease, box-shadow 0.2s ease'
        }}
      >
        {isOpen ? '\u2715' : '\uD83D\uDCCA'}
      </button>
    </>
  );
}

export default UsageStats;
