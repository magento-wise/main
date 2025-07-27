import React, { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useAccessibility, useFocusManagement } from '@/hooks/useAccessibility';

interface SkipLink {
  href: string;
  label: string;
}

interface AccessibleNavigationProps {
  skipLinks?: SkipLink[];
  children: React.ReactNode;
}

const defaultSkipLinks: SkipLink[] = [
  { href: '#main-content', label: 'עבור לתוכן הראשי' },
  { href: '#navigation', label: 'עבור לניווט' },
  { href: '#search', label: 'עבור לחיפוש' },
  { href: '#footer', label: 'עבור לתחתית העמוד' }
];

export const AccessibleNavigation: React.FC<AccessibleNavigationProps> = ({
  skipLinks = defaultSkipLinks,
  children
}) => {
  const { settings, announce } = useAccessibility();
  const { saveFocus, restoreFocus } = useFocusManagement();
  const skipLinksRef = useRef<HTMLDivElement>(null);

  // Handle skip link clicks
  const handleSkipClick = (href: string, label: string) => {
    const target = document.querySelector(href);
    if (target instanceof HTMLElement) {
      target.focus();
      target.scrollIntoView({ behavior: 'smooth' });
      announce(`עבר ל${label}`, 'assertive');
    }
  };

  // Add landmark roles and labels
  useEffect(() => {
    // Ensure main content has proper landmark
    const main = document.querySelector('main');
    if (main && !main.getAttribute('role')) {
      main.setAttribute('role', 'main');
      main.setAttribute('aria-label', 'תוכן ראשי');
    }

    // Ensure navigation has proper landmark
    const nav = document.querySelector('nav');
    if (nav && !nav.getAttribute('role')) {
      nav.setAttribute('role', 'navigation');
      nav.setAttribute('aria-label', 'ניווט ראשי');
    }

    // Add search landmark
    const search = document.querySelector('[role="search"], .search-container');
    if (search && !search.getAttribute('aria-label')) {
      search.setAttribute('aria-label', 'חיפוש');
    }

    // Add footer landmark
    const footer = document.querySelector('footer');
    if (footer && !footer.getAttribute('role')) {
      footer.setAttribute('role', 'contentinfo');
      footer.setAttribute('aria-label', 'מידע נוסף');
    }
  }, []);

  return (
    <>
      {/* Skip Links */}
      <div 
        ref={skipLinksRef}
        className="skip-links"
        role="navigation"
        aria-label="קישורי דילוג"
      >
        {skipLinks.map((link, index) => (
          <Button
            key={index}
            variant="ghost"
            className="skip-link"
            onClick={(e) => {
              e.preventDefault();
              handleSkipClick(link.href, link.label);
            }}
            onFocus={() => saveFocus()}
          >
            {link.label}
          </Button>
        ))}
      </div>

      {/* Main Navigation Wrapper */}
      <div
        role="application"
        aria-label="מערכת ניתוח שיחות מכירות"
      >
        {children}
      </div>

      {/* Accessibility Announcements */}
      <div
        id="accessibility-announcements"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      />

      {/* Color Blind Support Filters */}
      <svg className="color-blind-filters" aria-hidden="true">
        <defs>
          {/* Protanopia Filter */}
          <filter id="protanopia-filter">
            <feColorMatrix
              type="matrix"
              values="0.567, 0.433, 0,     0, 0
                      0.558, 0.442, 0,     0, 0
                      0,     0.242, 0.758, 0, 0
                      0,     0,     0,     1, 0"
            />
          </filter>

          {/* Deuteranopia Filter */}
          <filter id="deuteranopia-filter">
            <feColorMatrix
              type="matrix"
              values="0.625, 0.375, 0,   0, 0
                      0.7,   0.3,   0,   0, 0
                      0,     0.3,   0.7, 0, 0
                      0,     0,     0,   1, 0"
            />
          </filter>

          {/* Tritanopia Filter */}
          <filter id="tritanopia-filter">
            <feColorMatrix
              type="matrix"
              values="0.95, 0.05,  0,     0, 0
                      0,    0.433, 0.567, 0, 0
                      0,    0.475, 0.525, 0, 0
                      0,    0,     0,     1, 0"
            />
          </filter>
        </defs>
      </svg>
    </>
  );
};

// Accessible Modal Component
interface AccessibleModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const AccessibleModal: React.FC<AccessibleModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md'
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const { trapFocus, saveFocus, restoreFocus } = useFocusManagement();
  const { announce } = useAccessibility();

  useEffect(() => {
    if (isOpen) {
      saveFocus();
      announce(`נפתח חלון: ${title}`, 'assertive');
      
      // Focus the modal
      setTimeout(() => {
        if (modalRef.current) {
          modalRef.current.focus();
        }
      }, 100);

      // Trap focus within modal
      const cleanup = modalRef.current ? trapFocus(modalRef.current) : undefined;

      // Prevent body scroll
      document.body.style.overflow = 'hidden';

      return () => {
        cleanup?.();
        document.body.style.overflow = '';
      };
    } else {
      restoreFocus();
      announce(`נסגר חלון: ${title}`, 'polite');
    }
  }, [isOpen, title, trapFocus, saveFocus, restoreFocus, announce]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl'
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        className={`bg-white rounded-lg shadow-xl ${sizeClasses[size]} w-full mx-4 max-h-[90vh] overflow-y-auto`}
        tabIndex={-1}
      >
        <div className="flex items-center justify-between p-6 border-b">
          <h2 id="modal-title" className="text-xl font-semibold">
            {title}
          </h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label={`סגור חלון ${title}`}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </Button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};