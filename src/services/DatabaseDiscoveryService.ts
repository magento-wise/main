import { supabase } from '@/integrations/supabase/client';

export interface TableStructure {
  tableName: string;
  columns: Array<{
    column_name: string;
    data_type: string;
    is_nullable: string;
  }>;
}

export interface FieldMapping {
  id?: string;
  title?: string;
  status?: string;
  stage?: string;
  userId?: string;
  customerId?: string;
  createdAt?: string;
  updatedAt?: string;
  videoUrl?: string;
  channelName?: string;
  priority?: string;
  progress?: string;
}

export class DatabaseDiscoveryService {
  private static instance: DatabaseDiscoveryService;
  private discoveredTables: string[] = [];
  private tableStructures: Map<string, TableStructure> = new Map();
  private fieldMappings: Map<string, FieldMapping> = new Map();

  static getInstance(): DatabaseDiscoveryService {
    if (!DatabaseDiscoveryService.instance) {
      DatabaseDiscoveryService.instance = new DatabaseDiscoveryService();
    }
    return DatabaseDiscoveryService.instance;
  }

  private fieldMappings_config = {
    id: ['id', 'uuid', 'article_id', 'content_id', 'item_id'],
    title: ['title', 'article_title', 'content_title', 'name', 'subject', 'suggested_title'],
    status: ['status', 'state', 'processing_status', 'current_status'],
    stage: ['stage', 'processing_stage', 'current_stage', 'phase', 'step'],
    userId: ['user_id', 'customer_id', 'client_id', 'owner_id'],
    customerId: ['customer_id', 'client_id', 'user_id'],
    createdAt: ['created_at', 'date_created', 'timestamp', 'created_date'],
    updatedAt: ['updated_at', 'date_modified', 'last_updated', 'modified_date'],
    videoUrl: ['video_url', 'youtube_url', 'source_url', 'url'],
    channelName: ['channel_name', 'youtube_channel', 'source_channel', 'channel'],
    priority: ['priority', 'business_priority_score', 'queue_position', 'processing_priority'],
    progress: ['progress_percentage', 'completion_percentage', 'progress']
  };

  async discoverPipelineTables(): Promise<string[]> {
    // Use known tables from the database schema instead of dynamic discovery
    const knownTables = [
      'content_queue', 'articles', 'article_previews', 'youtube_channels',
      'processing_events', 'notifications'
    ];

    const existingTables: string[] = [];
    
    // Test each known table by attempting a simple query
    for (const tableName of knownTables) {
      try {
        let result;
        switch (tableName) {
          case 'content_queue':
            result = await supabase.from('content_queue').select('id').limit(1);
            break;
          case 'articles':
            result = await supabase.from('articles').select('id').limit(1);
            break;
          case 'article_previews':
            result = await supabase.from('article_previews').select('id').limit(1);
            break;
          case 'youtube_channels':
            result = await supabase.from('youtube_channels').select('id').limit(1);
            break;
          case 'processing_events':
            result = await supabase.from('processing_events').select('id').limit(1);
            break;
          case 'notifications':
            result = await supabase.from('notifications').select('id').limit(1);
            break;
          default:
            continue;
        }
        
        if (!result.error) {
          existingTables.push(tableName);
          console.log(`✅ Discovered table: ${tableName}`);
        }
      } catch (e) {
        console.log(`❌ Table not accessible: ${tableName}`);
      }
    }

    this.discoveredTables = existingTables;
    return existingTables;
  }

  async analyzeTableStructure(tableName: string): Promise<TableStructure | null> {
    // Use hardcoded table structures based on discovered schema
    const tableStructures: Record<string, TableStructure> = {
      'content_queue': {
        tableName: 'content_queue',
        columns: [
          { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'client_id', data_type: 'uuid', is_nullable: 'YES' },
          { column_name: 'status', data_type: 'character varying', is_nullable: 'YES' },
          { column_name: 'transcript', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'video_id', data_type: 'character varying', is_nullable: 'YES' },
          { column_name: 'video_title', data_type: 'text', is_nullable: 'YES' },
          { column_name: 'channel', data_type: 'character varying', is_nullable: 'YES' },
          { column_name: 'priority', data_type: 'integer', is_nullable: 'YES' },
          { column_name: 'business_priority_score', data_type: 'integer', is_nullable: 'YES' },
          { column_name: 'created_at', data_type: 'timestamp without time zone', is_nullable: 'YES' },
          { column_name: 'processed_at', data_type: 'timestamp without time zone', is_nullable: 'YES' },
          { column_name: 'video_url', data_type: 'text', is_nullable: 'YES' }
        ]
      },
      'articles': {
        tableName: 'articles',
        columns: [
          { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'customer_id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'title', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'content', data_type: 'text', is_nullable: 'YES' },
          { column_name: 'status', data_type: 'text', is_nullable: 'YES' },
          { column_name: 'video_id', data_type: 'text', is_nullable: 'YES' },
          { column_name: 'channel_name', data_type: 'text', is_nullable: 'YES' },
          { column_name: 'created_at', data_type: 'timestamp with time zone', is_nullable: 'YES' },
          { column_name: 'published_at', data_type: 'timestamp with time zone', is_nullable: 'YES' }
        ]
      },
      'article_previews': {
        tableName: 'article_previews',
        columns: [
          { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'user_id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'video_id', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'suggested_title', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'status', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'channel_name', data_type: 'text', is_nullable: 'YES' },
          { column_name: 'video_url', data_type: 'text', is_nullable: 'YES' },
          { column_name: 'created_at', data_type: 'timestamp with time zone', is_nullable: 'NO' },
          { column_name: 'updated_at', data_type: 'timestamp with time zone', is_nullable: 'NO' }
        ]
      },
      'processing_events': {
        tableName: 'processing_events',
        columns: [
          { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'customer_id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'event_type', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'progress_percentage', data_type: 'integer', is_nullable: 'YES' },
          { column_name: 'created_at', data_type: 'timestamp with time zone', is_nullable: 'YES' }
        ]
      },
      'youtube_channels': {
        tableName: 'youtube_channels',
        columns: [
          { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'customer_id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'channel_name', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'channel_url', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'active_status', data_type: 'boolean', is_nullable: 'YES' },
          { column_name: 'articles_generated', data_type: 'integer', is_nullable: 'YES' },
          { column_name: 'created_at', data_type: 'timestamp with time zone', is_nullable: 'YES' }
        ]
      },
      'notifications': {
        tableName: 'notifications',
        columns: [
          { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'user_id', data_type: 'uuid', is_nullable: 'NO' },
          { column_name: 'customer_id', data_type: 'uuid', is_nullable: 'YES' },
          { column_name: 'type', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'title', data_type: 'text', is_nullable: 'NO' },
          { column_name: 'created_at', data_type: 'timestamp with time zone', is_nullable: 'NO' }
        ]
      }
    };

    const structure = tableStructures[tableName];
    if (structure) {
      this.tableStructures.set(tableName, structure);
      return structure;
    }

    console.error(`Table structure not found for: ${tableName}`);
    return null;
  }

  private findField(columns: Array<{column_name: string}>, fieldType: keyof typeof this.fieldMappings_config): string | undefined {
    const possibilities = this.fieldMappings_config[fieldType] || [];
    const found = columns.find(col => 
      possibilities.some(possibility => 
        col.column_name.toLowerCase() === possibility.toLowerCase()
      )
    );
    return found?.column_name;
  }

  async mapTableFields(tableName: string): Promise<FieldMapping> {
    const structure = this.tableStructures.get(tableName) || await this.analyzeTableStructure(tableName);
    
    if (!structure) {
      return {};
    }

    const mapping: FieldMapping = {
      id: this.findField(structure.columns, 'id'),
      title: this.findField(structure.columns, 'title'),
      status: this.findField(structure.columns, 'status'),
      stage: this.findField(structure.columns, 'stage'),
      userId: this.findField(structure.columns, 'userId'),
      customerId: this.findField(structure.columns, 'customerId'),
      createdAt: this.findField(structure.columns, 'createdAt'),
      updatedAt: this.findField(structure.columns, 'updatedAt'),
      videoUrl: this.findField(structure.columns, 'videoUrl'),
      channelName: this.findField(structure.columns, 'channelName'),
      priority: this.findField(structure.columns, 'priority'),
      progress: this.findField(structure.columns, 'progress')
    };

    this.fieldMappings.set(tableName, mapping);
    console.log(`📋 Field mapping for ${tableName}:`, mapping);
    return mapping;
  }

  async initializeDiscovery(): Promise<{
    tables: string[];
    mappings: Map<string, FieldMapping>;
    structures: Map<string, TableStructure>;
  }> {
    console.log('🔍 Starting database discovery...');
    
    const tables = await this.discoverPipelineTables();
    
    // Analyze each discovered table
    for (const table of tables) {
      await this.analyzeTableStructure(table);
      await this.mapTableFields(table);
    }

    console.log(`✅ Discovery complete! Found ${tables.length} pipeline tables`);
    
    return {
      tables: this.discoveredTables,
      mappings: this.fieldMappings,
      structures: this.tableStructures
    };
  }

  getDiscoveredTables(): string[] {
    return this.discoveredTables;
  }

  getFieldMapping(tableName: string): FieldMapping {
    return this.fieldMappings.get(tableName) || {};
  }

  getTableStructure(tableName: string): TableStructure | undefined {
    return this.tableStructures.get(tableName);
  }
}

export const databaseDiscovery = DatabaseDiscoveryService.getInstance();