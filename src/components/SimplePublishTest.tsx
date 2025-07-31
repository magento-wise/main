import React from 'react';
import { Rocket } from 'lucide-react';

export const SimplePublishTest = () => {
  const handleClick = () => {
    console.log('Simple publish button clicked!');
    alert('Publish button clicked! Check console for details.');
  };

  return (
    <div style={{ 
      padding: '20px', 
      margin: '20px', 
      border: '2px solid #333', 
      borderRadius: '8px',
      backgroundColor: '#1a1a1a',
      color: 'white'
    }}>
      <h3>Simple Publish Test</h3>
      <p>Click the button below to test if the click handler works:</p>
      <button 
        onClick={handleClick}
        style={{
          padding: '10px 20px',
          backgroundColor: '#007bff',
          color: 'white',
          border: 'none',
          borderRadius: '4px',
          cursor: 'pointer',
          fontSize: '16px'
        }}
      >
        Test Publish Button
      </button>
      <p style={{ fontSize: '12px', marginTop: '10px', color: '#ccc' }}>
        If you see an alert and console log, the button is working.
      </p>
    </div>
  );
}; 