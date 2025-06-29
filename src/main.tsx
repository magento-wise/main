
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

console.log('🚀 Starting application...');

try {
  const rootElement = document.getElementById("root");
  
  if (!rootElement) {
    throw new Error('Root element not found');
  }
  
  console.log('🚀 Root element found, creating React root...');
  const root = createRoot(rootElement);
  
  console.log('🚀 Rendering App component...');
  root.render(<App />);
  
  console.log('🚀 App component rendered successfully');
} catch (error) {
  console.error('🔥 Critical error during app initialization:', error);
  
  // Show error in DOM if React fails to load
  const rootElement = document.getElementById("root");
  if (rootElement) {
    rootElement.innerHTML = `
      <div style="
        min-height: 100vh; 
        background: linear-gradient(to bottom right, #1a1a2e, #16213e, #0f3460);
        display: flex; 
        align-items: center; 
        justify-content: center;
        color: white;
        font-family: system-ui;
        padding: 20px;
      ">
        <div style="text-align: center; max-width: 600px;">
          <h1 style="color: #ef4444; margin-bottom: 20px;">Application Failed to Start</h1>
          <p style="margin-bottom: 20px;">There was a critical error initializing the application:</p>
          <pre style="
            background: rgba(0,0,0,0.3); 
            padding: 15px; 
            border-radius: 8px; 
            text-align: left;
            overflow: auto;
            font-size: 14px;
            border: 1px solid #ef4444;
          ">${error.message}\n\n${error.stack || ''}</pre>
          <button onclick="window.location.reload()" style="
            margin-top: 20px;
            padding: 10px 20px;
            background: #3b82f6;
            color: white;
            border: none;
            border-radius: 6px;
            cursor: pointer;
            font-size: 16px;
          ">Reload Page</button>
        </div>
      </div>
    `;
  }
  
  throw error;
}
