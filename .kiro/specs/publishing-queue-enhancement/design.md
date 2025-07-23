# Design Document

## Overview

The Publishing Queue Enhancement transforms the existing pipeline dashboard's publishing stage into a comprehensive publishing control center. This enhancement adds four tabs (Queue, Calendar, Analytics, Settings) with full publishing functionality while maintaining the current gradient background and UI consistency. The design leverages the existing article data structure and extends the current PipelineDashboard component.

## Architecture

### Component Structure
```
PipelineDashboard (Enhanced)
├── PublishingQueueTabs
│   ├── QueueTab (Enhanced from existing QueueTab)
│   ├── CalendarTab (New)
│   ├── AnalyticsTab (New)
│   └── SettingsTab (New)
├── PublishingStatsBar (New)
└── Existing Pipeline Stages (Unchanged)
```

### Data Flow
1. **Article Data Source**: Extends existing `articles` table with publishing-specific fields
2. **Real-time Updates**: Uses Supabase real-time subscriptions for status changes
3. **Publishing Actions**: Integrates with existing WordPress publishing functionality
4. **Scheduling**: New scheduling system with database persistence

## Components and Interfaces

### 1. PublishingStatsBar Component
**Purpose**: Display real-time publishing statistics at the top of the publishing section

**Props Interface**:
```typescript
interface PublishingStatsBarProps {
  readyToPublish: number;
  totalScheduled: number;
  publishedToday: number;
  nextPublication: Date | null;
}
```

**Features**:
- Real-time stat updates using Supabase subscriptions
- Consistent styling with existing stats cards
- Responsive layout matching current design patterns

### 2. Enhanced QueueTab Component
**Purpose**: Manage approved articles with full publishing controls

**Enhanced Article Interface**:
```typescript
interface PublishingArticle extends Article {
  banner_url?: string;
  scheduled_time?: string;
  scheduling_method: 'manual' | 'auto';
  source_channel?: string;
  added_date: string;
  publishing_status: 'ready' | 'scheduled' | 'published';
}
```

**Key Features**:
- Article cards with thumbnail previews (banner images)
- Action buttons: Publish Now, Reschedule, Preview, Remove
- Status badges with color coding
- Drag-and-drop reordering capability
- Bulk selection and actions

### 3. CalendarTab Component
**Purpose**: Visual drag-and-drop scheduling interface

**Props Interface**:
```typescript
interface CalendarTabProps {
  articles: PublishingArticle[];
  onScheduleArticle: (articleId: string, date: Date) => void;
  onRescheduleArticle: (articleId: string, newDate: Date) => void;
  view: 'week' | 'month';
}
```

**Features**:
- Weekly/monthly calendar views
- Drag-and-drop article scheduling
- Color-coded articles (purple=ready, blue=scheduled, green=published)
- Hover previews with article content snippets
- Click-to-publish functionality

### 4. AnalyticsTab Component
**Purpose**: Publishing performance insights and metrics

**Analytics Interface**:
```typescript
interface PublishingAnalytics {
  dailyPublished: { date: string; count: number }[];
  weeklyPublished: { week: string; count: number }[];
  monthlyPublished: { month: string; count: number }[];
  mostViewed?: { title: string; views: number }[];
  mostShared?: { title: string; shares: number }[];
}
```

**Features**:
- Simple chart visualizations using existing chart libraries
- Publishing frequency metrics
- Performance indicators (if analytics integration available)
- Export functionality for reports

### 5. SettingsTab Component
**Purpose**: Configure publishing preferences and integrations

**Settings Interface**:
```typescript
interface PublishingSettings {
  defaultMethod: 'manual' | 'scheduled';
  dailyLimit: number;
  weeklyLimit: number;
  wordpressConfig: {
    url: string;
    token: string;
    connected: boolean;
  };
  fallbackHandling: {
    autoPublishOnFailure: boolean;
    retryAttempts: number;
    notificationEmail: string;
  };
}
```

**Features**:
- Publishing method preferences
- Rate limiting controls
- WordPress integration management
- Fallback and error handling configuration

## Data Models

### Enhanced Articles Table Schema
```sql
-- Add new columns to existing articles table
ALTER TABLE articles ADD COLUMN IF NOT EXISTS scheduled_time TIMESTAMP;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS scheduling_method VARCHAR(10) DEFAULT 'manual';
ALTER TABLE articles ADD COLUMN IF NOT EXISTS source_channel VARCHAR(255);
ALTER TABLE articles ADD COLUMN IF NOT EXISTS banner_url TEXT;
ALTER TABLE articles ADD COLUMN IF NOT EXISTS publishing_priority INTEGER DEFAULT 5;

-- Create publishing_schedule table
CREATE TABLE publishing_schedule (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id UUID REFERENCES articles(id) ON DELETE CASCADE,
  scheduled_time TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  status VARCHAR(20) DEFAULT 'scheduled'
);

-- Create publishing_settings table
CREATE TABLE publishing_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  default_method VARCHAR(10) DEFAULT 'manual',
  daily_limit INTEGER DEFAULT 5,
  weekly_limit INTEGER DEFAULT 25,
  wordpress_url TEXT,
  wordpress_token TEXT,
  auto_publish_on_failure BOOLEAN DEFAULT false,
  retry_attempts INTEGER DEFAULT 3,
  notification_email TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Publishing Analytics Schema
```sql
CREATE TABLE publishing_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  articles_published INTEGER DEFAULT 0,
  articles_scheduled INTEGER DEFAULT 0,
  total_views INTEGER DEFAULT 0,
  total_shares INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);
```

## Error Handling

### Publishing Failures
1. **WordPress Connection Issues**: Retry mechanism with exponential backoff
2. **Rate Limiting**: Queue management with respect to daily/weekly limits
3. **Content Validation**: Pre-publish checks for required fields
4. **Network Failures**: Offline queue with sync when connection restored

### User Experience
- Loading states for all async operations
- Toast notifications for success/error feedback
- Graceful degradation when external services unavailable
- Undo functionality for accidental actions

## Testing Strategy

### Unit Tests
- Component rendering with various data states
- Publishing action handlers
- Date/time scheduling logic
- Settings validation and persistence

### Integration Tests
- WordPress publishing workflow
- Calendar drag-and-drop functionality
- Real-time stats updates
- Database operations for scheduling

### End-to-End Tests
- Complete publishing workflow from queue to published
- Calendar scheduling and rescheduling
- Settings configuration and application
- Analytics data generation and display

## Performance Considerations

### Optimization Strategies
1. **Lazy Loading**: Load calendar data only when tab is active
2. **Pagination**: Implement virtual scrolling for large article lists
3. **Caching**: Cache publishing settings and frequently accessed data
4. **Real-time Subscriptions**: Efficient Supabase subscriptions with proper cleanup

### Scalability
- Database indexing on frequently queried fields (status, scheduled_time)
- Batch operations for bulk publishing actions
- Efficient calendar rendering for large date ranges
- Optimistic UI updates for better perceived performance

## Security Considerations

### Data Protection
- Row Level Security (RLS) policies for all new tables
- Secure WordPress token storage and encryption
- Input validation for all user-provided data
- Rate limiting to prevent abuse

### Access Control
- Admin-only access to publishing settings
- User-specific article access controls
- Audit logging for publishing actions
- Secure API endpoints for external integrations