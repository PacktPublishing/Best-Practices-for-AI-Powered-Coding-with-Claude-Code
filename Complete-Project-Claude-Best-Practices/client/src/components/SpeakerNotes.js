import React, { useState } from 'react';
import { slidesAPI } from '../services/api';

const SpeakerNotes = ({ slides, currentSlide, theme }) => {
  const [speakerNotes, setSpeakerNotes] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedSlide, setSelectedSlide] = useState(currentSlide);

  const generateSpeakerNotes = async (slideIndex) => {
    if (!slides || !slides[slideIndex]) return;

    const slide = slides[slideIndex];
    setLoading(true);
    setError(null);

    try {
      const response = await slidesAPI.generateSpeakerNotes(
        slide.content || slide.markdown,
        slide.title || `Slide ${slideIndex + 1}`
      );

      if (response.success) {
        setSpeakerNotes(prev => ({
          ...prev,
          [slideIndex]: {
            content: response.data.speakerNotes,
            provider: response.data.provider,
            generatedAt: new Date().toLocaleString()
          }
        }));
      }
    } catch (err) {
      setError(err.message || 'Failed to generate speaker notes');
    } finally {
      setLoading(false);
    }
  };

  const generateAllSpeakerNotes = async () => {
    if (!slides || slides.length === 0) return;

    setLoading(true);
    setError(null);

    try {
      const newSpeakerNotes = {};
      
      for (let i = 0; i < slides.length; i++) {
        const slide = slides[i];
        const response = await slidesAPI.generateSpeakerNotes(
          slide.content || slide.markdown,
          slide.title || `Slide ${i + 1}`
        );

        if (response.success) {
          newSpeakerNotes[i] = {
            content: response.data.speakerNotes,
            provider: response.data.provider,
            generatedAt: new Date().toLocaleString()
          };
        }
      }

      setSpeakerNotes(newSpeakerNotes);
    } catch (err) {
      setError(err.message || 'Failed to generate speaker notes');
    } finally {
      setLoading(false);
    }
  };

  const clearNotes = () => {
    setSpeakerNotes({});
    setError(null);
  };

  const exportNotes = () => {
    const notesText = slides.map((slide, index) => {
      const notes = speakerNotes[index];
      if (!notes) return `## Slide ${index + 1}: ${slide.title || 'Untitled'}\n*No speaker notes generated*\n\n`;
      
      return `## Slide ${index + 1}: ${slide.title || 'Untitled'}
      
${notes.content}

*Generated on: ${notes.generatedAt} using ${notes.provider.toUpperCase()}*

---

`;
    }).join('\n');

    const blob = new Blob([notesText], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `speaker-notes-${Date.now()}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!slides || slides.length === 0) {
    return (
      <div className="card">
        <h3>🎙️ Speaker Notes</h3>
        <div style={{ textAlign: 'center', padding: '30px', color: '#666' }}>
          <div style={{ fontSize: '36px', marginBottom: '15px' }}>📝</div>
          <p>Generate slides first to create speaker notes</p>
        </div>
      </div>
    );
  }

  const currentSlideNotes = speakerNotes[selectedSlide];

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h3>🎙️ Speaker Notes</h3>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={generateAllSpeakerNotes}
            disabled={loading}
            className="btn btn-small btn-primary"
            style={{ fontSize: '12px' }}
          >
            {loading ? '⏳' : '🚀'} Generate All
          </button>
          {Object.keys(speakerNotes).length > 0 && (
            <>
              <button
                onClick={exportNotes}
                className="btn btn-small btn-secondary"
                style={{ fontSize: '12px' }}
              >
                📥 Export
              </button>
              <button
                onClick={clearNotes}
                className="btn btn-small"
                style={{ fontSize: '12px', background: '#dc3545', color: 'white' }}
              >
                🗑️ Clear
              </button>
            </>
          )}
        </div>
      </div>

      {/* Slide selector */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
          Select Slide:
        </label>
        <select
          value={selectedSlide}
          onChange={(e) => setSelectedSlide(parseInt(e.target.value))}
          style={{
            width: '100%',
            padding: '8px',
            border: '1px solid #ddd',
            borderRadius: '4px',
            fontSize: '14px'
          }}
        >
          {slides.map((slide, index) => (
            <option key={index} value={index}>
              Slide {index + 1}: {slide.title || 'Untitled'}
            </option>
          ))}
        </select>
      </div>

      {/* Generate button for current slide */}
      <div style={{ marginBottom: '20px' }}>
        <button
          onClick={() => generateSpeakerNotes(selectedSlide)}
          disabled={loading}
          className="btn btn-primary"
          style={{ width: '100%' }}
        >
          {loading ? '⏳ Generating...' : '🎯 Generate Notes for Current Slide'}
        </button>
      </div>

      {error && (
        <div className="error-message" style={{ marginBottom: '20px' }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {/* Speaker notes display */}
      {currentSlideNotes ? (
        <div style={{
          border: '1px solid #e0e0e0',
          borderRadius: '8px',
          padding: '20px',
          backgroundColor: '#f8f9fa'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
            <h4 style={{ margin: 0, color: '#333' }}>
              Slide {selectedSlide + 1} Notes
            </h4>
            <span style={{ fontSize: '12px', color: '#666' }}>
              {currentSlideNotes.provider.toUpperCase()} • {currentSlideNotes.generatedAt}
            </span>
          </div>
          
          <div 
            style={{ 
              lineHeight: '1.6',
              fontSize: '14px',
              whiteSpace: 'pre-wrap'
            }}
            dangerouslySetInnerHTML={{ 
              __html: currentSlideNotes.content
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\n/g, '<br/>')
            }}
          />
        </div>
      ) : (
        <div style={{
          border: '2px dashed #ddd',
          borderRadius: '8px',
          padding: '30px',
          textAlign: 'center',
          color: '#666'
        }}>
          <div style={{ fontSize: '24px', marginBottom: '10px' }}>💡</div>
          <p>No speaker notes for this slide yet.</p>
          <p style={{ fontSize: '12px', marginTop: '5px' }}>
            Click "Generate Notes" to create AI-powered speaking points and rhetorical questions.
          </p>
        </div>
      )}

      {loading && (
        <div className="loading" style={{ marginTop: '20px' }}>
          <div className="spinner"></div>
          <span>Generating speaker notes with AI...</span>
        </div>
      )}

      {/* Progress indicator */}
      {Object.keys(speakerNotes).length > 0 && (
        <div style={{
          marginTop: '20px',
          padding: '15px',
          backgroundColor: '#e7f3ff',
          border: '1px solid #b8daff',
          borderRadius: '6px',
          fontSize: '14px'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>Progress</div>
          <div>
            Generated notes for {Object.keys(speakerNotes).length} of {slides.length} slides
          </div>
          <div style={{
            width: '100%',
            height: '8px',
            backgroundColor: '#ddd',
            borderRadius: '4px',
            marginTop: '8px',
            overflow: 'hidden'
          }}>
            <div style={{
              width: `${(Object.keys(speakerNotes).length / slides.length) * 100}%`,
              height: '100%',
              backgroundColor: '#007bff',
              transition: 'width 0.3s ease'
            }} />
          </div>
        </div>
      )}
    </div>
  );
};

export default SpeakerNotes;