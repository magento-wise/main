import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
)

interface EngagementPattern {
  hour: number;
  day_of_week: number;
  avg_engagement: number;
  post_count: number;
}

interface SmartScheduleRequest {
  user_id: string;
  article_ids: string[];
  days_ahead?: number;
  max_posts_per_day?: number;
  preferred_time_slots?: number[];
}

interface OptimalTimeSlot {
  datetime: string;
  engagement_score: number;
  confidence: number;
  reasoning: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const { user_id, article_ids, days_ahead = 7, max_posts_per_day = 2, preferred_time_slots }: SmartScheduleRequest = await req.json()

    console.log('Smart scheduling request:', { user_id, article_ids, days_ahead, max_posts_per_day })

    // Get user's customer ID
    const { data: customer, error: customerError } = await supabase
      .from('customers')
      .select('id, wordpress_url, publishing_time, publishing_interval_days')
      .eq('user_id', user_id)
      .single()

    if (customerError) {
      throw new Error(`Customer not found: ${customerError.message}`)
    }

    // Analyze historical publishing performance
    const engagementPatterns = await analyzeEngagementPatterns(customer.id)
    console.log('Engagement patterns found:', engagementPatterns.length)

    // Generate optimal time slots for the next week
    const optimalSlots = generateOptimalTimeSlots(
      engagementPatterns,
      days_ahead,
      max_posts_per_day,
      preferred_time_slots,
      customer.publishing_time
    )

    // Smart schedule articles
    const scheduledArticles = await scheduleArticlesIntelligently(
      article_ids,
      optimalSlots,
      customer.id
    )

    return new Response(
      JSON.stringify({
        success: true,
        scheduled_count: scheduledArticles.length,
        optimal_slots: optimalSlots,
        scheduled_articles: scheduledArticles,
        engagement_insights: {
          total_patterns: engagementPatterns.length,
          best_days: getBestDays(engagementPatterns),
          best_hours: getBestHours(engagementPatterns)
        }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Smart scheduling error:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function analyzeEngagementPatterns(customer_id: string): Promise<EngagementPattern[]> {
  // Get historical publishing data from the last 3 months
  const threeMonthsAgo = new Date()
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3)

  const { data: publishingHistory, error } = await supabase
    .from('publishing_queue')
    .select(`
      scheduled_date,
      published_at,
      article:articles!inner(analytics_data)
    `)
    .eq('customer_id', customer_id)
    .eq('status', 'published')
    .gte('published_at', threeMonthsAgo.toISOString())

  if (error) {
    console.error('Error fetching publishing history:', error)
    return getDefaultEngagementPatterns()
  }

  if (!publishingHistory || publishingHistory.length === 0) {
    console.log('No historical data, using default patterns')
    return getDefaultEngagementPatterns()
  }

  // Analyze patterns by hour and day of week
  const patterns = new Map<string, { total_engagement: number, post_count: number }>()

  publishingHistory.forEach(item => {
    if (item.published_at && item.article?.analytics_data) {
      const publishDate = new Date(item.published_at)
      const hour = publishDate.getHours()
      const dayOfWeek = publishDate.getDay()
      const key = `${hour}-${dayOfWeek}`

      const analytics = item.article.analytics_data as any
      const engagement = calculateEngagementScore(analytics)

      const existing = patterns.get(key) || { total_engagement: 0, post_count: 0 }
      patterns.set(key, {
        total_engagement: existing.total_engagement + engagement,
        post_count: existing.post_count + 1
      })
    }
  })

  // Convert to EngagementPattern array
  const result: EngagementPattern[] = []
  patterns.forEach((value, key) => {
    const [hour, dayOfWeek] = key.split('-').map(Number)
    result.push({
      hour,
      day_of_week: dayOfWeek,
      avg_engagement: value.total_engagement / value.post_count,
      post_count: value.post_count
    })
  })

  return result.length > 0 ? result : getDefaultEngagementPatterns()
}

function calculateEngagementScore(analytics: any): number {
  // Calculate engagement based on available analytics data
  const views = analytics.views || 0
  const likes = analytics.likes || 0
  const comments = analytics.comments || 0
  const shares = analytics.shares || 0

  // Weighted engagement score
  return (views * 1) + (likes * 5) + (comments * 10) + (shares * 15)
}

function getDefaultEngagementPatterns(): EngagementPattern[] {
  // Default patterns based on general social media best practices
  const patterns: EngagementPattern[] = []
  
  // Weekdays 9-11 AM and 2-4 PM are generally good
  const goodHours = [9, 10, 14, 15, 16]
  const weekdays = [1, 2, 3, 4, 5] // Monday to Friday
  
  weekdays.forEach(day => {
    goodHours.forEach(hour => {
      patterns.push({
        hour,
        day_of_week: day,
        avg_engagement: 100 + Math.random() * 50, // Base score with some variation
        post_count: 1
      })
    })
  })

  // Add some weekend patterns with lower scores
  const weekendHours = [10, 11, 15, 16, 19, 20]
  const weekends = [0, 6] // Sunday, Saturday
  
  weekends.forEach(day => {
    weekendHours.forEach(hour => {
      patterns.push({
        hour,
        day_of_week: day,
        avg_engagement: 80 + Math.random() * 30,
        post_count: 1
      })
    })
  })

  return patterns
}

function generateOptimalTimeSlots(
  patterns: EngagementPattern[],
  daysAhead: number,
  maxPostsPerDay: number,
  preferredTimeSlots?: number[],
  userPublishingTime?: string
): OptimalTimeSlot[] {
  const slots: OptimalTimeSlot[] = []
  const now = new Date()

  // Sort patterns by engagement score
  const sortedPatterns = patterns.sort((a, b) => b.avg_engagement - a.avg_engagement)

  for (let dayOffset = 1; dayOffset <= daysAhead; dayOffset++) {
    const targetDate = new Date(now)
    targetDate.setDate(targetDate.getDate() + dayOffset)
    targetDate.setHours(0, 0, 0, 0)

    const dayOfWeek = targetDate.getDay()
    
    // Get best patterns for this day of week
    const dayPatterns = sortedPatterns.filter(p => p.day_of_week === dayOfWeek)
    
    // If no patterns for this day, use top overall patterns
    const availablePatterns = dayPatterns.length > 0 ? dayPatterns : sortedPatterns.slice(0, 5)
    
    let slotsForDay = 0
    
    for (const pattern of availablePatterns) {
      if (slotsForDay >= maxPostsPerDay) break
      
      // Check if this hour matches preferred time slots
      const matchesPreference = !preferredTimeSlots || preferredTimeSlots.includes(pattern.hour)
      if (!matchesPreference) continue

      const slotDateTime = new Date(targetDate)
      slotDateTime.setHours(pattern.hour, Math.floor(Math.random() * 60), 0, 0)
      
      // Skip if time has already passed
      if (slotDateTime <= now) continue
      
      const confidence = Math.min(95, 50 + (pattern.post_count * 10) + (pattern.avg_engagement / 10))
      
      slots.push({
        datetime: slotDateTime.toISOString(),
        engagement_score: Math.round(pattern.avg_engagement),
        confidence: Math.round(confidence),
        reasoning: generateReasoning(pattern, dayOfWeek)
      })
      
      slotsForDay++
    }
  }

  return slots.sort((a, b) => b.engagement_score - a.engagement_score)
}

function generateReasoning(pattern: EngagementPattern, dayOfWeek: number): string {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const dayName = days[dayOfWeek]
  const timeOfDay = getTimeOfDayDescription(pattern.hour)
  
  const reasons = []
  
  if (pattern.avg_engagement > 120) {
    reasons.push('High historical engagement')
  }
  
  if (pattern.hour >= 9 && pattern.hour <= 11) {
    reasons.push('Morning peak hours')
  } else if (pattern.hour >= 14 && pattern.hour <= 16) {
    reasons.push('Afternoon engagement window')
  } else if (pattern.hour >= 19 && pattern.hour <= 21) {
    reasons.push('Evening social media activity')
  }
  
  if (dayOfWeek >= 1 && dayOfWeek <= 5) {
    reasons.push('Weekday professional audience')
  } else {
    reasons.push('Weekend leisure browsing')
  }
  
  if (pattern.post_count > 5) {
    reasons.push('Proven time slot from your history')
  }
  
  return reasons.length > 0 ? reasons.join(', ') : `${dayName} ${timeOfDay} posting`
}

function getTimeOfDayDescription(hour: number): string {
  if (hour < 6) return 'early morning'
  if (hour < 12) return 'morning'
  if (hour < 17) return 'afternoon'
  if (hour < 22) return 'evening'
  return 'night'
}

async function scheduleArticlesIntelligently(
  articleIds: string[],
  optimalSlots: OptimalTimeSlot[],
  customerId: string
): Promise<any[]> {
  const scheduledArticles = []
  
  // Match articles to optimal slots
  for (let i = 0; i < Math.min(articleIds.length, optimalSlots.length); i++) {
    const articleId = articleIds[i]
    const slot = optimalSlots[i]
    
    try {
      // Update the publishing queue with the optimal schedule
      const { data: updated, error } = await supabase
        .from('publishing_queue')
        .update({
          scheduled_date: slot.datetime,
          status: 'scheduled',
          updated_at: new Date().toISOString()
        })
        .eq('article_id', articleId)
        .eq('customer_id', customerId)
        .select()
      
      if (error) {
        console.error('Error scheduling article:', error)
        continue
      }
      
      if (updated && updated.length > 0) {
        scheduledArticles.push({
          article_id: articleId,
          scheduled_for: slot.datetime,
          engagement_score: slot.engagement_score,
          confidence: slot.confidence,
          reasoning: slot.reasoning
        })
      }
    } catch (error) {
      console.error('Error updating article schedule:', error)
    }
  }
  
  return scheduledArticles
}

function getBestDays(patterns: EngagementPattern[]): string[] {
  const dayEngagement = new Map<number, number>()
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  
  patterns.forEach(pattern => {
    const existing = dayEngagement.get(pattern.day_of_week) || 0
    dayEngagement.set(pattern.day_of_week, existing + pattern.avg_engagement)
  })
  
  return Array.from(dayEngagement.entries())
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3)
    .map(([day]) => days[day])
}

function getBestHours(patterns: EngagementPattern[]): number[] {
  const hourEngagement = new Map<number, number>()
  
  patterns.forEach(pattern => {
    const existing = hourEngagement.get(pattern.hour) || 0
    hourEngagement.set(pattern.hour, existing + pattern.avg_engagement)
  })
  
  return Array.from(hourEngagement.entries())
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([hour]) => hour)
}