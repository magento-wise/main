
import React, { useState } from 'react';
import { Strategy, BrandColors } from './types';
import StrategyCard from './components/StrategyCard';
import StrategyActionButtons from './components/StrategyActionButtons';
import { createStrategyCardsConfig } from './config/strategyCardsConfig';
import StrategyEditModal from '../components/StrategyEditModal';

interface Stage2StrategyReviewProps {
  strategy: Strategy;
  brandColors: BrandColors;
  onSaveAndContinue: () => void;
  onGoToAdvanced: () => void;
  onUpdateField: (field: keyof Strategy, value: any) => void;
}

const Stage2StrategyReview: React.FC<Stage2StrategyReviewProps> = ({
  strategy,
  brandColors,
  onSaveAndContinue,
  onGoToAdvanced,
  onUpdateField
}) => {
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingField, setEditingField] = useState<keyof Strategy | null>(null);

  console.log('Stage2StrategyReview props:', { strategy, brandColors });

  const handleEdit = (field: keyof Strategy) => {
    setEditingField(field);
    setEditModalOpen(true);
  };

  // Safety check to ensure strategy exists and has all required fields
  if (!strategy || !strategy.contentGoals || !strategy.toneStyle || !strategy.contentTopics || !strategy.callToActions) {
    return (
      <div className="space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-4">
            Loading Strategy...
          </h1>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Please wait while we prepare your content strategy.
          </p>
        </div>
      </div>
    );
  }

  // Use brandColors from props (which comes from the hook) as the primary source
  const activeBrandColors = brandColors;

  console.log('Active brand colors in Stage2:', activeBrandColors);

  const strategyCards = createStrategyCardsConfig(strategy, activeBrandColors);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-4">
          We've Built Your Content Strategy – Review & Refine
        </h1>
        <p className="text-xl text-gray-300 max-w-3xl mx-auto">
          Here's what we've learned from your website. You can edit anything before we move on.
        </p>
      </div>

      {/* Strategy Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {strategyCards.map((card) => (
          <StrategyCard
            key={card.field}
            icon={card.icon}
            title={card.title}
            field={card.field}
            content={card.content}
            brandColors={activeBrandColors}
            onEdit={handleEdit}
            renderContent={card.renderContent}
          />
        ))}
      </div>

      {/* Action Buttons */}
      <StrategyActionButtons
        brandColors={activeBrandColors}
        onSaveAndContinue={onSaveAndContinue}
        onGoToAdvanced={onGoToAdvanced}
      />

      {/* Edit Modal */}
      <StrategyEditModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        field={editingField}
        strategy={strategy}
        onUpdateField={onUpdateField}
      />
    </div>
  );
};

export default Stage2StrategyReview;
