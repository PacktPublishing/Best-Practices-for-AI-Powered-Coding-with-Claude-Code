import React, { useState, useRef } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';

const MarkdownEditor = ({ onSubmit, isLoading, error, aiAvailable }) => {
  const [content, setContent] = useState(
    `# Welcome to AI Slide Deck Generator

## About This Tool
- Convert Markdown content into beautiful slides
- Support for multiple themes
- AI-powered content enhancement
- Export to PDF, HTML, and more

---

# Getting Started

## How to Use
1. Write your content in Markdown format
2. Use \`---\` to separate slides
3. Choose a theme and enhance with AI if needed
4. Preview and export your presentation

---

# Features

## What You Can Do
- **Rich Text Formatting**: Use Markdown syntax
- **Code Highlighting**: Include code blocks
- **Multiple Themes**: Choose from various designs
- **AI Enhancement**: Improve your content automatically
- **Export Options**: PDF, HTML, Markdown, JSON

## Example Code Block
\`\`\`javascript
const presentation = {
  title: "My Awesome Slides",
  slides: generateSlides(markdown)
};
\`\`\`

---

# Ready to Create?

## Start Building Your Presentation
- Edit this content or replace it entirely
- Click "Generate Slides" to see the magic
- Experiment with different themes
- Use AI to enhance your content

**Happy Presenting! 🎯**`
  );
  
  const [selectedTheme, setSelectedTheme] = useState('default');
  const [enhanceWithAI, setEnhanceWithAI] = useState(false);
  const fileInputRef = useRef(null);

  useHotkeys('ctrl+enter, cmd+enter', () => {
    handleSubmit();
  }, { enableOnTags: ['TEXTAREA'] });

  const handleSubmit = () => {
    onSubmit(content, {
      theme: selectedTheme,
      enhance: enhanceWithAI
    });
  };

  const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setContent(e.target.result);
      };
      reader.readAsText(file);
    }
  };

  const loadSampleContent = () => {
    setContent(`# Sample Business Presentation

## Our Company Vision
- Innovation in technology
- Customer-first approach
- Sustainable growth

---

# Market Analysis

## Current Trends
- Digital transformation accelerating
- Remote work becoming standard
- AI integration in business processes

## Opportunities
- Emerging markets expansion
- Product diversification
- Strategic partnerships

---

# Our Solution

## Key Features
\`\`\`
✓ Scalable architecture
✓ Real-time analytics  
✓ Secure data handling
✓ Cross-platform support
\`\`\`

## Benefits
- **Performance**: 50% faster processing
- **Security**: Enterprise-grade protection
- **Usability**: Intuitive interface design

---

# Next Steps

## Implementation Plan
1. **Phase 1**: Core system deployment
2. **Phase 2**: Feature enhancement
3. **Phase 3**: Market expansion

## Timeline
- Q1: Development completion
- Q2: Beta testing phase
- Q3: Full market launch

**Thank you for your attention!**`);
  };

  return (
    <div className="card">
      <h2>📝 Markdown Editor</h2>
      
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={loadSampleContent}
            className="btn btn-secondary btn-small"
            disabled={isLoading}
          >
            📋 Load Sample
          </button>
          
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-secondary btn-small"
            disabled={isLoading}
          >
            📁 Upload .md File
          </button>
          
          <button
            type="button"
            onClick={() => setContent('')}
            className="btn btn-secondary btn-small"
            disabled={isLoading}
          >
            🗑️ Clear
          </button>
        </div>
        
        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.txt"
          onChange={handleFileUpload}
          style={{ display: 'none' }}
        />
      </div>

      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Enter your Markdown content here... Use --- to separate slides"
        rows="15"
        disabled={isLoading}
        style={{
          width: '100%',
          maxWidth: '100%',
          padding: '15px',
          border: '2px solid #e1e8ed',
          borderRadius: '8px',
          fontSize: '14px',
          fontFamily: 'Monaco, Menlo, monospace',
          resize: 'vertical',
          marginBottom: '20px',
          backgroundColor: isLoading ? '#f8f9fa' : 'white',
          boxSizing: 'border-box',
          overflowWrap: 'break-word',
          wordWrap: 'break-word'
        }}
      />

      <div style={{ marginBottom: '20px' }}>
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>
            Theme:
          </label>
          <select
            value={selectedTheme}
            onChange={(e) => setSelectedTheme(e.target.value)}
            disabled={isLoading}
            style={{
              padding: '8px 12px',
              border: '2px solid #e1e8ed',
              borderRadius: '6px',
              fontSize: '14px',
              backgroundColor: 'white'
            }}
          >
            <option value="default">Default</option>
            <option value="dark">Dark</option>
            <option value="blue">Blue</option>
            <option value="green">Green</option>
          </select>
        </div>

        {aiAvailable && (
          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={enhanceWithAI}
                onChange={(e) => setEnhanceWithAI(e.target.checked)}
                disabled={isLoading}
                style={{ marginRight: '8px' }}
              />
              <span>✨ Enhance with AI</span>
            </label>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
        <button
          onClick={handleSubmit}
          disabled={isLoading || !content.trim()}
          className="btn"
          style={{ minWidth: '150px' }}
        >
          {isLoading ? (
            <>
              <div className="spinner" style={{ width: '16px', height: '16px', margin: 0, marginRight: '8px' }}></div>
              Generating...
            </>
          ) : (
            '🚀 Generate Slides'
          )}
        </button>
        
        <small style={{ color: '#666' }}>
          Press Ctrl+Enter to generate
        </small>
      </div>

      {error && (
        <div className="error-message" style={{ marginTop: '15px' }}>
          {error}
        </div>
      )}

      <div style={{ marginTop: '20px', fontSize: '12px', color: '#666' }}>
        <p><strong>Tips:</strong></p>
        <ul style={{ marginLeft: '20px', marginTop: '5px' }}>
          <li>Use <code>---</code> to separate slides</li>
          <li>Start with <code>#</code> for slide titles</li>
          <li>Use <code>```</code> for code blocks</li>
          <li>Include bullet points with <code>-</code> or <code>*</code></li>
        </ul>
      </div>
    </div>
  );
};

export default MarkdownEditor;