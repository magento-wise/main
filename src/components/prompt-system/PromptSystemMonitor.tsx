import { getPromptMonitorDashboard } from '@/lib/prompt-system/prompt-monitoring';
import { useEffect, useState } from 'react';

export default function PromptSystemMonitor({ userEmail }: { userEmail: string }) {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (userEmail !== 'yacov@ygl.co.il') return;
    const fetchData = () => setData(getPromptMonitorDashboard());
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [userEmail]);

  if (userEmail !== 'yacov@ygl.co.il') return null;

  if (!data) return <div>Loading prompt system data...</div>;

  return (
    <div className="prompt-monitor">
      <h2>🔐 Prompt System Status</h2>
      <p>Status: <strong>{data.recentViolations >= 5 ? 'CRITICAL' : data.recentViolations > 0 ? 'WARNING' : 'HEALTHY'}</strong></p>
      <p>Total Violations: {data.totalViolations}</p>
      <p>Recent Violations: {data.recentViolations}</p>
      <p>Average Confidence: {Math.round(data.averageConfidence)}%</p>
      <h3>Top Violation Locations</h3>
      <ul>{data.topLocations.map(loc => <li key={loc.location}>{loc.location}: {loc.count}</li>)}</ul>
      <h3>Recent Alerts</h3>
      <ul>{data.recentAlerts.map((a, i) => (
        <li key={i}>{a.timestamp} - {a.location} ({a.confidence}%)</li>
      ))}</ul>
    </div>
  );
}