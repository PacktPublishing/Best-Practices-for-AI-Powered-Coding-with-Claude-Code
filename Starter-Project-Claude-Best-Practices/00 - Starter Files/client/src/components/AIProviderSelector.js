import React, { useState, useEffect } from 'react';
import { slidesAPI } from '../services/api';

const AIProviderSelector = ({ onProviderChange }) => {
  const [providers, setProviders] = useState({});
  const [currentProvider, setCurrentProvider] = useState('openai');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    loadAIStatus();
  }, []);

  const loadAIStatus = async () => {
    try {
      const response = await slidesAPI.getAIStatus();
      if (response.success) {
        setProviders(response.data.providers);
        setCurrentProvider(response.data.currentProvider);
      }
    } catch (error) {
      console.error('Failed to load AI status:', error);
    }
  };

  const handleProviderChange = async (provider) => {
    if (provider === currentProvider) return;

    setLoading(true);
    setStatus(null);

    try {
      const response = await slidesAPI.setAIProvider(provider);
      if (response.success) {
        setCurrentProvider(provider);
        setStatus({
          type: 'success',
          message: `Switched to ${provider.toUpperCase()}`
        });
        
        if (onProviderChange) {
          onProviderChange(provider);
        }
      }
    } catch (error) {
      setStatus({
        type: 'error',
        message: error.message || 'Failed to switch AI provider'
      });
    } finally {
      setLoading(false);
    }
  };

  const clearStatus = () => setStatus(null);

  return (
    <div className="card">
      <h3>🤖 AI Provider</h3>
      
      <div style={{ marginBottom: '15px' }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '10px'
        }}>
          {Object.entries(providers).map(([key, provider]) => (
            <button
              key={key}
              onClick={() => handleProviderChange(key)}
              disabled={loading || !provider.available}
              className={`btn ${currentProvider === key ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '15px',
                minHeight: '80px',
                opacity: provider.available ? 1 : 0.5,
                border: currentProvider === key ? '2px solid #007bff' : '1px solid #ddd'
              }}
            >
              <div style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '5px' }}>
                {provider.name}
              </div>
              <div style={{ fontSize: '12px', opacity: 0.8 }}>
                {provider.model && `Model: ${provider.model}`}
              </div>
              <div style={{ fontSize: '11px', marginTop: '5px' }}>
                {provider.available ? 
                  (currentProvider === key ? '✓ Active' : 'Available') : 
                  'Unavailable'
                }
              </div>
            </button>
          ))}
        </div>
      </div>

      {status && (
        <div 
          className={status.type === 'error' ? 'error-message' : 'success-message'}
          style={{ 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            marginBottom: '10px'
          }}
        >
          <span>{status.message}</span>
          <button
            onClick={clearStatus}
            style={{
              background: 'none',
              border: 'none',
              color: 'inherit',
              cursor: 'pointer',
              fontSize: '16px',
              padding: '0',
              marginLeft: '10px'
            }}
          >
            ×
          </button>
        </div>
      )}

      {loading && (
        <div className="loading" style={{ marginTop: '10px' }}>
          <div className="spinner"></div>
          <span>Switching AI provider...</span>
        </div>
      )}

      <div style={{
        fontSize: '12px',
        color: '#666',
        marginTop: '10px',
        padding: '10px',
        backgroundColor: '#f8f9fa',
        borderRadius: '6px'
      }}>
        <p><strong>AI Provider Info:</strong></p>
        <ul style={{ marginLeft: '15px', marginTop: '5px' }}>
          <li><strong>OpenAI:</strong> Requires API key, cloud-based, highly capable</li>
          <li><strong>Ollama:</strong> Local model, no API key needed, runs on your machine</li>
        </ul>
      </div>
    </div>
  );
};

export default AIProviderSelector;