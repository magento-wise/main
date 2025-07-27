import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { 
  Lightbulb, 
  Play, 
  Star, 
  TrendingUp,
  Users,
  Quote,
  BookOpen,
  Award,
  Share2,
  Download,
  Heart,
  MessageSquare
} from 'lucide-react';

interface BestPracticeCall {
  id: string;
  title: string;
  salesperson: {
    name: string;
    avatar?: string;
  };
  customer: string;
  score: number;
  date: string;
  duration: number;
  technique: string;
  category: 'opening' | 'objection_handling' | 'closing' | 'discovery' | 'presentation';
  description: string;
  keyMoments: Array<{
    timestamp: number;
    description: string;
    quote: string;
  }>;
  metrics: {
    likes: number;
    shares: number;
    comments: number;
  };
  tags: string[];
}

interface TechniqueInsight {
  technique: string;
  category: string;
  successRate: number;
  avgScore: number;
  usageCount: number;
  topPerformer: string;
  description: string;
  keyPoints: string[];
}

const mockBestPracticeCalls: BestPracticeCall[] = [
  {
    id: '1',
    title: 'פתיחה מושלמת עם SPIN Selling',
    salesperson: {
      name: 'יוסי כהן',
      avatar: undefined
    },
    customer: 'חברת ABC טכנולוגיות',
    score: 9.8,
    date: '2024-01-22',
    duration: 1245,
    technique: 'SPIN Selling',
    category: 'opening',
    description: 'דוגמה מצוינת לפתיחת שיחה עם שאלות מצב וזיהוי בעיות',
    keyMoments: [
      {
        timestamp: 30,
        description: 'פתיחה חמה ובניית קשר',
        quote: 'שלום דני, אני מבין שאתם מתמודדים עם אתגרים בניהול המלאי. איך זה משפיע על הפעילות היומיומית?'
      },
      {
        timestamp: 180,
        description: 'שאלת בעיה מדויקת',
        quote: 'מה קורה כשאתם נגמרים ממוצר באמצע היום? איך זה משפיע על הלקוחות שלכם?'
      },
      {
        timestamp: 420,
        description: 'הצגת פתרון מותאם',
        quote: 'בהתבסס על מה שסיפרת, אני חושב שהמערכת שלנו יכולה לחסוך לכם לפחות 3 שעות ביום...'
      }
    ],
    metrics: {
      likes: 24,
      shares: 8,
      comments: 12
    },
    tags: ['SPIN', 'פתיחה', 'זיהוי בעיות', 'בניית קשר']
  },
  {
    id: '2',
    title: 'טיפול מושלם בהתנגדות מחיר',
    salesperson: {
      name: 'שרה לוי',
      avatar: undefined
    },
    customer: 'חברת XYZ שירותים',
    score: 9.5,
    date: '2024-01-21',
    duration: 1180,
    technique: 'Value Selling',
    category: 'objection_handling',
    description: 'איך להתמודד עם התנגדות מחיר ולהציג ערך',
    keyMoments: [
      {
        timestamp: 600,
        description: 'זיהוי ההתנגדות האמיתית',
        quote: 'אני מבין שהמחיר נראה גבוה. בואו נבדוק יחד מה זה אומר במונחים של החזר השקעה...'
      },
      {
        timestamp: 720,
        description: 'הצגת ROI ברור',
        quote: 'אם נחסוך לכם 5 שעות עבודה בשבוע, זה 20 שעות בחודש. כמה זה עולה לכם בשכר?'
      },
      {
        timestamp: 900,
        description: 'סגירה רכה',
        quote: 'אז אם אני מבין נכון, החיסכון השנתי יהיה כ-50,000 ש"ח. האם זה נשמע הגיונی?'
      }
    ],
    metrics: {
      likes: 31,
      shares: 15,
      comments: 18
    },
    tags: ['Value Selling', 'התנגדות מחיר', 'ROI', 'סגירה']
  },
  {
    id: '3',
    title: 'גילוי צרכים עמוק עם MEDDIC',
    salesperson: {
      name: 'דוד רוזן',
      avatar: undefined
    },
    customer: 'תאגיד DEF',
    score: 9.2,
    date: '2024-01-20',
    duration: 1320,
    technique: 'MEDDIC',
    category: 'discovery',
    description: 'שימוש מקצועי במתודולוגיית MEDDIC לגילוי צרכים',
    keyMoments: [
      {
        timestamp: 240,
        description: 'זיהוי מקבל ההחלטות',
        quote: 'מי בארגון שלכם יהיה מעורב בהחלטה על רכישת המערכת?'
      },
      {
        timestamp: 480,
        description: 'הבנת קריטריוני הערכה',
        quote: 'איך אתם מעריכים בדרך כלל פתרונות כאלה? מה החשוב לכם ביותר?'
      },
      {
        timestamp: 840,
        description: 'זיהוי תהליך קבלת החלטות',
        quote: 'מה השלבים הבאים בתהליך? מתי אתם מתכננים לקבל החלטה?'
      }
    ],
    metrics: {
      likes: 19,
      shares: 6,
      comments: 9
    },
    tags: ['MEDDIC', 'גילוי צרכים', 'מקבל החלטות', 'תהליך']
  }
];

const mockTechniqueInsights: TechniqueInsight[] = [
  {
    technique: 'SPIN Selling',
    category: 'גילוי צרכים',
    successRate: 78,
    avgScore: 8.4,
    usageCount: 45,
    topPerformer: 'יוסי כהן',
    description: 'טכניקה מבוססת שאלות לזיהוי צרכים ובעיות',
    keyPoints: [
      'שאלות מצב (Situation) - הבנת המצב הנוכחי',
      'שאלות בעיה (Problem) - זיהוי כאבים וקשיים',
      'שאלות השלכה (Implication) - הבנת ההשפעה',
      'שאלות צורך-תשלום (Need-payoff) - יצירת רצון לפתרון'
    ]
  },
  {
    technique: 'Value Selling',
    category: 'הצגת ערך',
    successRate: 72,
    avgScore: 8.1,
    usageCount: 38,
    topPerformer: 'שרה לוי',
    description: 'התמקדות בערך העסקי ולא במאפיינים טכניים',
    keyPoints: [
      'זיהוי ערך עסקי ספציפי ללקוח',
      'כימות החיסכון או הרווח',
      'הצגת ROI ברור ומדיד',
      'קישור הפתרון לתוצאות עסקיות'
    ]
  },
  {
    technique: 'MEDDIC',
    category: 'הכשרת הזדמנות',
    successRate: 85,
    avgScore: 8.6,
    usageCount: 28,
    topPerformer: 'דוד רוזן',
    description: 'מתודולוגיה להכשרת הזדמנויות מכירה מורכבות',
    keyPoints: [
      'Metrics - מדדים כמותיים לצורך',
      'Economic Buyer - זיהוי מקבל ההחלטה הכלכלית',
      'Decision Criteria - קריטריוני הערכה',
      'Decision Process - תהליך קבלת ההחלטה',
      'Identify Pain - זיהוי כאב עסקי',
      'Champion - מציאת תומך פנימי'
    ]
  }
];

const categoryLabels = {
  opening: 'פתיחה',
  objection_handling: 'טיפול בהתנגדויות',
  closing: 'סגירה',
  discovery: 'גילוי צרכים',
  presentation: 'הצגה'
};

const categoryIcons = {
  opening: Play,
  objection_handling: MessageSquare,
  closing: Award,
  discovery: BookOpen,
  presentation: Users
};

export const BestPractices: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedTechnique, setSelectedTechnique] = useState<string>('all');

  const filteredCalls = mockBestPracticeCalls.filter(call => {
    const matchesCategory = selectedCategory === 'all' || call.category === selectedCategory;
    const matchesTechnique = selectedTechnique === 'all' || call.technique === selectedTechnique;
    return matchesCategory && matchesTechnique;
  });

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatTimestamp = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <span className="text-sm font-medium">קטגוריה:</span>
              <div className="flex gap-2">
                <Button
                  variant={selectedCategory === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('all')}
                >
                  הכל
                </Button>
                {Object.entries(categoryLabels).map(([key, label]) => (
                  <Button
                    key={key}
                    variant={selectedCategory === key ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedCategory(key)}
                  >
                    {label}
                  </Button>
                ))}
              </div>
            </div>
            
            <div className="flex items-center space-x-2 rtl:space-x-reverse">
              <span className="text-sm font-medium">טכניקה:</span>
              <div className="flex gap-2">
                <Button
                  variant={selectedTechnique === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedTechnique('all')}
                >
                  הכל
                </Button>
                {Array.from(new Set(mockBestPracticeCalls.map(call => call.technique))).map(technique => (
                  <Button
                    key={technique}
                    variant={selectedTechnique === technique ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedTechnique(technique)}
                  >
                    {technique}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Best Practice Calls */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold flex items-center space-x-2 rtl:space-x-reverse">
            <Star className="h-5 w-5 text-yellow-500" />
            <span>שיחות מצטיינות</span>
          </h2>
          
          {filteredCalls.map(call => {
            const CategoryIcon = categoryIcons[call.category];
            
            return (
              <Card key={call.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 rtl:space-x-reverse mb-2">
                          <CategoryIcon className="h-5 w-5 text-blue-600" />
                          <h3 className="text-lg font-semibold">{call.title}</h3>
                          <Badge variant="outline">{call.technique}</Badge>
                        </div>
                        
                        <div className="flex items-center space-x-4 rtl:space-x-reverse text-sm text-gray-600">
                          <div className="flex items-center space-x-2 rtl:space-x-reverse">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-xs">
                                {call.salesperson.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <span>{call.salesperson.name}</span>
                          </div>
                          <span>•</span>
                          <span>{call.customer}</span>
                          <span>•</span>
                          <span>{new Date(call.date).toLocaleDateString('he-IL')}</span>
                          <span>•</span>
                          <span>{formatDuration(call.duration)}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-600">{call.score}</div>
                          <div className="text-xs text-gray-600">ציון</div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Description */}
                    <p className="text-gray-700">{call.description}</p>
                    
                    {/* Key Moments */}
                    <div className="space-y-3">
                      <h4 className="font-medium text-sm">רגעי מפתח:</h4>
                      {call.keyMoments.map((moment, index) => (
                        <div key={index} className="border-l-4 border-blue-200 pl-4">
                          <div className="flex items-center space-x-2 rtl:space-x-reverse mb-1">
                            <Badge variant="outline" className="text-xs">
                              {formatTimestamp(moment.timestamp)}
                            </Badge>
                            <span className="text-sm font-medium">{moment.description}</span>
                          </div>
                          <div className="flex items-start space-x-2 rtl:space-x-reverse">
                            <Quote className="h-4 w-4 text-gray-400 mt-1 flex-shrink-0" />
                            <p className="text-sm text-gray-700 italic">"{moment.quote}"</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Tags */}
                    <div className="flex flex-wrap gap-1">
                      {call.tags.map((tag, index) => (
                        <Badge key={index} variant="secondary" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                    
                    {/* Actions & Metrics */}
                    <div className="flex items-center justify-between pt-4 border-t">
                      <div className="flex items-center space-x-4 rtl:space-x-reverse text-sm text-gray-600">
                        <div className="flex items-center space-x-1 rtl:space-x-reverse">
                          <Heart className="h-4 w-4" />
                          <span>{call.metrics.likes}</span>
                        </div>
                        <div className="flex items-center space-x-1 rtl:space-x-reverse">
                          <Share2 className="h-4 w-4" />
                          <span>{call.metrics.shares}</span>
                        </div>
                        <div className="flex items-center space-x-1 rtl:space-x-reverse">
                          <MessageSquare className="h-4 w-4" />
                          <span>{call.metrics.comments}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <Button variant="outline" size="sm">
                          <Play className="h-4 w-4 mr-1" />
                          השמע
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-1" />
                          הורד
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Technique Insights */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold flex items-center space-x-2 rtl:space-x-reverse">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            <span>תובנות טכניקות</span>
          </h2>
          
          {mockTechniqueInsights.map((insight, index) => (
            <Card key={index}>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold">{insight.technique}</h3>
                    <p className="text-sm text-gray-600">{insight.category}</p>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="text-center p-2 bg-green-50 rounded">
                      <div className="font-bold text-green-600">{insight.successRate}%</div>
                      <div className="text-gray-600">הצלחה</div>
                    </div>
                    <div className="text-center p-2 bg-blue-50 rounded">
                      <div className="font-bold text-blue-600">{insight.avgScore}</div>
                      <div className="text-gray-600">ציון ממוצע</div>
                    </div>
                  </div>
                  
                  <div className="text-sm">
                    <div className="flex justify-between mb-1">
                      <span className="text-gray-600">שימושים:</span>
                      <span className="font-medium">{insight.usageCount}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">מבצע מוביל:</span>
                      <span className="font-medium">{insight.topPerformer}</span>
                    </div>
                  </div>
                  
                  <p className="text-sm text-gray-700">{insight.description}</p>
                  
                  <div>
                    <h4 className="text-sm font-medium mb-2">נקודות מפתח:</h4>
                    <ul className="text-xs space-y-1">
                      {insight.keyPoints.map((point, i) => (
                        <li key={i} className="flex items-start space-x-2 rtl:space-x-reverse">
                          <span className="text-blue-600 mt-1">•</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};