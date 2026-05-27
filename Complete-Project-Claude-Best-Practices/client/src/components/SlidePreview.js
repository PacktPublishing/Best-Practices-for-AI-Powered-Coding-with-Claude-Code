import React, { useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useHotkeys } from 'react-hotkeys-hook';

const SlidePreview = ({ 
  slides, 
  currentSlide, 
  theme, 
  onNextSlide, 
  onPrevSlide, 
  onGoToSlide, 
  isLoading 
}) => {
  const themeStyles = {
    default: {
      backgroundColor: '#fff',
      color: '#333',
      accentColor: '#007bff',
      borderColor: '#e1e8ed'
    },
    dark: {
      backgroundColor: '#1a1a1a',
      color: '#fff',
      accentColor: '#00d4aa',
      borderColor: '#333'
    },
    blue: {
      backgroundColor: '#1e3a8a',
      color: '#fff',
      accentColor: '#60a5fa',
      borderColor: '#1e40af'
    },
    green: {
      backgroundColor: '#166534',
      color: '#fff',
      accentColor: '#4ade80',
      borderColor: '#15803d'
    }
  };

  const currentTheme = themeStyles[theme] || themeStyles.default;

  useHotkeys('right, space', onNextSlide, { enabled: slides.length > 0 });
  useHotkeys('left', onPrevSlide, { enabled: slides.length > 0 });
  
  // Number keys for direct slide navigation
  useHotkeys('1,2,3,4,5,6,7,8,9', (event) => {
    const slideNumber = parseInt(event.key) - 1;
    if (slideNumber < slides.length) {
      onGoToSlide(slideNumber);
    }
  }, { enabled: slides.length > 0 });

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'f' && event.ctrlKey) {
        event.preventDefault();
        // Toggle fullscreen mode
        if (!document.fullscreenElement) {
          document.documentElement.requestFullscreen();
        } else {
          document.exitFullscreen();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (isLoading) {
    return (
      <div className="card">
        <h2>🎯 Slide Preview</h2>
        <div className="loading">
          <div className="spinner"></div>
          <span>Generating slides...</span>
        </div>
      </div>
    );
  }

  if (slides.length === 0) {
    return (
      <div className="card">
        <h2>🎯 Slide Preview</h2>
        <div style={{ 
          textAlign: 'center', 
          padding: '60px 20px',
          color: '#666',
          fontSize: '18px'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>📊</div>
          <p>Your slides will appear here</p>
          <p style={{ fontSize: '14px', marginTop: '10px' }}>
            Enter markdown content and click "Generate Slides" to get started
          </p>
        </div>
      </div>
    );
  }

  const slide = slides[currentSlide];

  return (
    <div className="card">
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '20px' 
      }}>
        <h2>🎯 Slide Preview</h2>
        <div style={{ fontSize: '14px', color: '#666' }}>
          {currentSlide + 1} / {slides.length}
        </div>
      </div>

      <div 
        className="slide-container"
        style={{
          backgroundColor: currentTheme.backgroundColor,
          color: currentTheme.color,
          border: `2px solid ${currentTheme.borderColor}`,
          borderRadius: '12px',
          padding: '40px',
          minHeight: '400px',
          marginBottom: '20px',
          position: 'relative',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          transition: 'all 0.3s ease'
        }}
      >
        <div className="slide-content">
          <ReactMarkdown
            components={{
              h1: ({children}) => (
                <h1 style={{ 
                  color: currentTheme.accentColor, 
                  fontSize: '2.5em', 
                  marginBottom: '20px',
                  textAlign: 'center',
                  fontWeight: '700'
                }}>
                  {children}
                </h1>
              ),
              h2: ({children}) => (
                <h2 style={{ 
                  color: currentTheme.accentColor, 
                  fontSize: '2em', 
                  marginBottom: '15px',
                  borderBottom: `2px solid ${currentTheme.accentColor}`,
                  paddingBottom: '5px',
                  fontWeight: '600'
                }}>
                  {children}
                </h2>
              ),
              h3: ({children}) => (
                <h3 style={{ 
                  color: currentTheme.color, 
                  fontSize: '1.5em', 
                  marginBottom: '10px',
                  fontWeight: '600'
                }}>
                  {children}
                </h3>
              ),
              p: ({children}) => (
                <p style={{ 
                  fontSize: '1.2em', 
                  lineHeight: '1.6', 
                  marginBottom: '15px' 
                }}>
                  {children}
                </p>
              ),
              ul: ({children}) => (
                <ul style={{ 
                  fontSize: '1.1em', 
                  lineHeight: '1.8', 
                  marginLeft: '20px',
                  marginBottom: '15px'
                }}>
                  {children}
                </ul>
              ),
              ol: ({children}) => (
                <ol style={{ 
                  fontSize: '1.1em', 
                  lineHeight: '1.8', 
                  marginLeft: '20px',
                  marginBottom: '15px'
                }}>
                  {children}
                </ol>
              ),
              li: ({children}) => (
                <li style={{ marginBottom: '5px' }}>
                  {children}
                </li>
              ),
              code: ({node, inline, className, children, ...props}) => {
                const match = /language-(\w+)/.exec(className || '');
                return !inline && match ? (
                  <SyntaxHighlighter
                    style={tomorrow}
                    language={match[1]}
                    PreTag="div"
                    customStyle={{
                      backgroundColor: 'rgba(0,0,0,0.1)',
                      border: `2px solid ${currentTheme.accentColor}`,
                      borderRadius: '8px',
                      margin: '15px 0'
                    }}
                    {...props}
                  >
                    {String(children).replace(/\n$/, '')}
                  </SyntaxHighlighter>
                ) : (
                  <code 
                    className={className} 
                    style={{
                      backgroundColor: 'rgba(0,0,0,0.1)',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontFamily: 'Monaco, Menlo, monospace',
                      fontSize: '0.9em'
                    }}
                    {...props}
                  >
                    {children}
                  </code>
                );
              },
              blockquote: ({children}) => (
                <blockquote style={{
                  borderLeft: `4px solid ${currentTheme.accentColor}`,
                  paddingLeft: '20px',
                  margin: '20px 0',
                  fontStyle: 'italic',
                  backgroundColor: 'rgba(0,0,0,0.05)',
                  padding: '15px 15px 15px 25px',
                  borderRadius: '0 8px 8px 0'
                }}>
                  {children}
                </blockquote>
              ),
              strong: ({children}) => (
                <strong style={{ color: currentTheme.accentColor, fontWeight: '700' }}>
                  {children}
                </strong>
              )
            }}
          >
            {slide.markdown}
          </ReactMarkdown>
        </div>

        <div style={{
          position: 'absolute',
          bottom: '10px',
          right: '15px',
          fontSize: '12px',
          color: 'rgba(128,128,128,0.7)',
          background: 'rgba(0,0,0,0.1)',
          padding: '5px 10px',
          borderRadius: '15px'
        }}>
          {slide.type}
        </div>
      </div>

      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center',
        gap: '15px'
      }}>
        <button
          onClick={onPrevSlide}
          disabled={slides.length <= 1}
          className="btn btn-secondary"
          style={{ minWidth: '100px' }}
        >
          ← Previous
        </button>

        <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => onGoToSlide(index)}
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                border: 'none',
                backgroundColor: index === currentSlide 
                  ? currentTheme.accentColor 
                  : '#ddd',
                cursor: 'pointer',
                transition: 'background-color 0.2s ease'
              }}
              title={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        <button
          onClick={onNextSlide}
          disabled={slides.length <= 1}
          className="btn btn-secondary"
          style={{ minWidth: '100px' }}
        >
          Next →
        </button>
      </div>

      <div style={{ 
        marginTop: '15px', 
        fontSize: '12px', 
        color: '#666',
        textAlign: 'center'
      }}>
        <p><strong>Keyboard Shortcuts:</strong> ← → or Space (navigate) | 1-9 (jump to slide) | Ctrl+F (fullscreen)</p>
      </div>
    </div>
  );
};

export default SlidePreview;