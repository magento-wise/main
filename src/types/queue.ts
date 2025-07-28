export interface SmartQueueItem {
  id: string;
  video_title: string;
  channel?: string;
  customer_name: string;
  customer_plan: string;
  customer_lifetime_value: number;
  business_priority_score: number;
  urgency_level: string;
  estimated_wait_time?: number;
  status?: string;
  queue_position?: number;
  metadata?: {
    featured_image_url?: string;
    [key: string]: any;
  };
  created_at: string;
  updated_at: string;
}

export interface QueueTableProps {
  queueData: SmartQueueItem[] | undefined;
  loading: boolean;
  selectedItems: string[];
  onSelectItem: (itemId: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onPriorityEdit: (item: SmartQueueItem) => void;
  onUrgencyChange: (params: { itemId: string; urgencyLevel: string }) => void;
} 