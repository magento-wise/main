import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface StageData {
  name: string;
  table_name: string;
  field_name: string;
  articles_count: number;
  articles: any[];
}

interface PipelineData {
  stages: StageData[];
  totalArticles: number;
  lastRefresh: string;
}

interface ProcessInfo {
  name: string;
  process: string[];
  conditions: string[];
}

const getStageData = async (stageName: string, tableName: string, condition: string): Promise<StageData> => {
  try {
    let query = supabase.from(tableName).select('*');
    
    // Apply the condition based on the stage
    switch (stageName) {
      case 'New Suggestions':
        query = query.eq('status', 'pending');
        break;
      case 'Queued for Generation':
        query = query.eq('workflow_stage', 'queued_for_generation');
        break;
      case 'Generating Full Article':
        query = query.eq('workflow_stage', 'generating_full_article');
        break;
      case 'Awaiting Final Approval':
        query = query.eq('workflow_stage', 'awaiting_final_approval');
        break;
      case 'Queued for Publishing':
        query = query.eq('workflow_stage', 'queued_for_publishing');
        break;
      case 'Published':
        query = query.eq('workflow_stage', 'published');
        break;
      case 'Rejected':
        query = query.eq('workflow_stage', 'rejected');
        break;
      default:
        // Default query
        break;
    }
    
    const { data: articles, error } = await query;
    
    if (error) {
      console.error(`Error fetching ${stageName}:`, error);
      return {
        name: stageName,
        table_name: tableName,
        field_name: condition,
        articles_count: 0,
        articles: []
      };
    }
    
    return {
      name: stageName,
      table_name: tableName,
      field_name: condition,
      articles_count: articles?.length || 0,
      articles: articles || []
    };
    
  } catch (error) {
    console.error(`Error in getStageData for ${stageName}:`, error);
    return {
      name: stageName,
      table_name: tableName,
      field_name: condition,
      articles_count: 0,
      articles: []
    };
  }
};

const getProcessInfo = (): ProcessInfo[] => {
  return [
    {
      name: 'New Suggestions',
      process: [
        'YouTube channel monitoring',
        'Video content analysis',
        'Article preview generation',
        'Quality assessment'
      ],
      conditions: [
        'status = pending',
        'has_content = false',
        'workflow_stage IS NULL'
      ]
    },
    {
      name: 'Queued for Generation',
      process: [
        'Queue management',
        'Priority assignment',
        'AI processing preparation'
      ],
      conditions: [
        'workflow_stage = queued_for_generation',
        'status = pending'
      ]
    },
    {
      name: 'Generating Full Article',
      process: [
        'AI content generation',
        'SEO optimization',
        'Content structuring',
        'Quality validation'
      ],
      conditions: [
        'workflow_stage = generating_full_article',
        'status = generating'
      ]
    },
    {
      name: 'Awaiting Final Approval',
      process: [
        'Content review',
        'Quality check',
        'Approval workflow'
      ],
      conditions: [
        'workflow_stage = awaiting_final_approval',
        'status = pending'
      ]
    },
    {
      name: 'Queued for Publishing',
      process: [
        'Publishing preparation',
        'Banner generation',
        'SEO finalization'
      ],
      conditions: [
        'workflow_stage = queued_for_publishing',
        'status = pending'
      ]
    },
    {
      name: 'Published',
      process: [
        'Article publishing',
        'SEO deployment',
        'Analytics tracking'
      ],
      conditions: [
        'workflow_stage = published',
        'status = published'
      ]
    },
    {
      name: 'Rejected',
      process: [
        'Quality review',
        'Rejection logging',
        'Feedback collection'
      ],
      conditions: [
        'workflow_stage = rejected',
        'status = rejected'
      ]
    }
  ];
};

export async function GET(request: NextRequest) {
  try {
    console.log('🔧 Fetching real pipeline data...');
    
    // Get user from request headers or session
    const user = {
      id: 'system-admin',
      email: 'yacov@ygl.co.il'
    };
    
    // Fetch real data from all stages
    const stages = await Promise.all([
      getStageData('New Suggestions', 'article_previews', 'status = pending'),
      getStageData('Queued for Generation', 'articles', 'workflow_stage = queued_for_generation'),
      getStageData('Generating Full Article', 'articles', 'workflow_stage = generating_full_article'),
      getStageData('Awaiting Final Approval', 'articles', 'workflow_stage = awaiting_final_approval'),
      getStageData('Queued for Publishing', 'articles', 'workflow_stage = queued_for_publishing'),
      getStageData('Published', 'articles', 'workflow_stage = published'),
      getStageData('Rejected', 'articles', 'workflow_stage = rejected')
    ]);
    
    // Calculate total articles
    const totalArticles = stages.reduce((sum, stage) => sum + stage.articles_count, 0);
    
    // Get process info
    const processInfo = getProcessInfo();
    
    const response = {
      exportTimestamp: new Date().toISOString(),
      user,
      pipelineData: {
        stages,
        totalArticles,
        lastRefresh: new Date().toISOString()
      },
      processInfo
    };
    
    console.log('✅ Real pipeline data fetched:', {
      totalArticles,
      stages: stages.map(s => ({ name: s.name, count: s.articles_count }))
    });
    
    return NextResponse.json(response);
    
  } catch (error) {
    console.error('❌ Error fetching pipeline data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch pipeline data', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
} 