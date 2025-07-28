import React from 'react';
import { CompactPublishingQueue } from './publishing/CompactPublishingQueue';

interface PublishingQueueArticle {
  id: string;
  title: string;
  content: string;
  customer_id: string;
  status: string;
  workflow_stage: string;
  created_at: string;
  final_approval_at: string;
  scheduled_publish_date: string | null;
  auto_publish_enabled: boolean;
  video_title?: string;
  featured_image_url?: string | null;
}

interface PublishingQueueItem {
  id: string;
  article_id: string;
  customer_id: string;
  user_id: string;
  scheduled_date: string;
  publish_method: string;
  status: string;
  created_at: string;
  updated_at: string;
  wordpress_settings: any;
  article: PublishingQueueArticle;
}

interface PublishingStats {
  total_ready: number;
  total_scheduled: number;
  published_today: number;
  next_publication: string | null;
}

interface PublishingQueueTabProps {
  viewMode: 'list' | 'grid';
}

const PublishingQueueTabContent: React.FC<PublishingQueueTabProps> = ({ viewMode }) => {
  // Use the new compact design
  return <CompactPublishingQueue />;
};

const PublishingQueueTab: React.FC<PublishingQueueTabProps> = ({ viewMode }) => {
  return <PublishingQueueTabContent viewMode={viewMode} />;
};

export default PublishingQueueTab;