import { supabase } from '@/integrations/supabase/client';

export interface YouTubeChannelData {
  user_id: string;
  channel_name: string;
  subscriber_count: number;
  active_status: boolean;
}

export interface UserReportData {
  user_id: string;
  user_name: string;
  email: string;
  youtube_channel: string;
  subscriber_count: number;
  content_generated: number;
  last_active: string;
  plan_type: string;
  status: string;
  created_date: string;
  total_usage: number;
  channels?: YouTubeChannelData[]; // Optional array of all user's channels
}

export interface ReportsFilters {
  search?: string;
  plan_type?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
  subscriber_min?: number;
  subscriber_max?: number;
  content_min?: number;
  content_max?: number;
  usage_min?: number;
  usage_max?: number;
}

export interface ReportsPagination {
  page: number;
  limit: number;
}

export interface ReportsSort {
  column: keyof UserReportData;
  direction: 'asc' | 'desc';
}

export interface UserReportsResponse {
  data: UserReportData[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Supabase query result types
interface SupabaseUser {
  id: string;
  full_name: string | null;
  email: string | null;
  created_at: string;
  last_login: string | null;
  subscription_plan: string | null;
  account_status: string | null;
  monthly_usage: number | null;
  youtube_channels?: Array<{
    channel_name: string;
    subscriber_count: number;
  }>;
  articles?: Array<{ id: string }>;
}

interface SupabaseChannel {
  user_id: string;
  channel_name: string;
  subscriber_count: number;
  active_status: boolean;
}

interface SupabaseArticle {
  user_id: string;
}

export const fetchUserReports = async (
  filters: ReportsFilters = {},
  pagination: ReportsPagination = { page: 1, limit: 50 },
  sort: ReportsSort = { column: 'last_active', direction: 'desc' }
): Promise<UserReportsResponse> => {
  try {
    // Build the base query with joins
    let query = supabase
      .from('profiles')
      .select(`
        id,
        full_name,
        email,
        created_at,
        last_login,
        subscription_plan,
        account_status,
        monthly_usage,
        youtube_channels!inner(
          channel_name,
          subscriber_count
        ),
        articles(count)
      `, { count: 'exact' });

    // Apply filters with proper type handling
    if (filters.search) {
      query = query.or(`full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%,youtube_channels.channel_name.ilike.%${filters.search}%`);
    }

    // Simplify filtering to avoid type issues
    // if (filters.plan_type) {
    //   query = query.eq('subscription_plan', filters.plan_type);
    // }

    // if (filters.status) {
    //   query = query.eq('account_status', filters.status);
    // }

    if (filters.date_from) {
      query = query.gte('last_login', filters.date_from);
    }

    if (filters.date_to) {
      query = query.lte('last_login', filters.date_to);
    }

    if (filters.subscriber_min !== undefined) {
      query = query.gte('youtube_channels.subscriber_count', filters.subscriber_min);
    }

    if (filters.subscriber_max !== undefined) {
      query = query.lte('youtube_channels.subscriber_count', filters.subscriber_max);
    }

    // Apply sorting
    query = query.order(sort.column, { ascending: sort.direction === 'asc' });

    // Apply pagination
    const from = (pagination.page - 1) * pagination.limit;
    const to = from + pagination.limit - 1;
    query = query.range(from, to);

    const { data, error, count } = await query;

    if (error) {
      console.error('Error fetching user reports:', error);
      throw error;
    }

    // Transform the data to match our interface
    const transformedData: UserReportData[] = (data || []).map((user: SupabaseUser) => ({
      user_id: user.id,
      user_name: user.full_name || 'Unknown User',
      email: user.email || 'No email',
      youtube_channel: user.youtube_channels?.[0]?.channel_name || 'No channel',
      subscriber_count: user.youtube_channels?.[0]?.subscriber_count || 0,
      content_generated: user.articles?.length || 0,
      last_active: user.last_login || user.created_at,
      plan_type: user.subscription_plan || 'Free',
      status: user.account_status || 'Active',
      created_date: user.created_at,
      total_usage: user.monthly_usage || 0,
    }));

    return {
      data: transformedData,
      total: count || 0,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.ceil((count || 0) / pagination.limit),
    };
  } catch (error) {
    console.error('Failed to fetch user reports:', error);
    throw error;
  }
};

// Alternative query for better performance with existing schema
export const fetchUserReportsAlternative = async (
  filters: ReportsFilters = {},
  pagination: ReportsPagination = { page: 1, limit: 50 },
  sort: ReportsSort = { column: 'last_active', direction: 'desc' }
): Promise<UserReportsResponse> => {
  try {
    // First, get customers with their basic info
    let customerQuery = supabase
      .from('customers')
      .select('*', { count: 'exact' });

    // Apply user-level filters
    if (filters.search) {
      customerQuery = customerQuery.or(`full_name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`);
    }

    if (filters.plan_type && ['free', 'premium', 'ltd'].includes(filters.plan_type.toLowerCase())) {
      customerQuery = customerQuery.eq('plan', filters.plan_type.toLowerCase() as 'free' | 'premium' | 'ltd');
    }

    if (filters.status) {
      // Map status to automation_status for now
      customerQuery = customerQuery.eq('automation_status', filters.status.toLowerCase());
    }

    if (filters.date_from) {
      customerQuery = customerQuery.gte('created_at', filters.date_from);
    }

    if (filters.date_to) {
      customerQuery = customerQuery.lte('created_at', filters.date_to);
    }

    // Apply sorting and pagination
    const sortColumn = sort.column === 'last_active' ? 'updated_at' : 
                      sort.column === 'plan_type' ? 'plan' :
                      sort.column === 'status' ? 'automation_status' :
                      sort.column === 'user_name' ? 'full_name' :
                      sort.column;
    
    customerQuery = customerQuery.order(sortColumn, { ascending: sort.direction === 'asc' });
    
    const from = (pagination.page - 1) * pagination.limit;
    const to = from + pagination.limit - 1;
    customerQuery = customerQuery.range(from, to);

    const { data: customers, error: customerError, count } = await customerQuery;

    if (customerError) {
      throw customerError;
    }

    if (!customers || customers.length === 0) {
      return {
        data: [],
        total: 0,
        page: pagination.page,
        limit: pagination.limit,
        totalPages: 0,
      };
    }

    // Get user IDs for additional queries
    const userIds = customers.map(customer => customer.user_id);

    // Fetch YouTube channels for these users (using user_id directly)
    console.log('🔍 Fetching channels for user IDs:', userIds);
    
    const { data: channels, error: channelsError } = await supabase
      .from('youtube_channels')
      .select('user_id, channel_name, subscriber_count, active_status')
      .in('user_id', userIds);

    if (channelsError) {
      console.error('❌ Error fetching channels:', channelsError);
    }

    console.log('📺 Fetched channels data:', {
      total_channels: channels?.length || 0,
      user_ids_requested: userIds.length,
      user_ids_list: userIds,
      channels_by_user: channels?.reduce((acc, ch) => {
        acc[ch.user_id] = (acc[ch.user_id] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      sample_channels: channels?.slice(0, 5)
    });

    // Fetch article counts for these users
    const { data: articleCounts } = await supabase
      .from('articles')
      .select('user_id')
      .in('user_id', userIds);

    // Create lookup maps
    const channelMap = new Map();
    channels?.forEach((channel: SupabaseChannel) => {
      if (!channelMap.has(channel.user_id)) {
        channelMap.set(channel.user_id, []);
      }
      channelMap.get(channel.user_id).push(channel);
    });

    const articleCountMap = new Map();
    articleCounts?.forEach((article: SupabaseArticle) => {
      const count = articleCountMap.get(article.user_id) || 0;
      articleCountMap.set(article.user_id, count + 1);
    });

    // Transform the data - now includes all channels
    const transformedData: UserReportData[] = customers.map(customer => {
      const userChannels = channelMap.get(customer.user_id) || [];
      const totalSubscribers = userChannels.reduce((sum, channel) => sum + (channel.subscriber_count || 0), 0);
      
      // Debug logging
      console.log(`👤 User ${customer.full_name} (${customer.email}):`, {
        user_id: customer.user_id,
        channels_found: userChannels.length,
        channel_names: userChannels.map(ch => ch.channel_name),
        channels_data: userChannels
      });
      
      return {
        user_id: customer.user_id,
        user_name: customer.full_name || 'Unknown User',
        email: customer.email || 'No email',
        youtube_channel: userChannels.length > 0 ? `${userChannels.length} channel${userChannels.length > 1 ? 's' : ''}` : 'No channels',
        subscriber_count: totalSubscribers, // Total across all channels
        content_generated: articleCountMap.get(customer.user_id) || 0,
        last_active: customer.updated_at || customer.created_at,
        plan_type: customer.plan ? customer.plan.charAt(0).toUpperCase() + customer.plan.slice(1) : 'Free',
        status: customer.automation_status ? customer.automation_status.charAt(0).toUpperCase() + customer.automation_status.slice(1) : 'Active',
        created_date: customer.created_at,
        total_usage: 0, // We'll need to add usage tracking later
        channels: userChannels, // Add full channel data for expansion
      };
    });

    return {
      data: transformedData,
      total: count || 0,
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.ceil((count || 0) / pagination.limit),
    };
  } catch (error) {
    console.error('Failed to fetch user reports (alternative):', error);
    throw error;
  }
};