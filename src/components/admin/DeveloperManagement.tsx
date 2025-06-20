
import React from 'react';
import { useDeveloperData } from './developer-management/hooks/useDeveloperData';
import { useDeveloperActions } from './developer-management/hooks/useDeveloperActions';
import DeveloperInfoBanner from './developer-management/components/DeveloperInfoBanner';
import AddDeveloperForm from './developer-management/components/AddDeveloperForm';
import DevelopersList from './developer-management/components/DevelopersList';

const DeveloperManagement = () => {
  const { data: developers, isLoading } = useDeveloperData();
  const { addDeveloperMutation, removeDeveloperMutation } = useDeveloperActions();

  const handleAddDeveloper = (email: string) => {
    addDeveloperMutation.mutate({ email });
  };

  const handleRemoveDeveloper = (developerId: string) => {
    removeDeveloperMutation.mutate(developerId);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-white">Loading developers...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DeveloperInfoBanner />
      
      <AddDeveloperForm 
        onAddDeveloper={handleAddDeveloper}
        isLoading={addDeveloperMutation.isPending}
      />

      <DevelopersList 
        developers={developers || []}
        onRemoveDeveloper={handleRemoveDeveloper}
        isRemoving={removeDeveloperMutation.isPending}
      />
    </div>
  );
};

export default DeveloperManagement;
