const fs = require('fs');
const fsPromises = require('fs').promises;
const path = require('path');

class UsageTracker {
  constructor() {
    this.dataDir = path.join(__dirname, '../../data');
    this.dataFile = path.join(this.dataDir, 'usage.json');
    this.writeTimer = null;
    this.ensureDataDir();
    this.data = this.loadSync();
  }

  async ensureDataDir() {
    try {
      await fsPromises.access(this.dataDir);
    } catch {
      await fsPromises.mkdir(this.dataDir, { recursive: true });
    }
  }

  getDefaultData() {
    return {
      version: 1,
      startedAt: new Date().toISOString(),
      lastUpdatedAt: new Date().toISOString(),
      endpoints: {
        generate:       { count: 0, totalDurationMs: 0, errors: 0 },
        upload:         { count: 0, totalDurationMs: 0, errors: 0 },
        enhance:        { count: 0, totalDurationMs: 0, errors: 0 },
        export:         { count: 0, totalDurationMs: 0, errors: 0 },
        speakerNotes:   { count: 0, totalDurationMs: 0, errors: 0 },
        providerSwitch: { count: 0, totalDurationMs: 0, errors: 0 }
      },
      totals: {
        slidesGenerated: 0,
        aiEnhancements: 0,
        errors: 0
      },
      ai: {
        openai: { count: 0, errors: 0 },
        ollama: { count: 0, errors: 0 }
      },
      exports: { pdf: 0, html: 0, markdown: 0, json: 0 },
      themes: { default: 0, dark: 0, blue: 0, green: 0 }
    };
  }

  loadSync() {
    try {
      const raw = fs.readFileSync(this.dataFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed.version !== 1) {
        console.warn('Usage data version mismatch, starting fresh');
        return this.getDefaultData();
      }
      return parsed;
    } catch (err) {
      if (err.code !== 'ENOENT') {
        console.warn('Failed to load usage data, starting fresh:', err.message);
      }
      return this.getDefaultData();
    }
  }

  track(event, metadata = {}) {
    const endpoint = this.data.endpoints[event];
    if (!endpoint) return;

    endpoint.count++;
    if (metadata.durationMs) {
      endpoint.totalDurationMs += metadata.durationMs;
    }

    if (metadata.error) {
      endpoint.errors++;
      this.data.totals.errors++;
      this.data.lastUpdatedAt = new Date().toISOString();
      this.scheduleDiskWrite();
      return;
    }

    switch (event) {
      case 'generate':
      case 'upload':
        if (metadata.slideCount) {
          this.data.totals.slidesGenerated += metadata.slideCount;
        }
        if (metadata.theme && this.data.themes[metadata.theme] !== undefined) {
          this.data.themes[metadata.theme]++;
        }
        if (metadata.enhanced) {
          this.data.totals.aiEnhancements++;
        }
        break;

      case 'enhance':
      case 'speakerNotes': {
        const provider = metadata.aiProvider;
        if (provider && this.data.ai[provider]) {
          this.data.ai[provider].count++;
        }
        this.data.totals.aiEnhancements++;
        break;
      }

      case 'export': {
        const format = metadata.format;
        if (format && this.data.exports[format] !== undefined) {
          this.data.exports[format]++;
        }
        break;
      }
    }

    this.data.lastUpdatedAt = new Date().toISOString();
    this.scheduleDiskWrite();
  }

  scheduleDiskWrite() {
    if (this.writeTimer) {
      clearTimeout(this.writeTimer);
    }
    this.writeTimer = setTimeout(() => {
      this.writeToDisk();
    }, 5000);
  }

  async writeToDisk() {
    try {
      await this.ensureDataDir();
      await fsPromises.writeFile(this.dataFile, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('Failed to write usage data:', err.message);
    }
  }

  getData() {
    return JSON.parse(JSON.stringify(this.data));
  }

  async flush() {
    if (this.writeTimer) {
      clearTimeout(this.writeTimer);
      this.writeTimer = null;
    }
    await this.writeToDisk();
  }
}

module.exports = new UsageTracker();
