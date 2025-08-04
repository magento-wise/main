import React, { useState, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Settings, Code } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const DeveloperModeToggle: React.FC = () => {
  const { user } = useAuth();
  const [isEnabled, setIsEnabled] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Only show for specific user
  const isAuthorizedUser = user?.email === 'yacov@ygl.co.il';

  useEffect(() => {
    if (!isAuthorizedUser) return;

    // Load saved state from localStorage
    const savedState = localStorage.getItem('developer-mode-enabled');
    if (savedState) {
      const enabled = JSON.parse(savedState);
      setIsEnabled(enabled);
    }

    // Handle keyboard shortcut (Ctrl + `)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.key === '`') {
        e.preventDefault();
        setIsEnabled(prev => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isAuthorizedUser]);

  useEffect(() => {
    if (!isAuthorizedUser) return;

    // Save state to localStorage
    localStorage.setItem('developer-mode-enabled', JSON.stringify(isEnabled));
    
    // Apply or remove dev labels
    applyDeveloperLabels(isEnabled);
  }, [isEnabled, isAuthorizedUser]);

  const applyDeveloperLabels = (show: boolean) => {
    // Remove existing labels
    document.querySelectorAll('.dev-label').forEach(label => label.remove());

    if (!show) return;

    // Define selectors for important UI elements
    const selectors = [
      // Data attributes (existing system)
      '[data-dev-id]',
      // Common UI elements
      'button:not(.dev-label-processed)',
      'input:not(.dev-label-processed)',
      'textarea:not(.dev-label-processed)',
      'select:not(.dev-label-processed)',
      // Layout containers
      'main:not(.dev-label-processed)',
      'section:not(.dev-label-processed)',
      'article:not(.dev-label-processed)',
      'header:not(.dev-label-processed)',
      'footer:not(.dev-label-processed)',
      'nav:not(.dev-label-processed)',
      'aside:not(.dev-label-processed)',
      // Common component classes
      '[class*="card"]:not(.dev-label-processed)',
      '[class*="modal"]:not(.dev-label-processed)',
      '[class*="dialog"]:not(.dev-label-processed)',
      '[class*="dropdown"]:not(.dev-label-processed)',
      '[class*="menu"]:not(.dev-label-processed)',
      '[class*="tab"]:not(.dev-label-processed)',
      '[class*="form"]:not(.dev-label-processed)',
    ];

    selectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      
      elements.forEach((element, index) => {
        // Skip if already processed or is a dev label itself
        if (element.classList.contains('dev-label-processed') || 
            element.classList.contains('dev-label')) {
          return;
        }

        // Determine dev name
        let devName = '';
        
        // Check for data-dev-id first
        const dataDevId = element.getAttribute('data-dev-id');
        if (dataDevId) {
          devName = dataDevId;
        } else {
          // Generate name based on element type and attributes
          const tagName = element.tagName.toLowerCase();
          const className = element.className;
          const id = element.id;
          
          if (id) {
            devName = `#${id}`;
          } else if (className) {
            // Extract meaningful class names
            const classes = className.split(' ').filter(cls => 
              !cls.startsWith('text-') && 
              !cls.startsWith('bg-') && 
              !cls.startsWith('p-') && 
              !cls.startsWith('m-') &&
              !cls.startsWith('w-') &&
              !cls.startsWith('h-') &&
              !cls.includes('hover:') &&
              !cls.includes('focus:') &&
              cls.length > 2
            );
            const mainClass = classes[0] || '';
            devName = mainClass ? `.${mainClass}` : `${tagName}[${index}]`;
          } else {
            devName = `${tagName}[${index}]`;
          }
        }

        // Create label
        const label = document.createElement('div');
        label.className = 'dev-label';
        label.textContent = devName;
        label.style.cssText = `
          position: absolute;
          top: 2px;
          left: 2px;
          background: rgba(0, 0, 0, 0.8);
          color: #00ff41;
          font-family: 'Courier New', monospace;
          font-size: 9px;
          padding: 1px 3px;
          border-radius: 2px;
          z-index: 9999;
          pointer-events: none;
          white-space: nowrap;
          max-width: 120px;
          overflow: hidden;
          text-overflow: ellipsis;
          border: 1px solid rgba(0, 255, 65, 0.3);
          line-height: 1.2;
        `;

        // Ensure parent has relative positioning
        const computedStyle = window.getComputedStyle(element);
        if (computedStyle.position === 'static') {
          (element as HTMLElement).style.position = 'relative';
        }

        // Mark as processed and add label
        element.classList.add('dev-label-processed');
        element.appendChild(label);

        // Add click to copy functionality
        label.style.pointerEvents = 'auto';
        label.style.cursor = 'pointer';
        label.title = `Click to copy: ${devName} (Ctrl+\` to toggle)`;
        label.addEventListener('click', (e) => {
          e.stopPropagation();
          navigator.clipboard.writeText(devName).then(() => {
            label.style.background = 'rgba(0, 255, 0, 0.8)';
            setTimeout(() => {
              label.style.background = 'rgba(0, 0, 0, 0.8)';
            }, 200);
          });
        });
      });
    });
  };

  const handleToggle = (checked: boolean) => {
    setIsEnabled(checked);
  };

  const exportDevMap = () => {
    const devElements = document.querySelectorAll('.dev-label');
    const devMap: Record<string, string> = {};
    
    devElements.forEach((label) => {
      const devName = label.textContent || '';
      const element = label.parentElement;
      if (element) {
        devMap[devName] = {
          tagName: element.tagName,
          className: element.className,
          id: element.id || '',
          selector: generateSelector(element)
        } as any;
      }
    });

    const blob = new Blob([JSON.stringify(devMap, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dev-elements-map.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateSelector = (element: Element): string => {
    if (element.id) return `#${element.id}`;
    if (element.className) {
      const classes = element.className.split(' ').filter(c => c.length > 0);
      if (classes.length > 0) return `.${classes.join('.')}`;
    }
    return element.tagName.toLowerCase();
  };

  // Don't render anything if user is not authorized
  if (!isAuthorizedUser) return null;

  return (
    <div 
      className={`fixed bottom-4 right-4 z-50 transition-all duration-300 ${
        isVisible ? 'translate-x-0' : 'translate-x-full'
      }`}
      onMouseEnter={() => setIsVisible(true)}
      onMouseLeave={() => setIsVisible(false)}
    >
      {/* Toggle button when collapsed */}
      <div 
        className={`absolute right-0 top-1/2 transform -translate-y-1/2 transition-opacity ${
          isVisible ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <button
          onClick={() => setIsVisible(true)}
          className="bg-gray-900/90 hover:bg-gray-800/90 text-green-400 p-2 rounded-l-lg border border-gray-700 border-r-0 shadow-lg"
          title="Developer Mode (yacov@ygl.co.il only)"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>

      {/* Full panel when expanded */}
      <div className="bg-gray-900/95 backdrop-blur-md border border-gray-700 rounded-lg p-3 shadow-xl min-w-[250px]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Code className="w-4 h-4 text-green-400" />
            <span className="text-sm font-medium text-gray-300">Developer Mode</span>
          </div>
          <button
            onClick={() => setIsVisible(false)}
            className="text-gray-500 hover:text-gray-300 text-sm"
          >
            ×
          </button>
        </div>

        <div className="flex items-center space-x-3 mb-3">
          <Switch
            id="dev-mode-toggle"
            checked={isEnabled}
            onCheckedChange={handleToggle}
          />
          <div className="flex-1">
            <div className="text-xs text-gray-400">Show dev labels</div>
            <div className="text-xs text-green-500">Ctrl+` to toggle</div>
          </div>
          <Badge variant="outline" className={`text-xs ${
            isEnabled 
              ? 'bg-green-900/20 text-green-400 border-green-500/30' 
              : 'bg-gray-800/20 text-gray-400 border-gray-600/30'
          }`}>
            {isEnabled ? 'ON' : 'OFF'}
          </Badge>
        </div>

        {isEnabled && (
          <div className="pt-2 border-t border-gray-700">
            <button
              onClick={exportDevMap}
              className="w-full text-xs bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 px-2 py-1 rounded border border-gray-600/50"
            >
              Export Dev Map JSON
            </button>
          </div>
        )}

        <div className="text-xs text-gray-500 mt-2 text-center">
          yacov@ygl.co.il only
        </div>
      </div>
    </div>
  );
};

export default DeveloperModeToggle;