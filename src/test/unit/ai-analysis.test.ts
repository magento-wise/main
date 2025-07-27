import { describe, it, expect, vi } from 'vitest'

// Mock AI analysis functions
const analyzeSentiment = (text: string) => {
  const positiveWords = ['טוב', 'מעולה', 'נהדר', 'כן', 'בסדר', 'מעוניין', 'מתאים']
  const negativeWords = ['לא', 'רע', 'בעיה', 'קשה', 'יקר', 'לא מעוניין', 'לא מתאים']
  
  const words = text.toLowerCase().split(/\s+/)
  let positiveScore = 0
  let negativeScore = 0
  
  words.forEach(word => {
    if (positiveWords.some(pw => word.includes(pw))) positiveScore++
    if (negativeWords.some(nw => word.includes(nw))) negativeScore++
  })
  
  const totalScore = positiveScore - negativeScore
  const confidence = Math.min((Math.abs(totalScore) / words.length) * 10, 1)
  
  return {
    overall_sentiment: totalScore > 0 ? 'positive' : totalScore < 0 ? 'negative' : 'neutral',
    confidence: Math.max(confidence, 0.1),
    positive_score: positiveScore,
    negative_score: negativeScore
  }
}

const detectSalesTechniques = (transcript: string) => {
  const techniques = {
    rapport_building: ['שלום', 'איך אתה', 'נעים להכיר', 'אני מבין'],
    needs_assessment: ['מה אתה מחפש', 'איך זה עובד אצלכם', 'מה חשוב לך', 'מה הצרכים'],
    objection_handling: ['אני מבין את החשש', 'בוא נבדוק', 'יש לי פתרון', 'מה אם'],
    closing: ['אז מה אתה אומר', 'בוא נתחיל', 'נסגור על זה', 'מתי נוכל'],
    value_proposition: ['החיסכון', 'התועלת', 'הערך', 'הרווח'],
    urgency_creation: ['הצעה מוגבלת', 'רק השבוע', 'עד סוף החודש', 'כמות מוגבלת']
  }
  
  const detectedTechniques = []
  const transcript_lower = transcript.toLowerCase()
  
  for (const [technique, keywords] of Object.entries(techniques)) {
    const found = keywords.some(keyword => transcript_lower.includes(keyword))
    if (found) {
      detectedTechniques.push(technique)
    }
  }
  
  return detectedTechniques
}

const identifyObjections = (transcript: string) => {
  const objectionPatterns = {
    price_concern: ['יקר', 'עולה הרבה', 'לא בתקציב', 'מחיר גבוה'],
    time_concern: ['אין זמן', 'עסוק', 'לא עכשיו', 'אחר כך'],
    authority_concern: ['צריך לשאול', 'לא מחליט לבד', 'הבוס', 'הנהלה'],
    need_concern: ['לא צריך', 'לא מתאים', 'יש לנו כבר', 'עובד טוב'],
    trust_concern: ['לא מכיר', 'לא בטוח', 'צריך לחשוב', 'נשמע חשוד']
  }
  
  const identifiedObjections = []
  const transcript_lower = transcript.toLowerCase()
  
  for (const [objection, patterns] of Object.entries(objectionPatterns)) {
    const found = patterns.some(pattern => transcript_lower.includes(pattern))
    if (found) {
      identifiedObjections.push(objection)
    }
  }
  
  return identifiedObjections
}

const calculateTalkTimeRatio = (transcript: string, speakers: string[]) => {
  const segments = transcript.split('\n').filter(line => line.trim())
  let agentTime = 0
  let customerTime = 0
  
  segments.forEach(segment => {
    const words = segment.split(/\s+/).length
    if (segment.includes('Agent:') || segment.includes('נציג:')) {
      agentTime += words
    } else if (segment.includes('Customer:') || segment.includes('לקוח:')) {
      customerTime += words
    }
  })
  
  const totalTime = agentTime + customerTime
  
  return {
    agent_talk_ratio: totalTime > 0 ? agentTime / totalTime : 0.5,
    customer_talk_ratio: totalTime > 0 ? customerTime / totalTime : 0.5,
    total_words: totalTime,
    balance_score: Math.abs(0.5 - (agentTime / totalTime)) // 0 = perfect balance, 0.5 = one person talks all the time
  }
}

const generateOverallScore = (analysis: any) => {
  let score = 5 // Base score
  
  // Sentiment impact
  if (analysis.sentiment?.overall_sentiment === 'positive') {
    score += 2
  } else if (analysis.sentiment?.overall_sentiment === 'negative') {
    score -= 2
  }
  
  // Sales techniques impact
  const techniqueCount = analysis.sales_techniques?.length || 0
  score += Math.min(techniqueCount * 0.5, 2)
  
  // Talk time balance impact
  const balanceScore = analysis.talk_time?.balance_score || 0.5
  score += (0.5 - balanceScore) * 2 // Better balance = higher score
  
  // Objections handling impact
  const objectionCount = analysis.objections?.length || 0
  score -= objectionCount * 0.3 // More objections = lower score (if not handled well)
  
  return Math.max(1, Math.min(10, Math.round(score * 10) / 10))
}

describe('AI Analysis Functions', () => {
  describe('analyzeSentiment', () => {
    it('should detect positive sentiment', () => {
      const text = 'שלום, זה נשמע טוב מאוד ואני מעוניין בהצעה הזאת'
      const result = analyzeSentiment(text)
      
      expect(result.overall_sentiment).toBe('positive')
      expect(result.confidence).toBeGreaterThan(0)
      expect(result.positive_score).toBeGreaterThan(0)
    })

    it('should detect negative sentiment', () => {
      const text = 'לא, זה לא מתאים לי ויקר מדי, יש לי בעיה עם זה'
      const result = analyzeSentiment(text)
      
      expect(result.overall_sentiment).toBe('negative')
      expect(result.confidence).toBeGreaterThan(0)
      expect(result.negative_score).toBeGreaterThan(0)
    })

    it('should detect neutral sentiment', () => {
      const text = 'אני צריך לחשוב על זה ולבדוק עם הצוות'
      const result = analyzeSentiment(text)
      
      expect(result.overall_sentiment).toBe('neutral')
      expect(result.confidence).toBeGreaterThanOrEqual(0.1)
    })

    it('should handle empty text', () => {
      const result = analyzeSentiment('')
      
      expect(result.overall_sentiment).toBe('neutral')
      expect(result.confidence).toBe(0.1)
      expect(result.positive_score).toBe(0)
      expect(result.negative_score).toBe(0)
    })
  })

  describe('detectSalesTechniques', () => {
    it('should detect rapport building', () => {
      const transcript = 'שלום, איך אתה? נעים להכיר אותך'
      const techniques = detectSalesTechniques(transcript)
      
      expect(techniques).toContain('rapport_building')
    })

    it('should detect needs assessment', () => {
      const transcript = 'מה אתה מחפש בדיוק? איך זה עובד אצלכם כרגע?'
      const techniques = detectSalesTechniques(transcript)
      
      expect(techniques).toContain('needs_assessment')
    })

    it('should detect closing techniques', () => {
      const transcript = 'אז מה אתה אומר, בוא נתחיל השבוע?'
      const techniques = detectSalesTechniques(transcript)
      
      expect(techniques).toContain('closing')
    })

    it('should detect multiple techniques', () => {
      const transcript = 'שלום, מה אתה מחפש? אז מה אתה אומר?'
      const techniques = detectSalesTechniques(transcript)
      
      expect(techniques).toContain('rapport_building')
      expect(techniques).toContain('needs_assessment')
      expect(techniques).toContain('closing')
      expect(techniques.length).toBeGreaterThanOrEqual(3)
    })

    it('should return empty array for no techniques', () => {
      const transcript = 'זה טקסט רגיל ללא טכניקות מכירה'
      const techniques = detectSalesTechniques(transcript)
      
      expect(techniques).toEqual([])
    })
  })

  describe('identifyObjections', () => {
    it('should identify price objections', () => {
      const transcript = 'זה יקר מדי, לא בתקציב שלי'
      const objections = identifyObjections(transcript)
      
      expect(objections).toContain('price_concern')
    })

    it('should identify time objections', () => {
      const transcript = 'אין לי זמן עכשיו, אני עסוק מאוד'
      const objections = identifyObjections(transcript)
      
      expect(objections).toContain('time_concern')
    })

    it('should identify authority objections', () => {
      const transcript = 'צריך לשאול את הבוס, לא מחליט לבד'
      const objections = identifyObjections(transcript)
      
      expect(objections).toContain('authority_concern')
    })

    it('should identify multiple objections', () => {
      const transcript = 'זה יקר ואין לי זמן, צריך לשאול את הנהלה'
      const objections = identifyObjections(transcript)
      
      expect(objections).toContain('price_concern')
      expect(objections).toContain('time_concern')
      expect(objections).toContain('authority_concern')
    })

    it('should return empty array for no objections', () => {
      const transcript = 'זה נשמע מעולה, אני מעוניין'
      const objections = identifyObjections(transcript)
      
      expect(objections).toEqual([])
    })
  })

  describe('calculateTalkTimeRatio', () => {
    it('should calculate talk time ratio correctly', () => {
      const transcript = `
        Agent: שלום, איך אתה היום?
        Customer: שלום, אני בסדר תודה
        Agent: אני מתקשר בנוגע להצעה החדשה שלנו
        Customer: כן, אני מעוניין לשמוע
      `
      
      const result = calculateTalkTimeRatio(transcript, ['Agent', 'Customer'])
      
      expect(result).toHaveProperty('agent_talk_ratio')
      expect(result).toHaveProperty('customer_talk_ratio')
      expect(result).toHaveProperty('total_words')
      expect(result).toHaveProperty('balance_score')
      
      expect(result.agent_talk_ratio + result.customer_talk_ratio).toBeCloseTo(1, 2)
      expect(result.total_words).toBeGreaterThan(0)
    })

    it('should handle agent-heavy conversation', () => {
      const transcript = `
        Agent: שלום, איך אתה היום? אני מתקשר בנוגע להצעה החדשה שלנו לשירות המתקדם
        Customer: כן
        Agent: אז בעצם המוצר שלנו מציע פתרון מלא לכל הצרכים שלכם
      `
      
      const result = calculateTalkTimeRatio(transcript, ['Agent', 'Customer'])
      
      expect(result.agent_talk_ratio).toBeGreaterThan(result.customer_talk_ratio)
      expect(result.balance_score).toBeGreaterThan(0.2) // Poor balance
    })

    it('should handle empty transcript', () => {
      const result = calculateTalkTimeRatio('', [])
      
      expect(result.agent_talk_ratio).toBe(0.5)
      expect(result.customer_talk_ratio).toBe(0.5)
      expect(result.total_words).toBe(0)
    })
  })

  describe('generateOverallScore', () => {
    it('should generate high score for good performance', () => {
      const analysis = {
        sentiment: { overall_sentiment: 'positive' },
        sales_techniques: ['rapport_building', 'needs_assessment', 'closing'],
        talk_time: { balance_score: 0.1 }, // Good balance
        objections: []
      }
      
      const score = generateOverallScore(analysis)
      
      expect(score).toBeGreaterThanOrEqual(7)
      expect(score).toBeLessThanOrEqual(10)
    })

    it('should generate low score for poor performance', () => {
      const analysis = {
        sentiment: { overall_sentiment: 'negative' },
        sales_techniques: [],
        talk_time: { balance_score: 0.4 }, // Poor balance
        objections: ['price_concern', 'time_concern', 'trust_concern']
      }
      
      const score = generateOverallScore(analysis)
      
      expect(score).toBeGreaterThanOrEqual(1)
      expect(score).toBeLessThanOrEqual(5)
    })

    it('should generate medium score for average performance', () => {
      const analysis = {
        sentiment: { overall_sentiment: 'neutral' },
        sales_techniques: ['rapport_building'],
        talk_time: { balance_score: 0.2 },
        objections: ['price_concern']
      }
      
      const score = generateOverallScore(analysis)
      
      expect(score).toBeGreaterThanOrEqual(4)
      expect(score).toBeLessThanOrEqual(7)
    })

    it('should handle missing analysis data', () => {
      const analysis = {}
      
      const score = generateOverallScore(analysis)
      
      expect(score).toBeGreaterThanOrEqual(1)
      expect(score).toBeLessThanOrEqual(10)
      expect(typeof score).toBe('number')
    })

    it('should ensure score is within valid range', () => {
      // Test extreme positive case
      const extremePositive = {
        sentiment: { overall_sentiment: 'positive' },
        sales_techniques: new Array(20).fill('technique'), // Many techniques
        talk_time: { balance_score: 0 }, // Perfect balance
        objections: []
      }
      
      const highScore = generateOverallScore(extremePositive)
      expect(highScore).toBeLessThanOrEqual(10)
      
      // Test extreme negative case
      const extremeNegative = {
        sentiment: { overall_sentiment: 'negative' },
        sales_techniques: [],
        talk_time: { balance_score: 0.5 }, // Worst balance
        objections: new Array(20).fill('objection') // Many objections
      }
      
      const lowScore = generateOverallScore(extremeNegative)
      expect(lowScore).toBeGreaterThanOrEqual(1)
    })
  })
})