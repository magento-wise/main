
import React from 'react';
import { useDashboardData } from '@/hooks/admin/useDashboardData';
import { useRevenueData } from '@/hooks/admin/useRevenueData';
import { usePlanDistribution } from '@/hooks/admin/usePlanDistribution';
import { useRecentActivity } from '@/hooks/admin/useRecentActivity';
import SystemStatusBanner from './dashboard/SystemStatusBanner';
import KPICards from './dashboard/KPICards';
import RevenueChart from './dashboard/RevenueChart';
import PlanDistributionChart from './dashboard/PlanDistributionChart';
import ActivityFeed from './dashboard/ActivityFeed';

const DashboardOverview = () => {
  const { data: dashboardData, isLoading } = useDashboardData();
  const { data: revenueData } = useRevenueData(dashboardData);
  const { data: planDistribution } = usePlanDistribution(dashboardData);
  const { data: recentActivity } = useRecentActivity(dashboardData);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* System Status Banner */}
      <SystemStatusBanner />

      {/* Real KPI Cards */}
      <KPICards dashboardData={dashboardData} />

      {/* Real Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RevenueChart revenueData={revenueData} />
        <PlanDistributionChart planDistribution={planDistribution} />
      </div>

      {/* Real Activity Feed */}
      <ActivityFeed recentActivity={recentActivity} />
    </div>
  );
};

export default DashboardOverview;
