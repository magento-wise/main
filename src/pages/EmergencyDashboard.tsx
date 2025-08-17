import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import SecurityGuard from '@/components/security/SecurityGuard';
import EmergencyProcessingDashboard from '@/components/EmergencyProcessingDashboard';

export default function EmergencyDashboard() {
  const { user } = useAuth();
  
  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Access Denied</h1>
          <p className="text-gray-600">Please log in to access the Emergency Dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <SecurityGuard requireCustomer={true} redirectTo="/dashboard">
      <div className="min-h-screen w-full bg-[#2b0f49] px-6 py-8">
        <div className="mx-auto max-w-7xl">
          <EmergencyProcessingDashboard />
        </div>
      </div>
    </SecurityGuard>
  );
}
