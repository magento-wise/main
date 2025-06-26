
import React from 'react';

const ClaudePromptHelp = () => {
  return (
    <div className="text-xs text-gray-400 bg-slate-800/50 p-3 rounded">
      <strong>How it works:</strong> This prompt is used when users click the "Enhance with Claude" button on articles. 
      The template variables are automatically replaced with actual values from the customer's strategy settings and article content.
    </div>
  );
};

export default ClaudePromptHelp;
