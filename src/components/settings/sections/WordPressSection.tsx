
import React from 'react';
import WordPressConnectionCard from '../WordPressConnectionCard';
import { Customer } from '@/types/customer';
import { WordPressSettings } from '../IntegrationTypes';

interface WordPressSectionProps {
  customer: Customer | null;
  wpSettings: WordPressSettings;
  onWpInputChange: (field: string, value: string) => void;
  onSaveSettings: () => void;
  loading: boolean;
  initialLoad?: boolean;
}

const WordPressSection: React.FC<WordPressSectionProps> = ({
  customer,
  wpSettings,
  onWpInputChange,
  onSaveSettings,
  loading,
  initialLoad = false
}) => {
  return (
    <div className="md:col-span-2 space-y-6">
      <WordPressConnectionCard
        customer={customer}
        wpSettings={wpSettings}
        onWpInputChange={onWpInputChange}
        onSaveSettings={onSaveSettings}
        loading={loading}
        initialLoad={initialLoad}
      />
    </div>
  );
};

export default WordPressSection;
