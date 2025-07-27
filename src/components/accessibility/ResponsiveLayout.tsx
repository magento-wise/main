import React from 'react';
import { useResponsive } from '@/hooks/useAccessibility';

interface ResponsiveLayoutProps {
  children: React.ReactNode;
  className?: string;
}

export const ResponsiveLayout: React.FC<ResponsiveLayoutProps> = ({
  children,
  className = ''
}) => {
  const { breakpoint, isMobile, isTablet, isDesktop } = useResponsive();

  return (
    <div 
      className={`
        responsive-layout
        ${breakpoint === 'mobile' ? 'mobile-layout' : ''}
        ${breakpoint === 'tablet' ? 'tablet-layout' : ''}
        ${breakpoint === 'desktop' ? 'desktop-layout' : ''}
        ${className}
      `}
      data-breakpoint={breakpoint}
    >
      {children}
    </div>
  );
};

// Responsive Grid Component
interface ResponsiveGridProps {
  children: React.ReactNode;
  cols?: {
    mobile?: number;
    tablet?: number;
    desktop?: number;
  };
  gap?: number;
  className?: string;
}

export const ResponsiveGrid: React.FC<ResponsiveGridProps> = ({
  children,
  cols = { mobile: 1, tablet: 2, desktop: 3 },
  gap = 4,
  className = ''
}) => {
  const { isMobile, isTablet, isDesktop } = useResponsive();

  const getGridCols = () => {
    if (isMobile) return cols.mobile || 1;
    if (isTablet) return cols.tablet || 2;
    return cols.desktop || 3;
  };

  const gridCols = getGridCols();

  return (
    <div 
      className={`
        grid gap-${gap}
        ${gridCols === 1 ? 'grid-cols-1' : ''}
        ${gridCols === 2 ? 'grid-cols-2' : ''}
        ${gridCols === 3 ? 'grid-cols-3' : ''}
        ${gridCols === 4 ? 'grid-cols-4' : ''}
        ${className}
      `}
      role="grid"
      aria-label="רשת רספונסיבית"
    >
      {React.Children.map(children, (child, index) => (
        <div key={index} role="gridcell">
          {child}
        </div>
      ))}
    </div>
  );
};

// Mobile Navigation Component
interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  isOpen,
  onClose,
  children
}) => {
  const { isMobile } = useResponsive();

  if (!isMobile) return null;

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Mobile Navigation */}
      <nav
        className={`
          mobile-nav fixed top-0 right-0 h-full w-80 bg-white shadow-xl z-50
          transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : 'translate-x-full'}
        `}
        role="navigation"
        aria-label="ניווט נייד"
        aria-hidden={!isOpen}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">תפריט</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-md hover:bg-gray-100"
            aria-label="סגור תפריט"
          >
            ✕
          </button>
        </div>
        <div className="p-4">
          {children}
        </div>
      </nav>
    </>
  );
};

// Responsive Card Component
interface ResponsiveCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg';
}

export const ResponsiveCard: React.FC<ResponsiveCardProps> = ({
  children,
  className = '',
  padding = 'md'
}) => {
  const { isMobile } = useResponsive();

  const paddingClasses = {
    sm: isMobile ? 'p-3' : 'p-4',
    md: isMobile ? 'p-4' : 'p-6',
    lg: isMobile ? 'p-6' : 'p-8'
  };

  return (
    <div 
      className={`
        bg-white rounded-lg shadow-sm border border-gray-200
        ${paddingClasses[padding]}
        ${isMobile ? 'mx-2' : ''}
        ${className}
      `}
      role="article"
    >
      {children}
    </div>
  );
};

// Responsive Table Wrapper
interface ResponsiveTableProps {
  children: React.ReactNode;
  className?: string;
}

export const ResponsiveTable: React.FC<ResponsiveTableProps> = ({
  children,
  className = ''
}) => {
  const { isMobile } = useResponsive();

  if (isMobile) {
    return (
      <div className={`table-mobile ${className}`}>
        {children}
      </div>
    );
  }

  return (
    <div className={`table-responsive overflow-x-auto ${className}`}>
      {children}
    </div>
  );
};

// Responsive Sidebar
interface ResponsiveSidebarProps {
  children: React.ReactNode;
  isOpen: boolean;
  onClose: () => void;
  width?: 'sm' | 'md' | 'lg';
}

export const ResponsiveSidebar: React.FC<ResponsiveSidebarProps> = ({
  children,
  isOpen,
  onClose,
  width = 'md'
}) => {
  const { isMobile, isTablet } = useResponsive();

  const widthClasses = {
    sm: isMobile ? 'w-64' : 'w-48',
    md: isMobile ? 'w-80' : isTablet ? 'w-64' : 'w-72',
    lg: isMobile ? 'w-96' : isTablet ? 'w-80' : 'w-96'
  };

  if (isMobile) {
    return (
      <>
        {/* Mobile Overlay */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={onClose}
            aria-hidden="true"
          />
        )}

        {/* Mobile Sidebar */}
        <aside
          className={`
            fixed top-0 right-0 h-full bg-white shadow-xl z-50
            transform transition-transform duration-300 ease-in-out
            ${widthClasses[width]}
            ${isOpen ? 'translate-x-0' : 'translate-x-full'}
          `}
          role="complementary"
          aria-label="סרגל צד"
          aria-hidden={!isOpen}
        >
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="text-lg font-semibold">תפריט</h2>
            <button
              onClick={onClose}
              className="p-2 rounded-md hover:bg-gray-100"
              aria-label="סגור סרגל צד"
            >
              ✕
            </button>
          </div>
          <div className="overflow-y-auto h-full pb-16">
            {children}
          </div>
        </aside>
      </>
    );
  }

  // Desktop/Tablet Sidebar
  return (
    <aside
      className={`
        ${widthClasses[width]} bg-white border-l border-gray-200
        ${isOpen ? 'block' : 'hidden'}
      `}
      role="complementary"
      aria-label="סרגל צד"
    >
      {children}
    </aside>
  );
};

// Responsive Stack Component
interface ResponsiveStackProps {
  children: React.ReactNode;
  direction?: 'vertical' | 'horizontal' | 'responsive';
  spacing?: number;
  className?: string;
}

export const ResponsiveStack: React.FC<ResponsiveStackProps> = ({
  children,
  direction = 'responsive',
  spacing = 4,
  className = ''
}) => {
  const { isMobile } = useResponsive();

  const getDirection = () => {
    if (direction === 'responsive') {
      return isMobile ? 'vertical' : 'horizontal';
    }
    return direction;
  };

  const actualDirection = getDirection();
  const isVertical = actualDirection === 'vertical';

  return (
    <div 
      className={`
        flex ${isVertical ? 'flex-col' : 'flex-row'}
        ${isVertical ? `space-y-${spacing}` : `space-x-${spacing} rtl:space-x-reverse`}
        ${isMobile && direction === 'responsive' ? 'mobile-stack' : ''}
        ${className}
      `}
    >
      {children}
    </div>
  );
};

// Responsive Image Component
interface ResponsiveImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  alt: string;
  aspectRatio?: 'square' | 'video' | 'wide' | 'tall';
}

export const ResponsiveImage: React.FC<ResponsiveImageProps> = ({
  alt,
  aspectRatio,
  className = '',
  ...props
}) => {
  const aspectRatioClasses = {
    square: 'aspect-square',
    video: 'aspect-video',
    wide: 'aspect-[16/9]',
    tall: 'aspect-[3/4]'
  };

  return (
    <div className={`
      relative overflow-hidden
      ${aspectRatio ? aspectRatioClasses[aspectRatio] : ''}
    `}>
      <img
        {...props}
        alt={alt}
        className={`
          responsive-image object-cover w-full h-full
          ${className}
        `}
        loading="lazy"
      />
    </div>
  );
};

// Responsive Text Component
interface ResponsiveTextProps {
  children: React.ReactNode;
  size?: 'xs' | 'sm' | 'base' | 'lg' | 'xl' | '2xl' | '3xl';
  weight?: 'normal' | 'medium' | 'semibold' | 'bold';
  className?: string;
  as?: 'p' | 'span' | 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
}

export const ResponsiveText: React.FC<ResponsiveTextProps> = ({
  children,
  size = 'base',
  weight = 'normal',
  className = '',
  as: Component = 'p'
}) => {
  const { isMobile } = useResponsive();

  // Adjust text size for mobile
  const getMobileSize = (size: string) => {
    const sizeMap: Record<string, string> = {
      'xs': 'text-xs',
      'sm': 'text-sm',
      'base': 'text-sm',
      'lg': 'text-base',
      'xl': 'text-lg',
      '2xl': 'text-xl',
      '3xl': 'text-2xl'
    };
    return sizeMap[size] || 'text-sm';
  };

  const getDesktopSize = (size: string) => {
    return `text-${size}`;
  };

  const textSize = isMobile ? getMobileSize(size) : getDesktopSize(size);
  const textWeight = `font-${weight}`;

  return (
    <Component 
      className={`
        ${textSize} ${textWeight}
        ${className}
      `}
    >
      {children}
    </Component>
  );
};