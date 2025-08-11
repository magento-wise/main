// Restart SystemHealthMonitor Service
// Run this in the browser console to restart the system health monitoring

console.log('🔄 Restarting SystemHealthMonitor...');

// Clear any cached health monitor data
localStorage.removeItem('systemHealthStatus');
localStorage.removeItem('systemHealthAlerts');
localStorage.removeItem('lastHealthCheck');

// Force refresh the health monitor hook
if (window.location.pathname.includes('/admin')) {
  // If on admin page, trigger a page refresh to restart the monitor
  console.log('🔄 Refreshing admin page to restart SystemHealthMonitor...');
  window.location.reload();
} else {
  // If not on admin page, navigate to admin to restart
  console.log('🔄 Navigating to admin page to restart SystemHealthMonitor...');
  window.location.href = '/admin';
}

// Alternative: If you want to stay on current page, you can manually trigger the health check
// This would require the useSystemHealth hook to be available
console.log('✅ SystemHealthMonitor restart initiated');
console.log('📝 Note: The monitor will restart automatically on the next health check cycle (within 30 minutes)');
