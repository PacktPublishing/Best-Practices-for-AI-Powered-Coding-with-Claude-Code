import React, { useState, useEffect } from 'react';
import MarkdownEditor from './components/MarkdownEditor';
import SlidePreview from './components/SlidePreview';
import ThemeSelector from './components/ThemeSelector';
import ExportOptions from './components/ExportOptions';
import AIProviderSelector from './components/AIProviderSelector';
import SpeakerNotes from './components/SpeakerNotes';
import UsageStats from './components/UsageStats';
import { healthCheck } from './services/api';
import { useSlides } from './hooks/useSlides';

function App() {
  const {
    slides,
    currentSlide,
    theme,
    isLoading,
    error,
    aiAvailable,
    generateSlides,
    setTheme,
    nextSlide,
    prevSlide,
    goToSlide
  } = useSlides();

  const [serverStatus, setServerStatus] = useState('checking');

  useEffect(() => {
    const checkServer = async () => {
      try {
        await healthCheck();
        setServerStatus('connected');
      } catch (error) {
        setServerStatus('disconnected');
        console.error('Server health check failed:', error);
      }
    };

    checkServer();
  }, []);

  const handleMarkdownSubmit = async (content, options) => {
    try {
      await generateSlides(content, options);
    } catch (error) {
      console.error('Failed to generate slides:', error);
    }
  };

  if (serverStatus === 'checking') {
    return (
      <div className="container">
        <div className="loading">
          <div className="spinner"></div>
          <span>Connecting to server...</span>
        </div>
      </div>
    );
  }

  if (serverStatus === 'disconnected') {
    return (
      <div className="container">
        <div className="header">
          <h1>AI Slide Deck Generator</h1>
          <div className="error-message">
            <strong>Server Connection Failed</strong>
            <p>Please ensure the backend server is running on port 3001</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="header">
        <h1>🎯 AI Slide Deck Generator</h1>
        <p>Convert Markdown content into beautiful slide presentations with AI enhancement</p>
      </div>

      <div className="main-content">
        <div className="editor-section">
          <MarkdownEditor 
            onSubmit={handleMarkdownSubmit}
            isLoading={isLoading}
            error={error}
            aiAvailable={aiAvailable}
          />
          
          <AIProviderSelector 
            onProviderChange={(provider) => {
              console.log('AI Provider changed to:', provider);
            }}
          />

          {slides.length > 0 && (
            <>
              <ThemeSelector
                currentTheme={theme}
                onThemeChange={setTheme}
              />
              
              <ExportOptions
                slides={slides}
                theme={theme}
                metadata={{
                  totalSlides: slides.length,
                  generatedAt: new Date().toISOString(),
                  enhanced: false
                }}
              />

              <SpeakerNotes
                slides={slides}
                currentSlide={currentSlide}
                theme={theme}
              />
            </>
          )}
        </div>

        <div className="preview-section">
          <SlidePreview
            slides={slides}
            currentSlide={currentSlide}
            theme={theme}
            onNextSlide={nextSlide}
            onPrevSlide={prevSlide}
            onGoToSlide={goToSlide}
            isLoading={isLoading}
          />
        </div>
      </div>

      {error && (
        <div className="error-message">
          <strong>Error:</strong> {error}
        </div>
      )}

      <UsageStats />
    </div>
  );
}

export default App;