import React, { useState, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Eye, EyeOff, Code } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface DevElementToggleProps {
  className?: string;
}

const DevElementToggle: React.FC<DevElementToggleProps> = ({ className }) => {
  const { user } = useAuth();
  const [isEnabled, setIsEnabled] = useState(false);
  const [isAltPressed, setIsAltPressed] = useState(false);

  // Only show for yacov@ygl.co.il
  if (!user || user.email !== 'yacov@ygl.co.il') {
    return null;
  }

  useEffect(() => {
    // Load saved state from localStorage
    const savedState = localStorage.getItem('dev-element-toggle');
    if (savedState) {
      setIsEnabled(JSON.parse(savedState));
    }

    // Handle Alt key for temporary reveal
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        setIsAltPressed(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Alt') {
        setIsAltPressed(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  useEffect(() => {
    // Save state to localStorage
    localStorage.setItem('dev-element-toggle', JSON.stringify(isEnabled));
    
    // Apply or remove dev element labels
    applyDevElementLabels(isEnabled || isAltPressed);
  }, [isEnabled, isAltPressed]);

  const applyDevElementLabels = (show: boolean) => {
    const elements = document.querySelectorAll('[data-dev-id]');
    
    elements.forEach((element) => {
      const devId = element.getAttribute('data-dev-id');
      if (!devId) return;

      // Remove existing label if any
      const existingLabel = element.querySelector('.dev-element-label');
      if (existingLabel) {
        existingLabel.remove();
      }

      if (show) {
        // Create and add new label
        const label = document.createElement('div');
        label.className = 'dev-element-label';
        label.innerHTML = `
          <div style="
            position: absolute;
            top: 2px;
            left: 2px;
            background: rgba(0, 0, 0, 0.8);
            color: #00ff00;
            font-family: 'Courier New', monospace;
            font-size: 10px;
            padding: 2px 4px;
            border-radius: 3px;
            z-index: 9999;
            pointer-events: none;
            white-space: nowrap;
            max-width: 200px;
            overflow: hidden;
            text-overflow: ellipsis;
            border: 1px solid rgba(0, 255, 0, 0.5);
          ">
            ${devId}
          </div>
        `;
        
        // Ensure parent has relative positioning
        const computedStyle = window.getComputedStyle(element);
        if (computedStyle.position === 'static') {
          (element as HTMLElement).style.position = 'relative';
        }
        
        element.appendChild(label);
      }
    });
  };

  const handleToggle = (checked: boolean) => {
    setIsEnabled(checked);
  };

  return (
    <div className={`flex items-center space-x-2 p-2 bg-gray-900/50 border border-gray-700 rounded-lg ${className}`}>
      <Code className="w-4 h-4 text-green-400" />
      <div className="flex items-center space-x-2">
        <Switch
          id="dev-element-toggle"
          checked={isEnabled}
          onCheckedChange={handleToggle}
        />
        <Label htmlFor="dev-element-toggle" className="text-sm text-gray-300">
          Dev Element Labels
        </Label>
      </div>
      <Badge variant="outline" className="text-xs bg-green-900/20 text-green-400 border-green-500/30">
        {isEnabled ? 'ON' : 'OFF'}
      </Badge>
      {isAltPressed && (
        <Badge variant="outline" className="text-xs bg-blue-900/20 text-blue-400 border-blue-500/30">
          Alt: TEMP
        </Badge>
      )}
    </div>
  );
};

export default DevElementToggle; 