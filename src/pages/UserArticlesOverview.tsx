import React from 'react';
import { Users } from 'lucide-react';
import UserInvestigationTable from '@/components/admin/UserInvestigationTable';

export default function UserArticlesOverview() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Users className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-3xl font-bold">User Articles Overview</h1>
          <p className="text-muted-foreground">
            Simple overview of all users and their article pipeline status
          </p>
        </div>
      </div>

      <UserInvestigationTable />
    </div>
  );
}