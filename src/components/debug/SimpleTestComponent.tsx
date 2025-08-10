import React from 'react';

const SimpleTestComponent: React.FC = () => {
  return (
    <div style={{
      position: 'fixed',
      top: '50px',
      left: '50%',
      transform: 'translateX(-50%)',
      backgroundColor: 'lime',
      color: 'black',
      padding: '10px',
      zIndex: 10001,
      fontSize: '18px',
      fontWeight: 'bold',
      border: '2px solid black',
      borderRadius: '5px',
      textAlign: 'center'
    }}>
      🟢 SIMPLE TEST COMPONENT IS RENDERING! 🟢
    </div>
  );
};

export default SimpleTestComponent;
