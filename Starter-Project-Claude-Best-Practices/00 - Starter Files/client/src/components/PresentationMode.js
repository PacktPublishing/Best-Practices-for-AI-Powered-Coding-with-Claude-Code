import React, { useState, useEffect, useCallback } from 'react';

const PresentationMode = () => {
  const [slides, setSlides] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [theme, setTheme] = useState('default');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const themes = {
    default: {
      primaryColor: '#333',
      backgroundColor: '#fff',
      accentColor: '#007bff'
    },
    dark: {
      primaryColor: '#fff',
      backgroundColor: '#1a1a1a',
      accentColor: '#00d4aa'
    },
    blue: {
      primaryColor: '#fff',
      backgroundColor: '#1e3a8a',
      accentColor: '#60a5fa'
    },
    green: {
      primaryColor: '#fff',
      backgroundColor: '#166534',
      accentColor: '#4ade80'
    }
  };

  useEffect(() => {
    // Load presentation data from sessionStorage
    const presentationData = sessionStorage.getItem('presentationData');
    if (presentationData) {
      const data = JSON.parse(presentationData);
      setSlides(data.slides || []);
      setTheme(data.theme || 'default');
    } else {
      // Redirect back if no data
      window.close();
    }
  }, []);

  const nextSlide = useCallback(() => {
    setCurrentSlide(prev => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide(prev => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goToSlide = useCallback((index) => {
    setCurrentSlide(index);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handleKeyPress = (e) => {
      switch (e.key) {
        case 'ArrowRight':
        case ' ':
          e.preventDefault();
          nextSlide();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          prevSlide();
          break;
        case 'f':
        case 'F11':
          e.preventDefault();
          toggleFullscreen();
          break;
        case 'Escape':
          if (isFullscreen) {
            document.exitFullscreen();
            setIsFullscreen(false);
          }
          break;
        default:
          if (e.key >= '1' && e.key <= '9') {
            const slideIndex = parseInt(e.key) - 1;
            if (slideIndex < slides.length) {
              goToSlide(slideIndex);
            }
          }
          break;
      }
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    const hideControlsTimer = () => {
      setShowControls(false);
    };

    const showControlsOnMove = () => {
      setShowControls(true);
      clearTimeout(window.controlsTimer);
      window.controlsTimer = setTimeout(hideControlsTimer, 3000);
    };

    document.addEventListener('keydown', handleKeyPress);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('mousemove', showControlsOnMove);
    
    // Auto-hide controls after 3 seconds
    window.controlsTimer = setTimeout(hideControlsTimer, 3000);

    return () => {
      document.removeEventListener('keydown', handleKeyPress);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('mousemove', showControlsOnMove);
      clearTimeout(window.controlsTimer);
    };
  }, [nextSlide, prevSlide, goToSlide, toggleFullscreen, isFullscreen, slides.length]);

  if (slides.length === 0) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        fontSize: '24px' 
      }}>
        Loading presentation...
      </div>
    );
  }

  const currentTheme = themes[theme] || themes.default;
  const currentSlideData = slides[currentSlide];

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      backgroundColor: currentTheme.backgroundColor,
      color: currentTheme.primaryColor,
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
      overflow: 'hidden',
      fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif"
    }}>
      {/* Main slide content */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px',
        position: 'relative'
      }}>
        <div 
          style={{
            width: '100%',
            maxWidth: '1200px',
            height: '100%',
            maxHeight: '800px',
            padding: '60px',
            border: `3px solid ${currentTheme.accentColor}`,
            borderRadius: '20px',
            background: theme === 'default' ? '#fff' : currentTheme.backgroundColor,
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            animation: 'slideIn 0.5s ease-out',
            position: 'relative'
          }}
          key={currentSlide}
        >
          <div 
            dangerouslySetInnerHTML={{ __html: currentSlideData.content }}
            style={{
              fontSize: '1.2em',
              lineHeight: '1.6'
            }}
          />
        </div>
      </div>

      {/* Controls */}
      <div style={{
        position: 'fixed',
        bottom: '20px',
        left: '50%',
        transform: 'translateX(-50%)',
        display: 'flex',
        gap: '15px',
        padding: '15px 25px',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        borderRadius: '50px',
        opacity: showControls ? 1 : 0,
        transition: 'opacity 0.3s ease',
        zIndex: 1000
      }}>
        <button
          onClick={prevSlide}
          disabled={currentSlide === 0}
          style={{
            background: currentTheme.accentColor,
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '25px',
            cursor: 'pointer',
            fontSize: '16px',
            opacity: currentSlide === 0 ? 0.5 : 1
          }}
        >
          ← Previous
        </button>
        
        <div style={{
          color: 'white',
          padding: '10px 20px',
          fontSize: '16px',
          display: 'flex',
          alignItems: 'center'
        }}>
          {currentSlide + 1} / {slides.length}
        </div>
        
        <button
          onClick={nextSlide}
          disabled={currentSlide === slides.length - 1}
          style={{
            background: currentTheme.accentColor,
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '25px',
            cursor: 'pointer',
            fontSize: '16px',
            opacity: currentSlide === slides.length - 1 ? 0.5 : 1
          }}
        >
          Next →
        </button>

        <button
          onClick={toggleFullscreen}
          style={{
            background: '#666',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '25px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          {isFullscreen ? '⊞' : '⊡'}
        </button>
      </div>

      {/* Slide thumbnails */}
      <div style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '5px',
        opacity: showControls ? 1 : 0,
        transition: 'opacity 0.3s ease',
        zIndex: 1000
      }}>
        {slides.map((slide, index) => (
          <div
            key={index}
            onClick={() => goToSlide(index)}
            style={{
              width: '80px',
              height: '60px',
              border: `2px solid ${index === currentSlide ? currentTheme.accentColor : '#666'}`,
              borderRadius: '5px',
              cursor: 'pointer',
              backgroundColor: 'rgba(0, 0, 0, 0.8)',
              color: 'white',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              opacity: index === currentSlide ? 1 : 0.7
            }}
          >
            {index + 1}
          </div>
        ))}
      </div>

      {/* Help text */}
      <div style={{
        position: 'fixed',
        top: '20px',
        left: '20px',
        color: 'rgba(255, 255, 255, 0.8)',
        fontSize: '14px',
        opacity: showControls ? 1 : 0,
        transition: 'opacity 0.3s ease',
        zIndex: 1000,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        padding: '10px 15px',
        borderRadius: '10px'
      }}>
        <div>← → Space: Navigate slides</div>
        <div>F: Toggle fullscreen</div>
        <div>1-9: Jump to slide</div>
      </div>

      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(30px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        
        /* Style the slide content */
        h1 {
          font-size: 3em !important;
          margin-bottom: 0.5em !important;
          color: ${currentTheme.accentColor} !important;
          text-align: center !important;
        }
        
        h2 {
          font-size: 2.2em !important;
          margin-bottom: 0.8em !important;
          color: ${currentTheme.accentColor} !important;
          border-bottom: 2px solid ${currentTheme.accentColor} !important;
          padding-bottom: 0.3em !important;
        }
        
        h3 {
          font-size: 1.8em !important;
          margin-bottom: 0.6em !important;
          color: ${currentTheme.primaryColor} !important;
        }
        
        p {
          font-size: 1.3em !important;
          line-height: 1.6 !important;
          margin-bottom: 1em !important;
        }
        
        ul, ol {
          font-size: 1.2em !important;
          line-height: 1.8 !important;
          margin-left: 2em !important;
          margin-bottom: 1em !important;
        }
        
        li {
          margin-bottom: 0.5em !important;
        }
        
        pre {
          background: rgba(0,0,0,0.1) !important;
          padding: 1.5em !important;
          border-radius: 8px !important;
          margin: 1em 0 !important;
          overflow-x: auto !important;
          border-left: 4px solid ${currentTheme.accentColor} !important;
        }
        
        code {
          font-family: 'Courier New', monospace !important;
          font-size: 0.9em !important;
        }
        
        strong {
          color: ${currentTheme.accentColor} !important;
        }
      `}</style>
    </div>
  );
};

export default PresentationMode;