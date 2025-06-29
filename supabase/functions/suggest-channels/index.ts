
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🔍 Suggesting channels based on website analysis...')

    const { customerId, targetAudience, contentTopics, industry } = await req.json()

    // Mock suggested channels based on analysis data
    // In a real implementation, this would use YouTube Data API to search for relevant channels
    const mockChannels = [
      {
        channelId: 'UCJhay24LTpO1s4bIZxuIqKw',
        channelName: 'Harvard Business Review',
        subscriberCount: '1.2M',
        description: 'Management tips and business insights for professionals and leaders.',
        relevanceScore: 0.95,
        category: 'Business & Management'
      },
      {
        channelId: 'UC-lHJZR3Gqxm24_Vd_AJ5Yw',
        channelName: 'PewDiePie',
        subscriberCount: '111M',
        description: 'Gaming and entertainment content.',
        relevanceScore: 0.65,
        category: 'Entertainment'
      },
      {
        channelId: 'UCsooa4yRKGN_zEE8iknghZA',
        channelName: 'TED-Ed',
        subscriberCount: '18.6M',
        description: 'Educational content and thought-provoking ideas.',
        relevanceScore: 0.88,
        category: 'Education'
      }
    ]

    // Filter channels based on target audience and content topics
    const relevantChannels = mockChannels.filter(channel => {
      const audienceMatch = targetAudience && 
        (channel.description.toLowerCase().includes(targetAudience.toLowerCase()) ||
         channel.category.toLowerCase().includes(industry?.toLowerCase() || ''))
      
      const topicMatch = contentTopics && contentTopics.some((topic: string) =>
        channel.description.toLowerCase().includes(topic.toLowerCase()) ||
        channel.channelName.toLowerCase().includes(topic.toLowerCase())
      )

      return audienceMatch || topicMatch || channel.relevanceScore > 0.8
    })

    console.log(`✅ Found ${relevantChannels.length} relevant channels for customer ${customerId}`)

    return new Response(
      JSON.stringify({
        success: true,
        channels: relevantChannels.slice(0, 6), // Limit to 6 suggestions
        message: `Found ${relevantChannels.length} channels matching your website content`
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('❌ Channel suggestion failed:', error)
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Failed to suggest channels',
        success: false 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})
