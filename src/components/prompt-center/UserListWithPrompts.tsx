
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users } from 'lucide-react';

const UserListWithPrompts = () => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" />
          User-Specific Prompts
        </CardTitle>
        <CardDescription className="text-gray-300">
          Manage user-specific article writing prompts and preferences.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center text-gray-400 py-8">
          <Users className="w-12 h-12 mx-auto mb-4 text-gray-500" />
          <p>User-specific prompt management coming soon.</p>
          <p className="text-sm mt-2">This will allow customizing prompts for individual users.</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default UserListWithPrompts;
