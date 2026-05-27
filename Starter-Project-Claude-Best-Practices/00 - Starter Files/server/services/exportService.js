const fs = require('fs').promises;
const path = require('path');
const puppeteer = require('puppeteer');
const slideGenerator = require('./slideGenerator');

class ExportService {
  constructor() {
    this.exportsDir = path.join(__dirname, '../../exports');
    this.ensureExportsDir();
  }

  async ensureExportsDir() {
    try {
      await fs.access(this.exportsDir);
    } catch {
      await fs.mkdir(this.exportsDir, { recursive: true });
    }
  }

  async exportToPDF(slides, theme = 'default', options = {}) {
    let browser;
    try {
      const html = slideGenerator.generatePDFHTML(slides, theme);
      const filename = `presentation-${Date.now()}.pdf`;
      const filepath = path.join(this.exportsDir, filename);

      browser = await puppeteer.launch({ 
        headless: 'new',
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });
      
      const pdfOptions = {
        path: filepath,
        format: 'A4',
        landscape: true,
        printBackground: true,
        margin: {
          top: '20mm',
          right: '20mm',
          bottom: '20mm',
          left: '20mm'
        },
        ...options
      };

      await page.pdf(pdfOptions);
      
      return {
        filename,
        filepath,
        downloadUrl: `/exports/${filename}`,
        size: await this.getFileSize(filepath)
      };
    } catch (error) {
      throw new Error(`PDF export failed: ${error.message}`);
    } finally {
      if (browser) {
        await browser.close();
      }
    }
  }

  async exportToHTML(slides, theme = 'default') {
    try {
      const html = slideGenerator.generatePresentationHTML(slides, theme);
      const filename = `presentation-${Date.now()}.html`;
      const filepath = path.join(this.exportsDir, filename);

      await fs.writeFile(filepath, html, 'utf8');
      
      return {
        filename,
        filepath,
        downloadUrl: `/exports/${filename}`,
        size: await this.getFileSize(filepath)
      };
    } catch (error) {
      throw new Error(`HTML export failed: ${error.message}`);
    }
  }

  async exportToMarkdown(slides) {
    try {
      const markdown = slides
        .map(slide => slide.markdown)
        .join('\n\n---\n\n');
      
      const filename = `presentation-${Date.now()}.md`;
      const filepath = path.join(this.exportsDir, filename);

      await fs.writeFile(filepath, markdown, 'utf8');
      
      return {
        filename,
        filepath,
        downloadUrl: `/exports/${filename}`,
        size: await this.getFileSize(filepath)
      };
    } catch (error) {
      throw new Error(`Markdown export failed: ${error.message}`);
    }
  }

  async exportToJSON(presentationData) {
    try {
      const filename = `presentation-${Date.now()}.json`;
      const filepath = path.join(this.exportsDir, filename);

      const jsonData = {
        ...presentationData,
        exportedAt: new Date().toISOString(),
        version: '1.0'
      };

      await fs.writeFile(filepath, JSON.stringify(jsonData, null, 2), 'utf8');
      
      return {
        filename,
        filepath,
        downloadUrl: `/exports/${filename}`,
        size: await this.getFileSize(filepath)
      };
    } catch (error) {
      throw new Error(`JSON export failed: ${error.message}`);
    }
  }

  async getFileSize(filepath) {
    try {
      const stats = await fs.stat(filepath);
      return stats.size;
    } catch {
      return 0;
    }
  }

  async cleanupOldFiles(maxAge = 24 * 60 * 60 * 1000) { // 24 hours
    try {
      const files = await fs.readdir(this.exportsDir);
      const now = Date.now();

      for (const file of files) {
        const filepath = path.join(this.exportsDir, file);
        const stats = await fs.stat(filepath);
        
        if (now - stats.mtime.getTime() > maxAge) {
          await fs.unlink(filepath);
          console.log(`Cleaned up old export file: ${file}`);
        }
      }
    } catch (error) {
      console.error('Cleanup failed:', error);
    }
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  getSupportedFormats() {
    return ['pdf', 'html', 'markdown', 'json'];
  }
}

module.exports = new ExportService();