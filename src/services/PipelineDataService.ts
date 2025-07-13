import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { databaseDiscovery, FieldMapping } from './DatabaseDiscoveryService';
import { adaptiveQueryBuilder, PipelineOverview, PipelineItem } from './AdaptiveQueryBuilder';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';

export interface PipelineData {
  overview: PipelineOverview;
  items: PipelineItem[];
  tables: string[];
  mappings: Record<string, FieldMapping>;
  loading: boolean;
  error: string | null;
  lastUpdated: Date;
}

export interface RealtimeSubscription {
  channel: any;
  tableName: string;
}

export class PipelineDataService {
  private static instance: PipelineDataService;
  private subscriptions: RealtimeSubscription[] = [];
  private updateCallbacks: Set<() => void> = new Set();

  static getInstance(): PipelineDataService {
    if (!PipelineDataService.instance) {
      PipelineDataService.instance = new PipelineDataService();
    }
    return PipelineDataService.instance;
  }

  registerUpdateCallback(callback: () => void) {
    this.updateCallbacks.add(callback);
    return () => this.updateCallbacks.delete(callback);
  }

  private notifyUpdates() {
    this.updateCallbacks.forEach(callback => callback());
  }

  async initializeDiscovery() {
    try {
      const result = await databaseDiscovery.initializeDiscovery();
      console.log('🔍 Pipeline discovery completed:', result);
      return result;
    } catch (error) {
      console.error('❌ Discovery failed:', error);
      throw error;
    }
  }

  setupRealtimeSubscriptions(discoveredTables: string[]) {
    // Clean up existing subscriptions
    this.cleanupSubscriptions();

    console.log('🔄 Setting up real-time subscriptions for:', discoveredTables);

    for (const tableName of discoveredTables) {
      try {
        const channel = supabase
          .channel(`pipeline-${tableName}-updates`)
          .on('postgres_changes', {
            event: '*',
            schema: 'public',
            table: tableName as any // Type assertion for dynamic table names
          }, (payload) => {
            console.log(`📡 Real-time update from ${tableName}:`, payload);
            this.handleTableUpdate(tableName, payload);
          })
          .subscribe();

        this.subscriptions.push({ channel, tableName });
        console.log(`✅ Subscribed to ${tableName} updates`);
      } catch (error) {
        console.error(`❌ Failed to subscribe to ${tableName}:`, error);
      }
    }
  }

  private handleTableUpdate(tableName: string, payload: any) {
    console.log(`🔄 Processing update from ${tableName}:`, payload.eventType);
    
    // Notify components about the update
    this.notifyUpdates();
    
    // Dispatch custom event for other parts of the app
    window.dispatchEvent(new CustomEvent('pipeline-update', {
      detail: { 
        table: tableName, 
        event: payload.eventType,
        data: payload.new || payload.old 
      }
    }));
  }

  async loadPipelineData(userId: string, customerId?: string): Promise<PipelineData> {
    try {
      console.log('📊 Loading pipeline data for user:', userId);
      
      const { tables, mappings } = await this.initializeDiscovery();
      
      if (tables.length === 0) {
        console.log('📭 No pipeline tables found, using mock data');
        return this.createMockData();
      }

      // Determine which user ID to use based on table structure
      const effectiveUserId = customerId || userId;
      const mainTable = tables[0]; // Use first discovered table as primary
      const fieldMapping = mappings.get(mainTable) || {};

      console.log(`📋 Using table: ${mainTable} with mapping:`, fieldMapping);

      // Load overview and items in parallel
      const [overview, items] = await Promise.all([
        adaptiveQueryBuilder.buildPipelineOverview(mainTable, fieldMapping, effectiveUserId),
        adaptiveQueryBuilder.buildArticlesList(mainTable, fieldMapping, effectiveUserId)
      ]);

      // Set up real-time subscriptions
      this.setupRealtimeSubscriptions(tables);

      const mappingsObject: Record<string, FieldMapping> = {};
      mappings.forEach((mapping, tableName) => {
        mappingsObject[tableName] = mapping;
      });

      return {
        overview,
        items,
        tables,
        mappings: mappingsObject,
        loading: false,
        error: null,
        lastUpdated: new Date()
      };

    } catch (error) {
      console.error('❌ Error loading pipeline data:', error);
      return {
        overview: { total: 0, statusCounts: {}, recentActivity: 0, processingProgress: 0 },
        items: [],
        tables: [],
        mappings: {},
        loading: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        lastUpdated: new Date()
      };
    }
  }

  private createMockData(): PipelineData {
    const mockOverview: PipelineOverview = {
      total: 12,
      statusCounts: {
        'pending': 3,
        'processing': 5,
        'approved': 2,
        'completed': 2
      },
      recentActivity: 4,
      processingProgress: 65
    };

    const mockItems: PipelineItem[] = [
      {
        id: 'mock-1',
        title: 'How to Build Better React Components',
        status: 'extracting',
        stage: 'analysis',
        priority: 75,
        progress: 40,
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        videoUrl: 'https://youtube.com/watch?v=example1',
        channelName: 'React Mastery',
        metadata: { tableName: 'mock', originalData: {} }
      },
      {
        id: 'mock-2',
        title: 'Advanced TypeScript Patterns',
        status: 'generating',
        stage: 'final_approval',
        priority: 85,
        progress: 80,
        createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        videoUrl: 'https://youtube.com/watch?v=example2',
        channelName: 'TypeScript Pro',
        metadata: { tableName: 'mock', originalData: {} }
      },
      {
        id: 'mock-3',
        title: 'Database Design Best Practices',
        status: 'ready',
        stage: 'input',
        priority: 60,
        progress: 10,
        createdAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        videoUrl: 'https://youtube.com/watch?v=example3',
        channelName: 'Database Weekly',
        metadata: { tableName: 'mock', originalData: {} }
      },
      {
        id: 'mock-4',
        title: 'Essential Security Best Practices',
        status: 'needs-review',
        stage: 'approval',
        priority: 90,
        progress: 95,
        createdAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        videoUrl: 'https://youtube.com/watch?v=example4',
        channelName: 'Security Pro',
        metadata: { tableName: 'mock', originalData: {} }
      },
      {
        id: 'mock-5',
        title: 'Modern API Development Guide',
        status: 'scheduled',
        stage: 'publishing',
        priority: 70,
        progress: 100,
        createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
        videoUrl: 'https://youtube.com/watch?v=example5',
        channelName: 'API Masters',
        metadata: { tableName: 'mock', originalData: {} }
      }
    ];

    return {
      overview: mockOverview,
      items: mockItems,
      tables: ['mock_data'],
      mappings: { mock_data: {} },
      loading: false,
      error: null,
      lastUpdated: new Date()
    };
  }

  cleanupSubscriptions() {
    console.log('🧹 Cleaning up real-time subscriptions');
    this.subscriptions.forEach(({ channel, tableName }) => {
      try {
        supabase.removeChannel(channel);
        console.log(`✅ Unsubscribed from ${tableName}`);
      } catch (error) {
        console.error(`❌ Error unsubscribing from ${tableName}:`, error);
      }
    });
    this.subscriptions = [];
  }
}

// React Hook for using the pipeline data service
export function usePipelineData() {
  const { user } = useAuth();
  const { data: customer } = useCustomerData(user, false);
  const [pipelineData, setPipelineData] = useState<PipelineData>({
    overview: { total: 0, statusCounts: {}, recentActivity: 0, processingProgress: 0 },
    items: [],
    tables: [],
    mappings: {},
    loading: true,
    error: null,
    lastUpdated: new Date()
  });

  const pipelineService = PipelineDataService.getInstance();

  const refreshData = useCallback(async () => {
    if (!user) return;

    setPipelineData(prev => ({ ...prev, loading: true, error: null }));

    try {
      const data = await pipelineService.loadPipelineData(user.id, customer?.id);
      setPipelineData(data);
    } catch (error) {
      setPipelineData(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Failed to load pipeline data'
      }));
    }
  }, [user, customer, pipelineService]);

  // Register for real-time updates
  useEffect(() => {
    if (!user) return;

    const unregister = pipelineService.registerUpdateCallback(() => {
      console.log('🔄 Pipeline data updated, refreshing...');
      refreshData();
    });

    return () => {
      unregister();
    };
  }, [user, refreshData, pipelineService]);

  // Initial data load
  useEffect(() => {
    refreshData();
  }, [refreshData]);

  // Cleanup subscriptions on unmount
  useEffect(() => {
    return () => {
      pipelineService.cleanupSubscriptions();
    };
  }, [pipelineService]);

  return {
    ...pipelineData,
    refresh: refreshData
  };
}

export const pipelineDataService = PipelineDataService.getInstance();