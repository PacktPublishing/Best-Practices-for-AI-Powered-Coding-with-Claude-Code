const OpenAI = require('openai');
const axios = require('axios');

class AIService {
  constructor() {
    // Initialize OpenAI
    if (!process.env.OPENAI_API_KEY) {
      console.warn('OpenAI API key not found. OpenAI features will be disabled.');
      this.openai = null;
    } else {
      this.openai = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      });
    }

    // Initialize Ollama
    this.ollamaUrl = process.env.OLLAMA_URL || 'http://localhost:11434';
    this.ollamaModel = process.env.OLLAMA_MODEL || 'gemma3:4b';
    
    // Default provider
    this.currentProvider = 'openai'; // 'openai' or 'ollama'
  }

  setProvider(provider) {
    if (provider === 'openai' || provider === 'ollama') {
      this.currentProvider = provider;
    } else {
      throw new Error('Invalid AI provider. Use "openai" or "ollama"');
    }
  }

  getCurrentProvider() {
    return this.currentProvider;
  }

  async testOllamaConnection() {
    try {
      const response = await axios.get(`${this.ollamaUrl}/api/tags`, { timeout: 5000 });
      return response.status === 200;
    } catch (error) {
      console.warn('Ollama connection test failed:', error.message);
      return false;
    }
  }

  async callOllama(prompt, systemMessage = '') {
    try {
      // Combine system message and prompt more effectively
      const fullPrompt = systemMessage ? 
        `${systemMessage}\n\nTask: ${prompt}` : 
        prompt;

      const response = await axios.post(`${this.ollamaUrl}/api/generate`, {
        model: this.ollamaModel,
        prompt: fullPrompt,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9,
          top_k: 40,
          num_predict: 800,
          repeat_penalty: 1.1
        }
      }, { 
        timeout: 120000, // Increased to 2 minutes
        headers: {
          'Content-Type': 'application/json'
        }
      });

      return response.data.response.trim();
    } catch (error) {
      console.error('Ollama API error:', error.message);
      if (error.code === 'ECONNABORTED') {
        throw new Error('Ollama request timed out. The model may be loading or the request is too complex.');
      }
      throw new Error(`Failed to get response from Ollama: ${error.message}`);
    }
  }

  async enhanceSlideContent(slideContent, slideType = 'content') {
    if (this.currentProvider === 'openai' && !this.openai) {
      throw new Error('OpenAI is not available. Please configure OpenAI API key or switch to Ollama.');
    }

    try {
      const prompt = this.buildPrompt(slideContent, slideType);
      const systemMessage = 'You are a presentation expert. Enhance slide content for clarity and engagement.';

      if (this.currentProvider === 'openai') {
        const completion = await this.openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: systemMessage },
            { role: 'user', content: prompt }
          ],
          max_tokens: 1000,
          temperature: 0.7,
        });
        return completion.choices[0].message.content.trim();
      } else {
        return await this.callOllama(prompt, systemMessage);
      }
    } catch (error) {
      console.error('AI enhancement error:', error);
      throw new Error(`Failed to enhance content with ${this.currentProvider.toUpperCase()}`);
    }
  }

  buildPrompt(content, slideType) {
    const basePrompt = `Enhance this ${slideType} slide content. Keep markdown format but improve clarity and engagement:\n\n${content}\n\n`;

    switch (slideType) {
      case 'title':
        return basePrompt + 'Make the title compelling and subtitle informative.';
      case 'code':
        return basePrompt + 'Add clear explanations and improve code comments.';
      case 'image':
        return basePrompt + 'Enhance descriptions and captions.';
      default:
        return basePrompt + 'Improve structure and clarity for better presentation.';
    }
  }

  async generateSlideFromTopic(topic, slideType = 'content') {
    if (this.currentProvider === 'openai' && !this.openai) {
      throw new Error('OpenAI is not available. Please configure OpenAI API key or switch to Ollama.');
    }

    try {
      const prompt = `Create a ${slideType} slide about "${topic}" in markdown format. Include headers, bullet points, and formatting.`;
      const systemMessage = 'You are a presentation expert. Create well-structured slide content in markdown.';

      if (this.currentProvider === 'openai') {
        const completion = await this.openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: systemMessage },
            { role: 'user', content: prompt }
          ],
          max_tokens: 800,
          temperature: 0.7,
        });
        return completion.choices[0].message.content.trim();
      } else {
        return await this.callOllama(prompt, systemMessage);
      }
    } catch (error) {
      console.error('AI generation error:', error);
      throw new Error(`Failed to generate slide content with ${this.currentProvider.toUpperCase()}`);
    }
  }

  async generateSpeakerNotes(slideContent, slideTitle = '') {
    if (this.currentProvider === 'openai' && !this.openai) {
      throw new Error('OpenAI is not available. Please configure OpenAI API key or switch to Ollama.');
    }

    try {
      const prompt = `Generate speaker notes for this slide:

Title: ${slideTitle}
Content: ${slideContent}

Please provide:
1. Brief speaker notes (2-3 bullet points) that help present this slide effectively
2. One thought-provoking rhetorical question to engage the audience

Format the response as:
**Speaker Notes:**
- [note 1]
- [note 2]
- [note 3]

**Rhetorical Question:**
[question]`;

      const systemMessage = 'You are a presentation coach. Create concise speaker notes and one engaging rhetorical question.';

      if (this.currentProvider === 'openai') {
        const completion = await this.openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            { role: 'system', content: systemMessage },
            { role: 'user', content: prompt }
          ],
          max_tokens: 400,
          temperature: 0.7,
        });
        return completion.choices[0].message.content.trim();
      } else {
        return await this.callOllama(prompt, systemMessage);
      }
    } catch (error) {
      console.error('Speaker notes generation error:', error);
      throw new Error(`Failed to generate speaker notes with ${this.currentProvider.toUpperCase()}`);
    }
  }

  async getAvailableProviders() {
    const providers = {
      openai: {
        available: this.openai !== null,
        name: 'OpenAI GPT-4o'
      },
      ollama: {
        available: await this.testOllamaConnection(),
        name: 'Ollama (Local)',
        model: this.ollamaModel
      }
    };
    return providers;
  }

  isAvailable() {
    if (this.currentProvider === 'openai') {
      return this.openai !== null;
    } else {
      return true; // We'll test connection when needed
    }
  }
}

module.exports = new AIService();