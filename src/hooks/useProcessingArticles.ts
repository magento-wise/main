import { useState, useEffect, useCallback } from 'react';

interface ProcessingArticle {
  id: string;
  title: string;
  previewId: string;
  customerId: string;
  timestamp: number;
}

export function useProcessingArticles() {
  const [processingArticles, setProcessingArticles] = useState<ProcessingArticle[]>([]);

  // Add article to processing list
  const addProcessingArticle = useCallback((id: string, title: string, previewId: string, customerId: string) => {
    const processingArticle: ProcessingArticle = {
      id,
      title,
      previewId,
      customerId,
      timestamp: Date.now()
    };
    
    setProcessingArticles(prev => [processingArticle, ...prev]);
  }, []);

  // Remove article from processing list
  const removeProcessingArticle = useCallback((id: string) => {
    setProcessingArticles(prev => prev.filter(article => article.id !== id));
  }, []);

  // Auto-remove articles after 6 seconds (max timeout)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      setProcessingArticles(prev => 
        prev.filter(article => now - article.timestamp < 6000)
      );
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return {
    processingArticles,
    addProcessingArticle,
    removeProcessingArticle
  };
}