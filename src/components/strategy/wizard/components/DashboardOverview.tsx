
import React from 'react';
import QuickToolsSection from './QuickToolsSection';
import StatsOverview from './StatsOverview';
import TemplatesSection from './TemplatesSection';
import RecentActivitySection from './RecentActivitySection';

interface DashboardOverviewProps {
  onNavigate: (view: 'structure' | 'shuffling' | 'generator') => void;
}

const DashboardOverview: React.FC<DashboardOverviewProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Quick Tools */}
      <QuickToolsSection onNavigate={onNavigate} />

      {/* Statistics Overview */}
      <StatsOverview />

      {/* Templates and Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TemplatesSection />
        <RecentActivitySection />
      </div>
    </div>
  );
};

export default DashboardOverview;
