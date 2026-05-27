import { useState, useEffect, useCallback } from 'react';
import { slidesAPI } from '../services/api';

export const useSlides = () => {
  const [slides, setSlides] = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [theme, setTheme] = useState('default');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [aiAvailable, setAiAvailable] = useState(false);

  useEffect(() => {
    const checkAIStatus = async () => {
      try {
        const response = await slidesAPI.getAIStatus();
        setAiAvailable(response.data.available);
      } catch (error) {
        console.warn('Could not check AI status:', error);
        setAiAvailable(false);
      }
    };

    checkAIStatus();
  }, []);

  const generateSlides = useCallback(async (content, options = {}) => {
    if (!content.trim()) {
      setError('Please enter some markdown content');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await slidesAPI.generateSlides(content, {
        theme: options.theme || theme,
        enhance: options.enhance || false
      });

      if (response.success) {
        setSlides(response.data.slides);
        setTheme(options.theme || theme);
        setCurrentSlide(0);
      } else {
        throw new Error(response.error || 'Failed to generate slides');
      }
    } catch (error) {
      console.error('Slide generation error:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  }, [theme]);

  const uploadFile = useCallback(async (file, options = {}) => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await slidesAPI.uploadFile(file, {
        theme: options.theme || theme,
        enhance: options.enhance || false
      });

      if (response.success) {
        setSlides(response.data.slides);
        setTheme(options.theme || theme);
        setCurrentSlide(0);
      } else {
        throw new Error(response.error || 'Failed to process file');
      }
    } catch (error) {
      console.error('File upload error:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  }, [theme]);

  const enhanceSlide = useCallback(async (slideId, content, type) => {
    if (!aiAvailable) {
      setError('AI enhancement is not available');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await slidesAPI.enhanceSlide(slideId, content, type);

      if (response.success) {
        setSlides(prevSlides => 
          prevSlides.map(slide => 
            slide.id === slideId ? response.data : slide
          )
        );
      } else {
        throw new Error(response.error || 'Failed to enhance slide');
      }
    } catch (error) {
      console.error('Slide enhancement error:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  }, [aiAvailable]);

  const nextSlide = useCallback(() => {
    setCurrentSlide(prev => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide(prev => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goToSlide = useCallback((index) => {
    if (index >= 0 && index < slides.length) {
      setCurrentSlide(index);
    }
  }, [slides.length]);

  const updateTheme = useCallback((newTheme) => {
    setTheme(newTheme);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    slides,
    currentSlide,
    theme,
    isLoading,
    error,
    aiAvailable,
    generateSlides,
    uploadFile,
    enhanceSlide,
    setTheme: updateTheme,
    nextSlide,
    prevSlide,
    goToSlide,
    clearError
  };
};