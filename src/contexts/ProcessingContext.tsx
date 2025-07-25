import React, { createContext, useContext, ReactNode } from 'react';
import { useProcessingArticles } from '@/hooks/useProcessingArticles';

interface ProcessingArticle {
  id: string;
  title: string;
  previewId: string;
  customerId: string;
  timestamp: number;
}

interface ProcessingContextType {
  processingArticles: ProcessingArticle[];
  addProcessingArticle: (id: string, title: string, previewId: string, customerId: string) => void;
  removeProcessingArticle: (id: string) => void;
}

const ProcessingContext = createContext<ProcessingContextType | undefined>(undefined);

export const useProcessingContext = () => {
  const context = useContext(ProcessingContext);
  if (!context) {
    throw new Error('useProcessingContext must be used within a ProcessingProvider');
  }
  return context;
};

interface ProcessingProviderProps {
  children: ReactNode;
}

export const ProcessingProvider: React.FC<ProcessingProviderProps> = ({ children }) => {
  const processingHook = useProcessingArticles();

  return (
    <ProcessingContext.Provider value={processingHook}>
      {children}
    </ProcessingContext.Provider>
  );
};