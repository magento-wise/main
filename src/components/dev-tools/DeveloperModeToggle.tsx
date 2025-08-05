import React, { useState, useEffect } from 'react';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Settings, Code, Eye, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface ComponentDebugInfo {
  id: string;
  name: string;
  props?: Record<string, any>;
  state?: Record<string, any>;
  apiData?: Record<string, any>;
  flags?: Record<string, boolean | string>;
  metadata?: Record<string, any>;
}

const DeveloperModeToggle: React.FC = () => {
  const { user } = useAuth();
  const [isEnabled, setIsEnabled] = useState(false);
  const [isVisible, setIsVisible] = useState(true); // Always show button initially
  const [debugPanels, setDebugPanels] = useState<Record<string, boolean>>({});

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

    // Handle keyboard shortcut (Cmd+` on Mac, Ctrl+` on PC)
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifierKey = isMac ? e.metaKey : e.ctrlKey;
      
      if (modifierKey && e.key === '`') {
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
    
    // Apply or remove dev mode features
    applyDeveloperMode(isEnabled);
  }, [isEnabled, isAuthorizedUser]);

  const applyDeveloperMode = (show: boolean) => {
    // Remove existing dev elements
    document.querySelectorAll('.dev-label, .dev-debug-panel, .dev-border').forEach(el => el.remove());
    document.querySelectorAll('.dev-enhanced').forEach(el => {
      el.classList.remove('dev-enhanced', 'dev-blinking');
    });

    if (!show) return;

    // Add blinking border animation to CSS if not exists
    addDevModeStyles();

    // Define selectors for major UI components
    const selectors = [
      // Data attributes (existing system)
      '[data-dev-id]',
      // Cards and containers
      '[class*="card"]:not(.dev-label):not(.dev-debug-panel)',
      '[class*="container"]:not(.dev-label):not(.dev-debug-panel)',
      // Main sections
      'main > div:not(.dev-label):not(.dev-debug-panel)',
      'section:not(.dev-label):not(.dev-debug-panel)',
      'article:not(.dev-label):not(.dev-debug-panel)',
      // Navigation elements
      'nav:not(.dev-label):not(.dev-debug-panel)',
      'header:not(.dev-label):not(.dev-debug-panel)',
      'footer:not(.dev-label):not(.dev-debug-panel)',
      // Form elements
      'form:not(.dev-label):not(.dev-debug-panel)',
      // Dashboard components
      '[class*="dashboard"]:not(.dev-label):not(.dev-debug-panel)',
      '[class*="widget"]:not(.dev-label):not(.dev-debug-panel)',
      '[class*="panel"]:not(.dev-label):not(.dev-debug-panel)',
      // Buttons and interactive elements (only main ones)
      'button[class*="primary"]:not(.dev-label):not(.dev-debug-panel)',
      'button[class*="secondary"]:not(.dev-label):not(.dev-debug-panel)',
    ];

    selectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      
      elements.forEach((element, index) => {
        // Skip if already processed or is a dev element
        if (element.classList.contains('dev-enhanced') || 
            element.classList.contains('dev-label') ||
            element.classList.contains('dev-debug-panel')) {
          return;
        }

        // Generate component debug info
        const debugInfo = generateDebugInfo(element, index);
        
        // Add blinking border
        element.classList.add('dev-enhanced', 'dev-blinking');

        // Create dev label
        createDevLabel(element, debugInfo);

        // Create debug panel
        createDebugPanel(element, debugInfo);

        // Ensure parent has relative positioning
        const computedStyle = window.getComputedStyle(element);
        if (computedStyle.position === 'static') {
          (element as HTMLElement).style.position = 'relative';
        }
      });
    });

    // Create global debug tray
    // createGlobalDebugTray();
  };

  const addDevModeStyles = () => {
    const existingStyle = document.getElementById('dev-mode-styles');
    if (existingStyle) return;

    const style = document.createElement('style');
    style.id = 'dev-mode-styles';
    style.textContent = `
      @keyframes dev-blink {
        0%, 90% { border-color: rgba(0, 255, 65, 0.3); }
        95%, 100% { border-color: rgba(0, 255, 65, 0.8); }
      }
      
      .dev-blinking {
        border: 1px solid rgba(0, 255, 65, 0.3) !important;
        animation: dev-blink 8s infinite;
      }
      
      .dev-label {
        position: absolute !important;
        top: 2px !important;
        left: 2px !important;
        background: rgba(0, 0, 0, 0.85) !important;
        color: #00ff41 !important;
        font-family: 'Courier New', monospace !important;
        font-size: 12px !important;
        padding: 3px 6px !important;
        border-radius: 4px !important;
        z-index: 9998 !important;
        pointer-events: auto !important;
        white-space: nowrap !important;
        max-width: 200px !important;
        overflow: visible !important;
        text-overflow: clip !important;
        border: 1px solid rgba(0, 255, 65, 0.5) !important;
        line-height: 1.3 !important;
        font-weight: 500 !important;
        cursor: pointer !important;
        transition: all 0.2s ease !important;
      }
      
      .dev-label:hover {
        background: rgba(0, 0, 0, 0.95) !important;
        border-color: rgba(0, 255, 65, 0.8) !important;
        transform: scale(1.05) !important;
      }
      
      .dev-debug-panel {
        position: absolute !important;
        bottom: 2px !important;
        right: 2px !important;
        background: rgba(0, 0, 0, 0.9) !important;
        color: #e0e0e0 !important;
        font-family: 'Courier New', monospace !important;
        font-size: 13px !important;
        padding: 6px !important;
        border-radius: 4px !important;
        z-index: 9997 !important;
        border: 1px solid rgba(100, 100, 100, 0.5) !important;
        max-width: 300px !important;
        max-height: 200px !important;
        overflow-y: auto !important;
        opacity: 0.8 !important;
        transition: opacity 0.2s !important;
      }
      
      .dev-debug-panel:hover {
        opacity: 1 !important;
      }
      
      .dev-debug-toggle {
        cursor: pointer !important;
        pointer-events: auto !important;
        background: rgba(0, 100, 200, 0.8) !important;
        padding: 4px 6px !important;
        border-radius: 3px !important;
        margin-bottom: 4px !important;
        font-size: 13px !important;
        font-weight: 500 !important;
      }
      
      .dev-debug-content {
        display: none;
        pointer-events: auto !important;
      }
      
      .dev-debug-content.expanded {
        display: block;
      }
      
      .dev-global-tray {
        position: fixed !important;
        top: 10px !important;
        left: 10px !important;
        background: rgba(0, 0, 0, 0.9) !important;
        color: #00ff41 !important;
        font-family: 'Courier New', monospace !important;
        font-size: 14px !important;
        padding: 10px !important;
        border-radius: 6px !important;
        z-index: 9999 !important;
        border: 1px solid rgba(0, 255, 65, 0.5) !important;
        min-width: 250px !important;
        font-weight: 500 !important;
      }
    `;
    
    document.head.appendChild(style);
  };

  const generateDebugInfo = (element: Element, index: number): ComponentDebugInfo => {
    const tagName = element.tagName.toLowerCase();
    const className = element.className;
    const id = element.id;
    
    // Determine component name
    let componentName = '';
    const dataDevId = element.getAttribute('data-dev-id');
    
    if (dataDevId) {
      componentName = dataDevId;
    } else if (id) {
      componentName = `#${id}`;
    } else if (className && typeof className === 'string') {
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
      componentName = mainClass ? `.${mainClass}` : `${tagName}[${index}]`;
    } else {
      componentName = `${tagName}[${index}]`;
    }

    // Extract potential state and props from React fiber (if available)
    const reactFiber = (element as any)._reactInternalFiber || (element as any).__reactInternalInstance;
    
    // Generate mock debug data based on component type
    const debugInfo: ComponentDebugInfo = {
      id: componentName,
      name: componentName,
      props: extractElementProps(element),
      state: extractElementState(element),
      flags: generateLogicalFlags(element),
      metadata: {
        tagName,
        hasChildren: element.children.length > 0,
        isVisible: isElementVisible(element),
        position: getElementPosition(element)
      }
    };

    return debugInfo;
  };

  const extractElementProps = (element: Element): Record<string, any> => {
    const props: Record<string, any> = {};
    
    // Extract common attributes
    if (element.id) props.id = element.id;
    if (element.className) props.className = element.className;
    
    // Extract data attributes
    Array.from(element.attributes).forEach(attr => {
      if (attr.name.startsWith('data-')) {
        props[attr.name] = attr.value;
      }
    });

    return props;
  };

  const extractElementState = (element: Element): Record<string, any> => {
    const state: Record<string, any> = {};
    
    // Mock state based on element type and content
    if (element.tagName === 'BUTTON') {
      state.disabled = (element as HTMLButtonElement).disabled;
      state.type = (element as HTMLButtonElement).type || 'button';
    }
    
    if (element.tagName === 'INPUT') {
      const input = element as HTMLInputElement;
      state.value = input.value;
      state.checked = input.checked;
      state.disabled = input.disabled;
    }
    
    return state;
  };

  const generateLogicalFlags = (element: Element): Record<string, boolean | string> => {
    const flags: Record<string, boolean | string> = {};
    
    // Determine flags based on element characteristics
    flags.isVisible = isElementVisible(element);
    flags.hasEventListeners = hasEventListeners(element);
    
    // Mock business logic flags based on class names and content
    const className = (element.className && typeof element.className === 'string' 
      ? element.className 
      : element.classList ? element.classList.toString() : ''
    ).toLowerCase();
    const textContent = element.textContent?.toLowerCase() || '';
    
    if (className.includes('card') || className.includes('article')) {
      flags.articleStage = textContent.includes('preview') ? 'preview' : 
                          textContent.includes('expand') ? 'expanding' :
                          textContent.includes('banner') ? 'banner' : 'unknown';
      flags.isApproved = !className.includes('pending') && !className.includes('draft');
    }
    
    if (className.includes('button') || element.tagName === 'BUTTON') {
      flags.isActive = !className.includes('disabled');
      flags.isPrimary = className.includes('primary');
    }
    
    flags.queued = className.includes('queue') || textContent.includes('queue');
    
    return flags;
  };

  const isElementVisible = (element: Element): boolean => {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  };

  const hasEventListeners = (element: Element): boolean => {
    // Simple heuristic - check for common event attributes or interactive elements
    return element.tagName === 'BUTTON' || 
           element.tagName === 'A' ||
           element.tagName === 'INPUT' ||
           element.hasAttribute('onclick') ||
           element.classList.contains('cursor-pointer');
  };

  const getElementPosition = (element: Element): Record<string, number> => {
    const rect = element.getBoundingClientRect();
    return {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height
    };
  };

  const createDevLabel = (element: Element, debugInfo: ComponentDebugInfo) => {
    const label = document.createElement('div');
    label.className = 'dev-label';
    label.textContent = debugInfo.name;
    label.title = `Click to copy: ${debugInfo.name}`;
    
    // Add click functionality to copy the full name
    label.style.cursor = 'pointer';
    
    label.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(debugInfo.name);
        
        // Visual feedback - temporarily change text
        const originalText = label.textContent;
        label.textContent = '✓ Copied!';
        label.style.background = 'rgba(0, 255, 0, 0.9)';
        label.style.color = '#000';
        
        // Reset after 1.5 seconds
        setTimeout(() => {
          label.textContent = originalText;
          label.style.background = 'rgba(0, 0, 0, 0.85)';
          label.style.color = '#00ff41';
        }, 1500);
        
        console.log(`✅ Copied component name: ${debugInfo.name}`);
      } catch (error) {
        console.error('Failed to copy component name:', error);
        
        // Fallback feedback
        const originalText = label.textContent;
        label.textContent = 'Copy failed';
        label.style.background = 'rgba(255, 0, 0, 0.9)';
        label.style.color = '#fff';
        
        setTimeout(() => {
          label.textContent = originalText;
          label.style.background = 'rgba(0, 0, 0, 0.85)';
          label.style.color = '#00ff41';
        }, 1500);
      }
    });
    
    element.appendChild(label);
  };

  const createDebugPanel = (element: Element, debugInfo: ComponentDebugInfo) => {
    const panel = document.createElement('div');
    panel.className = 'dev-debug-panel';
    
    const toggleId = `debug-${Math.random().toString(36).substr(2, 9)}`;
    
    panel.innerHTML = `
      <div class="dev-debug-toggle" onclick="this.nextElementSibling.classList.toggle('expanded')">
        🔍 ${debugInfo.name}
      </div>
      <div class="dev-debug-content">
        <div style="font-size: 13px; font-weight: 600; margin-bottom: 4px;"><strong>Props:</strong></div>
        <pre style="font-size: 11px; margin: 2px 0;">${JSON.stringify(debugInfo.props, null, 1)}</pre>
        <div style="font-size: 13px; font-weight: 600; margin-bottom: 4px;"><strong>State:</strong></div>
        <pre style="font-size: 11px; margin: 2px 0;">${JSON.stringify(debugInfo.state, null, 1)}</pre>
        <div style="font-size: 13px; font-weight: 600; margin-bottom: 4px;"><strong>Flags:</strong></div>
        <pre style="font-size: 11px; margin: 2px 0;">${JSON.stringify(debugInfo.flags, null, 1)}</pre>
        <div style="font-size: 13px; font-weight: 600; margin-bottom: 4px;"><strong>Meta:</strong></div>
        <pre style="font-size: 11px; margin: 2px 0;">${JSON.stringify(debugInfo.metadata, null, 1)}</pre>
        <button onclick="navigator.clipboard.writeText('${JSON.stringify(debugInfo, null, 2).replace(/'/g, "\\'")}').then(() => this.textContent = 'Copied!').then(() => setTimeout(() => this.textContent = 'Copy JSON', 1000))" style="margin-top: 6px; padding: 4px 8px; font-size: 11px; background: rgba(0,100,200,0.8); color: white; border: none; border-radius: 3px; cursor: pointer;">Copy JSON</button>
      </div>
    `;
    
    element.appendChild(panel);
  };

  const createGlobalDebugTray = () => {
    const existingTray = document.querySelector('.dev-global-tray');
    if (existingTray) existingTray.remove();
    
    const tray = document.createElement('div');
    tray.className = 'dev-global-tray';
    
    const currentPage = window.location.pathname;
    const appVersion = 'dev-build-' + Date.now().toString().slice(-6);
    
    tray.innerHTML = `
      <div style="font-size: 16px; font-weight: 600; margin-bottom: 6px;"><strong>🛠 Developer Mode</strong></div>
      <div style="font-size: 14px; margin: 2px 0;">Page: ${currentPage}</div>
      <div style="font-size: 14px; margin: 2px 0;">User: ${user?.email}</div>
      <div style="font-size: 14px; margin: 2px 0;">Build: ${appVersion}</div>
      <div style="font-size: 14px; margin: 2px 0;">Elements: ${document.querySelectorAll('.dev-enhanced').length}</div>
    `;
    
    document.body.appendChild(tray);
  };

  const handleToggle = (checked: boolean) => {
    setIsEnabled(checked);
  };

  const exportDevMap = () => {
    const devElements = document.querySelectorAll('.dev-enhanced');
    const devMap: Record<string, any> = {};
    
    devElements.forEach((element, index) => {
      const debugInfo = generateDebugInfo(element, index);
      devMap[debugInfo.name] = debugInfo;
    });

    const blob = new Blob([JSON.stringify(devMap, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dev-debug-map.json';
    a.click();
    URL.revokeObjectURL(url);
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
      <div className="bg-gray-900/95 backdrop-blur-md border border-gray-700 rounded-lg p-3 shadow-xl min-w-[280px]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Code className="w-4 h-4 text-green-400" />
            <span className="text-lg font-medium text-gray-300">Developer Mode</span>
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
            <div className="text-sm text-gray-400">Enhanced debugging</div>
            <div className="text-sm text-green-500">
              {navigator.platform.toUpperCase().indexOf('MAC') >= 0 ? 'Cmd+`' : 'Ctrl+`'} to toggle
            </div>
          </div>
          <Badge variant="outline" className={`text-sm ${
            isEnabled 
              ? 'bg-green-900/20 text-green-400 border-green-500/30' 
              : 'bg-gray-800/20 text-gray-400 border-gray-600/30'
          }`}>
            {isEnabled ? 'ON' : 'OFF'}
          </Badge>
        </div>

        {isEnabled && (
          <div className="space-y-2 pt-2 border-t border-gray-700">
            <div className="text-sm text-gray-500">
              • Blinking borders (8s cycle)<br/>
              • Component debug panels<br/>
              • State & props inspection<br/>
              • Global debug tray
            </div>
            
            <div className="flex space-x-1">
              <button
                onClick={exportDevMap}
                className="flex-1 text-sm bg-gray-800/50 hover:bg-gray-700/50 text-gray-300 px-3 py-2 rounded border border-gray-600/50"
              >
                Export Debug JSON
              </button>
              <button
                onClick={() => window.location.reload()}
                className="flex-1 text-sm bg-blue-800/50 hover:bg-blue-700/50 text-blue-300 px-3 py-2 rounded border border-blue-600/50"
              >
                Refresh View
              </button>
            </div>
          </div>
        )}

        <div className="text-sm text-gray-500 mt-2 text-center">
          yacov@ygl.co.il only
        </div>
      </div>
    </div>
  );
};

export default DeveloperModeToggle;