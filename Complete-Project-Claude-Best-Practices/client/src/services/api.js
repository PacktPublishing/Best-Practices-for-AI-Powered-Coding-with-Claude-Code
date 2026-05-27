import axios from 'axios';

const API_BASE_URL = process.env.NODE_ENV === 'production' 
  ? '/api' 
  : 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error);
    
    if (error.response?.data?.error) {
      throw new Error(error.response.data.error);
    } else if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout. Please try again.');
    } else if (error.message === 'Network Error') {
      throw new Error('Network error. Please check your connection.');
    } else {
      throw new Error(error.message || 'An unexpected error occurred');
    }
  }
);

export const slidesAPI = {
  generateSlides: async (content, options = {}) => {
    const response = await api.post('/slides/generate', {
      content,
      theme: options.theme || 'default',
      enhance: options.enhance || false
    });
    return response.data;
  },

  uploadFile: async (file, options = {}) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('theme', options.theme || 'default');
    formData.append('enhance', options.enhance || false);

    const response = await api.post('/slides/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  enhanceSlide: async (slideId, content, type = 'content') => {
    const response = await api.post(`/slides/enhance/${slideId}`, {
      content,
      type
    });
    return response.data;
  },

  getThemes: async () => {
    const response = await api.get('/slides/themes');
    return response.data;
  },

  exportSlides: async (slides, format, theme, metadata = {}) => {
    const response = await api.post(`/slides/export/${format}`, {
      slides,
      theme,
      metadata
    });
    return response.data;
  },

  getAIStatus: async () => {
    const response = await api.get('/slides/ai/status');
    return response.data;
  },

  setAIProvider: async (provider) => {
    const response = await api.post('/slides/ai/provider', { provider });
    return response.data;
  },

  generateSpeakerNotes: async (slideContent, slideTitle) => {
    const response = await api.post('/slides/ai/speaker-notes', { 
      slideContent, 
      slideTitle 
    });
    return response.data;
  },

  getExportInfo: async () => {
    const response = await api.get('/slides/exports');
    return response.data;
  },

  getUsageStats: async () => {
    const response = await api.get('/slides/usage');
    return response.data;
  }
};

export const healthCheck = async () => {
  try {
    const healthUrl = process.env.NODE_ENV === 'production' 
      ? '/health' 
      : 'http://localhost:3001/health';
    
    const response = await axios.get(healthUrl, { timeout: 10000 });
    return response.data;
  } catch (error) {
    throw new Error('Server is not responding');
  }
};

export default api;