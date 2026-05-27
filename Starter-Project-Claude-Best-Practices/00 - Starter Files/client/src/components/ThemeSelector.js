import React, { useState, useEffect } from 'react';
import { slidesAPI } from '../services/api';

const ThemeSelector = ({ currentTheme, onThemeChange }) => {
  const [themes, setThemes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchThemes = async () => {
      try {
        setIsLoading(true);
        const response = await slidesAPI.getThemes();
        if (response.success) {
          setThemes(response.data);
        } else {
          throw new Error('Failed to fetch themes');
        }
      } catch (error) {
        console.error('Error fetching themes:', error);
        setError('Failed to load themes');
        // Fallback to default themes
        setThemes([
          { id: 'default', name: 'Default', primaryColor: '#333', backgroundColor: '#fff', accentColor: '#007bff' },
          { id: 'dark', name: 'Dark', primaryColor: '#fff', backgroundColor: '#1a1a1a', accentColor: '#00d4aa' },
          { id: 'blue', name: 'Blue', primaryColor: '#fff', backgroundColor: '#1e3a8a', accentColor: '#60a5fa' },
          { id: 'green', name: 'Green', primaryColor: '#fff', backgroundColor: '#166534', accentColor: '#4ade80' }
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchThemes();
  }, []);

  if (isLoading) {
    return (
      <div className="card">
        <h2>🎨 Theme Selector</h2>
        <div className="loading">
          <div className="spinner"></div>
          <span>Loading themes...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <h2>🎨 Theme Selector</h2>
      
      {error && (
        <div className="error-message" style={{ marginBottom: '15px' }}>
          {error}
        </div>
      )}
      
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', 
        gap: '15px',
        marginBottom: '15px'
      }}>
        {themes.map((theme) => (
          <div
            key={theme.id}
            onClick={() => onThemeChange(theme.id)}
            style={{
              background: theme.backgroundColor,
              color: theme.primaryColor,
              border: `3px solid ${currentTheme === theme.id ? theme.accentColor : 'transparent'}`,
              borderRadius: '8px',
              padding: '15px',
              cursor: 'pointer',
              textAlign: 'center',
              transition: 'all 0.3s ease',
              position: 'relative',
              minHeight: '80px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              boxShadow: currentTheme === theme.id 
                ? `0 4px 15px ${theme.accentColor}33` 
                : '0 2px 8px rgba(0,0,0,0.1)'
            }}
            className="theme-preview"
          >
            {currentTheme === theme.id && (
              <div
                style={{
                  position: 'absolute',
                  top: '-5px',
                  right: '-5px',
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  backgroundColor: theme.accentColor,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontSize: '12px',
                  fontWeight: 'bold'
                }}
              >
                ✓
              </div>
            )}
            
            <div style={{ 
              fontWeight: '600', 
              fontSize: '14px',
              marginBottom: '5px'
            }}>
              {theme.name}
            </div>
            
            <div style={{ 
              fontSize: '12px', 
              opacity: 0.8,
              display: 'flex',
              justifyContent: 'center',
              gap: '3px'
            }}>
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: theme.primaryColor,
                  border: `1px solid ${theme.backgroundColor}`
                }}
                title="Text color"
              />
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '50%',
                  backgroundColor: theme.accentColor,
                  border: `1px solid ${theme.backgroundColor}`
                }}
                title="Accent color"
              />
            </div>
          </div>
        ))}
      </div>

      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        padding: '15px',
        backgroundColor: '#f8f9fa',
        borderRadius: '8px',
        fontSize: '14px',
        color: '#666'
      }}>
        <div>
          <strong>Selected:</strong> {themes.find(t => t.id === currentTheme)?.name || 'Unknown'}
        </div>
        <div style={{ fontSize: '12px' }}>
          Click any theme to apply it to your slides
        </div>
      </div>

      <style jsx>{`
        .theme-preview:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 20px rgba(0,0,0,0.15) !important;
        }
      `}</style>
    </div>
  );
};

export default ThemeSelector;