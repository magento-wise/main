import React, { ReactNode } from 'react';
import { useAccessibility } from '@/hooks/useAccessibility';
import { cn } from '@/lib/utils';

interface ResponsiveContainerProps {
  children: ReactNode;
  className?: string;
  mobileStack?: boolean;
  tabletStack?: boolean;
  mobileFullWidth?: boolean;
  mobilePadding?: boolean;
  hideOnMobile?: boolean;
  hideOnTablet?: boolean;
  showOnlyMobile?: boolean;
  centerOnMobile?: boolean;
  as?: keyof JSX.IntrinsicElements;
}

export const ResponsiveContainer: React.FC<ResponsiveContainerProps> = ({
  children,
  className = '',
  mobileStack = false,
  tabletStack = false,
  mobileFullWidth = false,
  mobilePadding = false,
  hideOnMobile = false,
  hideOnTablet = false,
  showOnlyMobile = false,
  centerOnMobile = false,
  as: Component = 'div',
}) => {
  const { breakpoint } = useAccessibility();

  const responsiveClasses = cn(
    className,
    {
      // Mobile-specific classes
      'mobile-stack': mobileStack,
      'mobile-full-width': mobileFullWidth,
      'mobile-p-4': mobilePadding,
      'mobile-hidden': hideOnMobile,
      'mobile-text-center': centerOnMobile,
      
      // Tablet-specific classes
      'tablet-stack': tabletStack,
      'tablet-hidden': hideOnTablet,
      
      // Show only on mobile
      'block md:hidden': showOnlyMobile,
      'hidden md:block': showOnlyMobile === false && hideOnMobile,
    }
  );

  return (
    <Component className={responsiveClasses}>
      {children}
    </Component>
  );
};

// Hook for responsive utilities
export const useResponsive = () => {
  const { breakpoint } = useAccessibility();

  const isMobile = breakpoint === 'mobile';
  const isTablet = breakpoint === 'tablet';
  const isDesktop = breakpoint === 'desktop';

  const getResponsiveValue = <T,>(values: {
    mobile?: T;
    tablet?: T;
    desktop: T;
  }): T => {
    if (isMobile && values.mobile !== undefined) return values.mobile;
    if (isTablet && values.tablet !== undefined) return values.tablet;
    return values.desktop;
  };

  const getGridCols = (mobile: number, tablet: number, desktop: number): string => {
    return `grid-cols-${mobile} md:grid-cols-${tablet} lg:grid-cols-${desktop}`;
  };

  const getSpacing = (mobile: string, tablet: string, desktop: string): string => {
    return `${mobile} md:${tablet} lg:${desktop}`;
  };

  return {
    breakpoint,
    isMobile,
    isTablet,
    isDesktop,
    getResponsiveValue,
    getGridCols,
    getSpacing,
  };
};

// Responsive Grid Component
interface ResponsiveGridProps {
  children: ReactNode;
  cols?: {
    mobile?: number;
    tablet?: number;
    desktop: number;
  };
  gap?: {
    mobile?: string;
    tablet?: string;
    desktop: string;
  };
  className?: string;
}

export const ResponsiveGrid: React.FC<ResponsiveGridProps> = ({
  children,
  cols = { mobile: 1, tablet: 2, desktop: 3 },
  gap = { mobile: 'gap-4', tablet: 'gap-6', desktop: 'gap-6' },
  className = '',
}) => {
  const { getGridCols, getSpacing } = useResponsive();

  const gridClasses = cn(
    'grid',
    getGridCols(cols.mobile || 1, cols.tablet || 2, cols.desktop),
    getSpacing(gap.mobile || 'gap-4', gap.tablet || 'gap-6', gap.desktop),
    className
  );

  return (
    <div className={gridClasses}>
      {children}
    </div>
  );
};

// Responsive Text Component
interface ResponsiveTextProps {
  children: ReactNode;
  size?: {
    mobile?: string;
    tablet?: string;
    desktop: string;
  };
  weight?: {
    mobile?: string;
    tablet?: string;
    desktop: string;
  };
  className?: string;
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span';
}

export const ResponsiveText: React.FC<ResponsiveTextProps> = ({
  children,
  size = { mobile: 'text-sm', tablet: 'text-base', desktop: 'text-lg' },
  weight = { desktop: 'font-normal' },
  className = '',
  as: Component = 'p',
}) => {
  const { getSpacing } = useResponsive();

  const textClasses = cn(
    getSpacing(
      size.mobile || size.desktop,
      size.tablet || size.desktop,
      size.desktop
    ),
    getSpacing(
      weight.mobile || weight.desktop,
      weight.tablet || weight.desktop,
      weight.desktop
    ),
    className
  );

  return (
    <Component className={textClasses}>
      {children}
    </Component>
  );
};

// Responsive Flex Component
interface ResponsiveFlexProps {
  children: ReactNode;
  direction?: {
    mobile?: 'row' | 'col';
    tablet?: 'row' | 'col';
    desktop: 'row' | 'col';
  };
  align?: {
    mobile?: string;
    tablet?: string;
    desktop: string;
  };
  justify?: {
    mobile?: string;
    tablet?: string;
    desktop: string;
  };
  gap?: {
    mobile?: string;
    tablet?: string;
    desktop: string;
  };
  className?: string;
}

export const ResponsiveFlex: React.FC<ResponsiveFlexProps> = ({
  children,
  direction = { mobile: 'col', tablet: 'row', desktop: 'row' },
  align = { desktop: 'items-center' },
  justify = { desktop: 'justify-start' },
  gap = { mobile: 'gap-2', tablet: 'gap-4', desktop: 'gap-4' },
  className = '',
}) => {
  const { getSpacing } = useResponsive();

  const flexClasses = cn(
    'flex',
    // Direction
    direction.mobile === 'col' ? 'flex-col' : 'flex-row',
    direction.tablet && (direction.tablet === 'col' ? 'md:flex-col' : 'md:flex-row'),
    direction.desktop === 'col' ? 'lg:flex-col' : 'lg:flex-row',
    
    // Alignment
    getSpacing(
      align.mobile || align.desktop,
      align.tablet || align.desktop,
      align.desktop
    ),
    
    // Justify
    getSpacing(
      justify.mobile || justify.desktop,
      justify.tablet || justify.desktop,
      justify.desktop
    ),
    
    // Gap
    getSpacing(
      gap.mobile || gap.desktop,
      gap.tablet || gap.desktop,
      gap.desktop
    ),
    
    className
  );

  return (
    <div className={flexClasses}>
      {children}
    </div>
  );
};

// Responsive Card Component
interface ResponsiveCardProps {
  children: ReactNode;
  padding?: {
    mobile?: string;
    tablet?: string;
    desktop: string;
  };
  className?: string;
}

export const ResponsiveCard: React.FC<ResponsiveCardProps> = ({
  children,
  padding = { mobile: 'p-4', tablet: 'p-6', desktop: 'p-6' },
  className = '',
}) => {
  const { getSpacing } = useResponsive();

  const cardClasses = cn(
    'bg-white rounded-lg border border-gray-200 shadow-sm',
    getSpacing(
      padding.mobile || padding.desktop,
      padding.tablet || padding.desktop,
      padding.desktop
    ),
    className
  );

  return (
    <div className={cardClasses}>
      {children}
    </div>
  );
};

// Responsive Button Component
interface ResponsiveButtonProps {
  children: ReactNode;
  size?: {
    mobile?: 'sm' | 'md' | 'lg';
    tablet?: 'sm' | 'md' | 'lg';
    desktop: 'sm' | 'md' | 'lg';
  };
  fullWidthOnMobile?: boolean;
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export const ResponsiveButton: React.FC<ResponsiveButtonProps> = ({
  children,
  size = { mobile: 'sm', tablet: 'md', desktop: 'md' },
  fullWidthOnMobile = false,
  className = '',
  onClick,
  disabled = false,
  type = 'button',
}) => {
  const { isMobile } = useResponsive();

  const getSizeClasses = (size: 'sm' | 'md' | 'lg') => {
    switch (size) {
      case 'sm':
        return 'px-3 py-2 text-sm';
      case 'lg':
        return 'px-6 py-3 text-lg';
      default:
        return 'px-4 py-2 text-base';
    }
  };

  const buttonClasses = cn(
    'inline-flex items-center justify-center font-medium rounded-md border border-transparent',
    'bg-blue-600 text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2',
    'disabled:opacity-50 disabled:cursor-not-allowed',
    'transition-colors duration-200',
    getSizeClasses(isMobile ? size.mobile || size.desktop : size.desktop),
    {
      'w-full': fullWidthOnMobile && isMobile,
      'w-auto': !fullWidthOnMobile || !isMobile,
    },
    className
  );

  return (
    <button
      type={type}
      className={buttonClasses}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

// Responsive Navigation Component
interface ResponsiveNavProps {
  children: ReactNode;
  mobileMenuOpen?: boolean;
  onMobileMenuToggle?: () => void;
  className?: string;
}

export const ResponsiveNav: React.FC<ResponsiveNavProps> = ({
  children,
  mobileMenuOpen = false,
  onMobileMenuToggle,
  className = '',
}) => {
  const { isMobile } = useResponsive();

  if (isMobile) {
    return (
      <nav className={cn('relative', className)}>
        <button
          onClick={onMobileMenuToggle}
          className="md:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
          aria-label="פתח תפריט ניווט"
        >
          <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        
        {mobileMenuOpen && (
          <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-md shadow-lg z-50">
            <div className="py-2">
              {children}
            </div>
          </div>
        )}
      </nav>
    );
  }

  return (
    <nav className={cn('flex items-center space-x-4 rtl:space-x-reverse', className)}>
      {children}
    </nav>
  );
};