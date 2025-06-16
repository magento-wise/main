
import React from 'react';
import { Target, Users, MessageCircle, Lightbulb, Megaphone, Palette } from 'lucide-react';
import { Strategy, BrandColors } from '../types';
import BadgeList from '../components/BadgeList';
import BrandColorsDisplay from '../components/BrandColorsDisplay';

export const createStrategyCardsConfig = (strategy: Strategy, brandColors: BrandColors) => [
  {
    icon: Target,
    title: 'Content Goals',
    field: 'contentGoals' as keyof Strategy,
    content: strategy.contentGoals || [],
    renderContent: (content: string[]) => <BadgeList items={content} />
  },
  {
    icon: Users,
    title: 'Target Audience',
    field: 'targetAudience' as keyof Strategy,
    content: strategy.targetAudience || '',
    renderContent: (content: string) => (
      <p className="text-gray-300">{content}</p>
    )
  },
  {
    icon: MessageCircle,
    title: 'Tone & Style',
    field: 'toneStyle' as keyof Strategy,
    content: strategy.toneStyle || [],
    renderContent: (content: string[]) => (
      <BadgeList items={content} variant="outline" />
    )
  },
  {
    icon: Lightbulb,
    title: 'Content Topics',
    field: 'contentTopics' as keyof Strategy,
    content: strategy.contentTopics || [],
    renderContent: (content: string[]) => <BadgeList items={content} />
  },
  {
    icon: Megaphone,
    title: 'Call-to-Actions',
    field: 'callToActions' as keyof Strategy,
    content: strategy.callToActions || [],
    renderContent: (content: string[]) => <BadgeList items={content} />
  },
  {
    icon: Palette,
    title: 'Brand Colors & Visual Style',
    field: 'brandColors' as keyof Strategy,
    content: brandColors,
    renderContent: () => (
      <BrandColorsDisplay 
        colors={brandColors} 
        visualStyle={strategy.visualStyle} 
      />
    )
  }
];
