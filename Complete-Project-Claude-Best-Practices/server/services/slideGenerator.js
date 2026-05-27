const markdownParser = require('../utils/markdownParser');
const aiService = require('./aiService');

class SlideGenerator {
  constructor() {
    this.themes = {
      default: {
        name: 'Default',
        primaryColor: '#333',
        backgroundColor: '#fff',
        accentColor: '#007bff'
      },
      dark: {
        name: 'Dark',
        primaryColor: '#fff',
        backgroundColor: '#1a1a1a',
        accentColor: '#00d4aa'
      },
      blue: {
        name: 'Blue',
        primaryColor: '#fff',
        backgroundColor: '#1e3a8a',
        accentColor: '#60a5fa'
      },
      green: {
        name: 'Green',
        primaryColor: '#fff',
        backgroundColor: '#166534',
        accentColor: '#4ade80'
      }
    };
  }

  async generateSlides(markdown, options = {}) {
    try {
      const { theme = 'default', enhance = false } = options;
      
      markdownParser.validateMarkdown(markdown);
      
      let processedMarkdown = markdown;
      
      if (enhance && aiService.isAvailable()) {
        try {
          processedMarkdown = await aiService.enhanceSlideContent(markdown);
        } catch (error) {
          console.warn('AI enhancement failed, using original content:', error.message);
        }
      }

      const slides = markdownParser.parseToSlides(processedMarkdown);
      
      return {
        slides: slides,
        theme: this.themes[theme] || this.themes.default,
        metadata: {
          totalSlides: slides.length,
          generatedAt: new Date().toISOString(),
          enhanced: enhance && aiService.isAvailable()
        }
      };
    } catch (error) {
      throw new Error(`Slide generation failed: ${error.message}`);
    }
  }

  async enhanceSlide(slideId, slideContent, slideType) {
    try {
      if (!aiService.isAvailable()) {
        throw new Error('AI service is not available');
      }

      const enhancedContent = await aiService.enhanceSlideContent(slideContent, slideType);
      const slides = markdownParser.parseToSlides(enhancedContent);
      
      return slides[0] || {
        id: slideId,
        content: markdownParser.parseToSlides(enhancedContent)[0]?.content || enhancedContent,
        markdown: enhancedContent,
        title: `Enhanced Slide ${slideId}`,
        type: slideType
      };
    } catch (error) {
      throw new Error(`Slide enhancement failed: ${error.message}`);
    }
  }

  getAvailableThemes() {
    return Object.keys(this.themes).map(key => ({
      id: key,
      ...this.themes[key]
    }));
  }

  generateSlideHTML(slide, theme) {
    const themeData = this.themes[theme] || this.themes.default;
    
    return `
      <div class="slide slide-${slide.type}" data-slide-id="${slide.id}">
        <div class="slide-content">
          ${slide.content}
        </div>
      </div>
    `;
  }

  generatePresentationHTML(slides, theme = 'default') {
    const themeData = this.themes[theme] || this.themes.default;
    
    const slidesHTML = slides.map(slide => this.generateSlideHTML(slide, theme)).join('\n');
    
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Generated Slide Presentation</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background-color: ${themeData.backgroundColor};
            color: ${themeData.primaryColor};
            overflow: hidden;
        }
        
        .presentation-container {
            width: 100vw;
            height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .slide {
            width: 90%;
            max-width: 1000px;
            height: 80%;
            max-height: 700px;
            padding: 60px;
            display: none;
            flex-direction: column;
            justify-content: center;
            background: ${theme === 'default' ? '#fff' : themeData.backgroundColor};
            border-radius: 10px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            border: 2px solid ${themeData.accentColor};
        }
        
        .slide.active {
            display: flex;
        }
        
        .slide h1 {
            font-size: 3em;
            margin-bottom: 0.5em;
            color: ${themeData.accentColor};
            text-align: center;
        }
        
        .slide h2 {
            font-size: 2.2em;
            margin-bottom: 0.8em;
            color: ${themeData.accentColor};
            border-bottom: 2px solid ${themeData.accentColor};
            padding-bottom: 0.3em;
        }
        
        .slide h3 {
            font-size: 1.8em;
            margin-bottom: 0.6em;
            color: ${themeData.primaryColor};
        }
        
        .slide p {
            font-size: 1.3em;
            line-height: 1.6;
            margin-bottom: 1em;
        }
        
        .slide ul, .slide ol {
            font-size: 1.2em;
            line-height: 1.8;
            margin-left: 2em;
            margin-bottom: 1em;
        }
        
        .slide li {
            margin-bottom: 0.5em;
        }
        
        .slide pre {
            background: rgba(0,0,0,0.1);
            padding: 1.5em;
            border-radius: 8px;
            margin: 1em 0;
            overflow-x: auto;
            border-left: 4px solid ${themeData.accentColor};
        }
        
        .slide code {
            font-family: 'Courier New', monospace;
            font-size: 0.9em;
        }
        
        .controls {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 1000;
        }
        
        .btn {
            background: ${themeData.accentColor};
            color: white;
            border: none;
            padding: 10px 20px;
            margin: 0 5px;
            border-radius: 5px;
            cursor: pointer;
            font-size: 1em;
        }
        
        .btn:hover {
            opacity: 0.8;
        }
        
        .slide-counter {
            position: fixed;
            bottom: 20px;
            left: 20px;
            background: rgba(0,0,0,0.7);
            color: white;
            padding: 10px 15px;
            border-radius: 5px;
            font-size: 1em;
        }
    </style>
</head>
<body>
    <div class="presentation-container">
        ${slidesHTML}
    </div>
    
    <div class="controls">
        <button class="btn" onclick="prevSlide()">Previous</button>
        <button class="btn" onclick="nextSlide()">Next</button>
    </div>
    
    <div class="slide-counter">
        <span id="current-slide">1</span> / <span id="total-slides">${slides.length}</span>
    </div>
    
    <script>
        let currentSlide = 0;
        const slides = document.querySelectorAll('.slide');
        const totalSlides = slides.length;
        
        function showSlide(n) {
            slides.forEach(slide => slide.classList.remove('active'));
            currentSlide = (n + totalSlides) % totalSlides;
            slides[currentSlide].classList.add('active');
            document.getElementById('current-slide').textContent = currentSlide + 1;
        }
        
        function nextSlide() {
            showSlide(currentSlide + 1);
        }
        
        function prevSlide() {
            showSlide(currentSlide - 1);
        }
        
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === ' ') {
                nextSlide();
            } else if (e.key === 'ArrowLeft') {
                prevSlide();
            }
        });
        
        showSlide(0);
    </script>
</body>
</html>`;
  }

  generatePDFHTML(slides, theme = 'default') {
    const themeData = this.themes[theme] || this.themes.default;
    
    const slidesHTML = slides.map((slide, index) => `
      <div class="pdf-slide" ${index > 0 ? 'style="page-break-before: always;"' : ''}>
        <div class="slide-content">
          ${slide.content}
        </div>
      </div>
    `).join('\n');
    
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Generated Slide Presentation - PDF</title>
    <style>
        @page {
            size: A4 landscape;
            margin: 20mm;
        }
        
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background-color: ${themeData.backgroundColor};
            color: ${themeData.primaryColor};
            line-height: 1.4;
        }
        
        .pdf-slide {
            width: 100%;
            min-height: calc(100vh - 40mm);
            display: flex;
            flex-direction: column;
            justify-content: center;
            background: ${theme === 'default' ? '#fff' : themeData.backgroundColor};
            padding: 40px;
            border: 3px solid ${themeData.accentColor};
            border-radius: 12px;
        }
        
        .slide-content h1 {
            font-size: 2.5em;
            margin-bottom: 0.5em;
            color: ${themeData.accentColor};
            text-align: center;
        }
        
        .slide-content h2 {
            font-size: 1.8em;
            margin-bottom: 0.8em;
            color: ${themeData.accentColor};
            border-bottom: 2px solid ${themeData.accentColor};
            padding-bottom: 0.3em;
        }
        
        .slide-content h3 {
            font-size: 1.5em;
            margin-bottom: 0.6em;
            color: ${themeData.primaryColor};
        }
        
        .slide-content p {
            font-size: 1.1em;
            line-height: 1.6;
            margin-bottom: 1em;
        }
        
        .slide-content ul, .slide-content ol {
            font-size: 1em;
            line-height: 1.8;
            margin-left: 2em;
            margin-bottom: 1em;
        }
        
        .slide-content li {
            margin-bottom: 0.5em;
        }
        
        .slide-content pre {
            background: rgba(0,0,0,0.1);
            padding: 1.5em;
            border-radius: 8px;
            margin: 1em 0;
            overflow-x: auto;
            border-left: 4px solid ${themeData.accentColor};
        }
        
        .slide-content code {
            font-family: 'Courier New', monospace;
            font-size: 0.9em;
        }
        
        .slide-content strong {
            color: ${themeData.accentColor};
        }
    </style>
</head>
<body>
    ${slidesHTML}
</body>
</html>`;
  }
}

module.exports = new SlideGenerator();