
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import HealthCheckHeader from './health-check/HealthCheckHeader';
import HealthCheckContent from './health-check/HealthCheckContent';
import { useChannelHealth } from './health-check/useChannelHealth';

interface ChannelHealthCheckProps {
  onRefresh?: () => void;
}

const ChannelHealthCheck: React.FC<ChannelHealthCheckProps> = ({ onRefresh }) => {
  const {
    issues,
    loading,
    fixing,
    checkChannelHealth,
    fixChannelIssue
  } = useChannelHealth(onRefresh);

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <HealthCheckHeader
        issuesCount={issues.length}
        loading={loading}
        onRefresh={checkChannelHealth}
      />
      <CardContent>
        <HealthCheckContent
          loading={loading}
          issues={issues}
          fixing={fixing}
          onFix={fixChannelIssue}
        />
      </CardContent>
    </Card>
  );
};

export default ChannelHealthCheck;
