
import { supabase } from '@/integrations/supabase/client'

export class AnalysisService {
  
  static async analyzeWebsite(websiteUrl, customerId) {
    try {
      // Get the current session for authentication
      const { data: { session }, error: sessionError } = await supabase.auth.getSession()
      
      if (sessionError || !session) {
        throw new Error('User must be authenticated')
      }

      // Call the Edge Function
      const { data, error } = await supabase.functions.invoke('analyze-website', {
        body: {
          websiteUrl,
          customerId
        }
      })

      if (error) {
        throw new Error(error.message || 'Failed to analyze website')
      }

      return data

    } catch (error) {
      console.error('Analysis service error:', error)
      throw error
    }
  }

  static async updateStrategy(customerId, updatedStrategy) {
    try {
      // For now, just return the updated strategy
      // Later we can create another Edge Function if needed
      return {
        success: true,
        strategy: updatedStrategy,
        updated_at: new Date().toISOString()
      }

    } catch (error) {
      console.error('Update service error:', error)
      throw error
    }
  }
}
