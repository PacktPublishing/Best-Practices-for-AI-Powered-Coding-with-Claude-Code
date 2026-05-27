const { marked } = require('marked');

class MarkdownParser {
  constructor() {
    this.setupRenderer();
  }

  setupRenderer() {
    const renderer = new marked.Renderer();
    
    renderer.heading = (text, level) => {
      const escapedText = text.toLowerCase().replace(/[^\w]+/g, '-');
      return `<h${level} id="${escapedText}" class="slide-heading level-${level}">${text}</h${level}>`;
    };

    renderer.paragraph = (text) => {
      return `<p class="slide-paragraph">${text}</p>`;
    };

    renderer.list = (body, ordered) => {
      const type = ordered ? 'ol' : 'ul';
      return `<${type} class="slide-list">${body}</${type}>`;
    };

    renderer.code = (code, language) => {
      const validLang = language && language.match(/^[a-zA-Z0-9-_]+$/);
      const className = validLang ? `language-${language}` : '';
      return `<pre class="slide-code"><code class="${className}">${this.escapeHtml(code)}</code></pre>`;
    };

    marked.setOptions({
      renderer: renderer,
      highlight: null,
      langPrefix: 'hljs language-',
      pedantic: false,
      gfm: true,
      breaks: false,
      sanitize: false,
      smartypants: false,
      xhtml: false
    });
  }

  escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }

  parseToSlides(markdown) {
    try {
      const slides = markdown
        .split(/\n---\n|\n--- \n/)
        .filter(slide => slide.trim().length > 0)
        .map((slide, index) => {
          const html = marked.parse(slide.trim());
          const title = this.extractTitle(slide);
          
          return {
            id: index + 1,
            content: html,
            markdown: slide.trim(),
            title: title || `Slide ${index + 1}`,
            type: this.determineSlideType(slide)
          };
        });

      return slides.length > 0 ? slides : [{
        id: 1,
        content: marked.parse(markdown),
        markdown: markdown,
        title: this.extractTitle(markdown) || 'Slide 1',
        type: this.determineSlideType(markdown)
      }];
    } catch (error) {
      throw new Error(`Failed to parse markdown: ${error.message}`);
    }
  }

  extractTitle(markdown) {
    const titleMatch = markdown.match(/^#\s+(.+)$/m);
    return titleMatch ? titleMatch[1].trim() : null;
  }

  determineSlideType(markdown) {
    if (markdown.match(/^#\s+/m)) return 'title';
    if (markdown.includes('```')) return 'code';
    if (markdown.includes('![')) return 'image';
    return 'content';
  }

  validateMarkdown(markdown) {
    if (!markdown || typeof markdown !== 'string') {
      throw new Error('Markdown content is required and must be a string');
    }

    if (markdown.length > 100000) {
      throw new Error('Markdown content is too large (max 100KB)');
    }

    return true;
  }
}

module.exports = new MarkdownParser();