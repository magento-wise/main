import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'

console.log('main.tsx: Starting app...');

// Wait for DOM to be ready
const initializeApp = () => {
  try {
    const rootElement = document.getElementById("root");
    if (!rootElement) {
      console.error('main.tsx: Root element not found!');
      throw new Error('Root element not found');
    }
    
    console.log('main.tsx: Root element found, creating React root...');
    const root = createRoot(rootElement);
    
    console.log('main.tsx: Rendering App component...');
    root.render(<App />);
    
    console.log('main.tsx: App rendered successfully');
  } catch (error) {
    console.error('main.tsx: Fatal error during startup:', error);
    
    // Show basic error message on screen
    const rootElement = document.getElementById("root");
    if (rootElement) {
      rootElement.innerHTML = `
        <div style="padding: 20px; color: red; font-family: monospace;">
          <h2>Application Error</h2>
          <p>Failed to start the application. Check console for details.</p>
          <pre>${error}</pre>
        </div>
      `;
    }
  }
};

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}
