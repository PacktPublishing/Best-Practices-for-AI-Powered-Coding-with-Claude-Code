const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

const slideGenerator = require('../services/slideGenerator');
const exportService = require('../services/exportService');
const aiService = require('../services/aiService');
const { validateMarkdown, sanitizeInput } = require('../middleware/validation');
const usageTracker = require('../services/usageTracker');

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/markdown' || 
        file.originalname.toLowerCase().endsWith('.md') ||
        file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Only Markdown (.md) files are allowed'));
    }
  }
});

router.post('/generate', validateMarkdown, async (req, res) => {
  const start = Date.now();
  try {
    let { content, theme, enhance } = req.body;

    content = sanitizeInput(content);

    const result = await slideGenerator.generateSlides(content, { theme, enhance });

    usageTracker.track('generate', {
      durationMs: Date.now() - start,
      slideCount: result.slides ? result.slides.length : 0,
      theme: theme || 'default',
      enhanced: !!enhance,
      contentSize: content.length
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    usageTracker.track('generate', { durationMs: Date.now() - start, error: true });
    console.error('Slide generation error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.post('/upload', upload.single('file'), async (req, res) => {
  const start = Date.now();
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const content = await fs.readFile(req.file.path, 'utf8');
    const sanitizedContent = sanitizeInput(content);

    await fs.unlink(req.file.path);

    const { theme = 'default', enhance = false } = req.body;
    const result = await slideGenerator.generateSlides(sanitizedContent, { theme, enhance });

    usageTracker.track('upload', {
      durationMs: Date.now() - start,
      slideCount: result.slides ? result.slides.length : 0,
      theme: theme || 'default',
      enhanced: !!enhance,
      fileSize: req.file.size
    });

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    usageTracker.track('upload', { durationMs: Date.now() - start, error: true });
    console.error('File upload error:', error);

    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Failed to cleanup uploaded file:', unlinkError);
      }
    }

    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.post('/enhance/:slideId', async (req, res) => {
  const start = Date.now();
  try {
    const { slideId } = req.params;
    let { content, type } = req.body;

    if (!content) {
      return res.status(400).json({
        success: false,
        error: 'Content is required'
      });
    }

    content = sanitizeInput(content);

    const enhancedSlide = await slideGenerator.enhanceSlide(
      parseInt(slideId),
      content,
      type || 'content'
    );

    usageTracker.track('enhance', {
      durationMs: Date.now() - start,
      slideType: type || 'content',
      aiProvider: aiService.getCurrentProvider()
    });

    res.json({
      success: true,
      data: enhancedSlide
    });
  } catch (error) {
    usageTracker.track('enhance', { durationMs: Date.now() - start, error: true });
    console.error('Slide enhancement error:', error);
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.get('/themes', (req, res) => {
  try {
    const themes = slideGenerator.getAvailableThemes();
    res.json({
      success: true,
      data: themes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get themes'
    });
  }
});

router.post('/export/:format', async (req, res) => {
  const start = Date.now();
  try {
    const { format } = req.params;
    const { slides, theme, metadata } = req.body;

    if (!slides || !Array.isArray(slides)) {
      return res.status(400).json({
        success: false,
        error: 'Slides data is required'
      });
    }

    let result;

    switch (format.toLowerCase()) {
      case 'pdf':
        result = await exportService.exportToPDF(slides, theme);
        break;
      case 'html':
        result = await exportService.exportToHTML(slides, theme);
        break;
      case 'markdown':
        result = await exportService.exportToMarkdown(slides);
        break;
      case 'json':
        result = await exportService.exportToJSON({ slides, theme, metadata });
        break;
      default:
        return res.status(400).json({
          success: false,
          error: `Unsupported format: ${format}. Supported formats: pdf, html, markdown, json`
        });
    }

    usageTracker.track('export', {
      durationMs: Date.now() - start,
      format: format.toLowerCase(),
      slideCount: slides.length,
      fileSize: result.size
    });

    res.json({
      success: true,
      data: {
        ...result,
        format: format.toLowerCase(),
        formattedSize: exportService.formatFileSize(result.size)
      }
    });
  } catch (error) {
    usageTracker.track('export', { durationMs: Date.now() - start, error: true });
    console.error('Export error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

router.get('/ai/status', async (req, res) => {
  try {
    const providers = await aiService.getAvailableProviders();
    res.json({
      success: true,
      data: {
        available: aiService.isAvailable(),
        currentProvider: aiService.getCurrentProvider(),
        providers: providers,
        message: aiService.isAvailable() 
          ? `AI enhancement is available using ${aiService.getCurrentProvider().toUpperCase()}` 
          : 'No AI service available'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get AI status'
    });
  }
});

router.post('/ai/provider', (req, res) => {
  try {
    const { provider } = req.body;

    if (!provider) {
      return res.status(400).json({
        success: false,
        error: 'Provider is required'
      });
    }

    aiService.setProvider(provider);

    usageTracker.track('providerSwitch', { provider });

    res.json({
      success: true,
      data: {
        provider: aiService.getCurrentProvider(),
        message: `AI provider set to ${provider.toUpperCase()}`
      }
    });
  } catch (error) {
    usageTracker.track('providerSwitch', { error: true });
    res.status(400).json({
      success: false,
      error: error.message
    });
  }
});

router.post('/ai/speaker-notes', async (req, res) => {
  const start = Date.now();
  try {
    const { slideContent, slideTitle } = req.body;

    if (!slideContent) {
      return res.status(400).json({
        success: false,
        error: 'Slide content is required'
      });
    }

    const speakerNotes = await aiService.generateSpeakerNotes(slideContent, slideTitle);

    usageTracker.track('speakerNotes', {
      durationMs: Date.now() - start,
      aiProvider: aiService.getCurrentProvider()
    });

    res.json({
      success: true,
      data: {
        speakerNotes,
        provider: aiService.getCurrentProvider()
      }
    });
  } catch (error) {
    usageTracker.track('speakerNotes', { durationMs: Date.now() - start, error: true });
    console.error('Speaker notes generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

router.get('/usage', (req, res) => {
  try {
    const data = usageTracker.getData();
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get usage data' });
  }
});

router.get('/exports', async (req, res) => {
  try {
    const supportedFormats = exportService.getSupportedFormats();
    res.json({
      success: true,
      data: {
        supportedFormats,
        maxFileSize: '10MB',
        cleanupInterval: '24 hours'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get export information'
    });
  }
});

module.exports = router;