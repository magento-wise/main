import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Users,
  Clock,
  Target,
  Zap,
  Brain,
  Award
} from 'lucide-react';

interface TeamInsight {
  id: string;
  type: 'strength' | 'weakness' | 'opportunity' | 'trend';
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  actionable: boolean;
  metrics?: {
    current: number;
    target: number;
    unit: string;
  };
  recommendations?: string[];
}

interface PerformanceDistribution {
  scoreRange: string;
  count: number;
  percentage: number;
}

interface TechniqueUsage {
  technique: string;
  usage: number;
  success: number;
  avgScore: number;
}

interface CallOutcome {
  outcome: string;
  count: number;
  percentage: number;
  color: string;
}

const mockInsights: TeamInsight[] = [
  {
    id: '1',
    type: 'strength',
    title: 'ביצועים מצוינים בפתיחת שיחות',
    description: 'הצוות מציג ביצועים גבוהים בפתיחת שיחות עם ציון ממוצע של 8.4',
    impact: 'high',
    actionable: false,
    metrics: {
      current: 8.4,
      target: 8.0,
      unit: 'ציון ממוצע'
    }
  },
  {
    id: '2',
    type: 'weakness',
    title: 'קושי בטיפול בהתנגדויות מחיר',
    description: 'שיעור הצלחה נמוך ב-15% כאשר הלקוח מעלה התנגדות מחיר',
    impact: 'high',
    actionable: true,
    metrics: {
      current: 52,
      target: 70,
      unit: '% הצלחה'
    },
    recommendations: [
      'הכשרה על Value Selling',
      'פיתוח סקריפטים לטיפול בהתנגדות מחיר',
      'תרגול עם מקרי בוחן'
    ]
  },
  {
    id: '3',
    type: 'opportunity',
    title: 'פוטנציאל לשיפור בסגירת עסקאות',
    description: 'רק 35% מהשיחות מסתיימות בסגירה ברורה',
    impact: 'medium',
    actionable: true,
    metrics: {
      current: 35,
      target: 55,
      unit: '% סגירות'
    },
    recommendations: [
      'הכשרה על טכניקות סגירה',
      'יצירת checklist לסגירת שיחות',
      'תרגול סגירות רכות וקשות'
    ]
  },
  {
    id: '4',
    type: 'trend',
    title: 'שיפור מתמיד בשימוש ב-SPIN Selling',
    description: 'עלייה של 25% בשימוש בטכניקת SPIN בחודש האחרון',
    impact: 'medium',
    actionable: false,
    metrics: {
      current: 75,
      target: 80,
      unit: '% שימוש'
    }
  }
];

const mockPerformanceDistribution: PerformanceDistribution[] = [
  { scoreRange: '9.0-10.0', count: 8, percentage: 12 },
  { scoreRange: '8.0-8.9', count: 22, percentage: 33 },
  { scoreRange: '7.0-7.9', count: 25, percentage: 38 },
  { scoreRange: '6.0-6.9', count: 10, percentage: 15 },
  { scoreRange: '5.0-5.9', count: 2, percentage: 3 }
];

const mockTechniqueUsage: TechniqueUsage[] = [
  { technique: 'SPIN Selling', usage: 75, success: 78, avgScore: 8.4 },
  { technique: 'Value Selling', usage: 60, success: 72, avgScore: 8.1 },
  { technique: 'MEDDIC', usage: 45, success: 85, avgScore: 8.6 },
  { technique: 'Challenger Sale', usage: 35, success: 68, avgScore: 7.9 },
  { technique: 'Sandler Method', usage: 30, success: 74, avgScore: 8.2 }
];

const mockCallOutcomes: CallOutcome[] = [
  { outcome: 'עסקה נסגרה', count: 28, percentage: 35, color: '#10b981' },
  { outcome: 'פגישה נקבעה', count: 20, percentage: 25, color: '#3b82f6' },
  { outcome: 'מעקב נדרש', count: 16, percentage: 20, color: '#f59e0b' },
  { outcome: 'לא מעוניין', count: 12, percentage: 15, color: '#ef4444' },
  { outcome: 'לא זמין', count: 4, percentage: 5, color: '#6b7280' }
];

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

interface TeamInsightsProps {
  period: string;
}

export const TeamInsights: React.FC<TeamInsightsProps> = ({
  period
}) => {
  const [selectedInsightType, setSelectedInsightType] = useState<string>('all');

  const filteredInsights = mockInsights.filter(insight => 
    selectedInsightType === 'all' || insight.type === selectedInsightType
  );

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'strength':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'weakness':
        return <AlertTriangle className="h-5 w-5 text-red-600" />;
      case 'opportunity':
        return <Target className="h-5 w-5 text-blue-600" />;
      case 'trend':
        return <TrendingUp className="h-5 w-5 text-purple-600" />;
      default:
        return <Brain className="h-5 w-5 text-gray-600" />;
    }
  };

  const getInsightColor = (type: string) => {
    switch (type) {
      case 'strength':
        return 'bg-green-50 border-green-200';
      case 'weakness':
        return 'bg-red-50 border-red-200';
      case 'opportunity':
        return 'bg-blue-50 border-blue-200';
      case 'trend':
        return 'bg-purple-50 border-purple-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const getImpactBadge = (impact: string) => {
    const config = {
      high: { label: 'השפעה גבוהה', color: 'bg-red-100 text-red-700' },
      medium: { label: 'השפעה בינונית', color: 'bg-yellow-100 text-yellow-700' },
      low: { label: 'השפעה נמוכה', color: 'bg-green-100 text-green-700' }
    };
    
    const { label, color } = config[impact as keyof typeof config];
    return <Badge className={color}>{label}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Insight Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center space-x-4 rtl:space-x-reverse">
            <span className="text-sm font-medium">סוג תובנה:</span>
            <div className="flex gap-2">
              <Button
                variant={selectedInsightType === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedInsightType('all')}
              >
                הכל
              </Button>
              <Button
                variant={selectedInsightType === 'strength' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedInsightType('strength')}
              >
                חוזקות
              </Button>
              <Button
                variant={selectedInsightType === 'weakness' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedInsightType('weakness')}
              >
                חולשות
              </Button>
              <Button
                variant={selectedInsightType === 'opportunity' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedInsightType('opportunity')}
              >
                הזדמנויות
              </Button>
              <Button
                variant={selectedInsightType === 'trend' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedInsightType('trend')}
              >
                מגמות
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Key Insights */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold flex items-center space-x-2 rtl:space-x-reverse">
            <Brain className="h-5 w-5 text-blue-600" />
            <span>תובנות מרכזיות</span>
          </h2>
          
          {filteredInsights.map(insight => (
            <Card key={insight.id} className={`border-l-4 ${getInsightColor(insight.type)}`}>
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 rtl:space-x-reverse">
                      {getInsightIcon(insight.type)}
                      <div className="flex-1">
                        <h3 className="font-semibold">{insight.title}</h3>
                        <p className="text-gray-700 mt-1">{insight.description}</p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      {getImpactBadge(insight.impact)}
                      {insight.actionable && (
                        <Badge variant="outline" className="text-xs">
                          ניתן לפעולה
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  {insight.metrics && (
                    <div className="bg-white p-4 rounded-lg border">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-medium">מצב נוכחי</span>
                        <span className="text-sm text-gray-600">יעד</span>
                      </div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-2xl font-bold text-blue-600">
                          {insight.metrics.current}
                        </span>
                        <span className="text-lg font-medium text-gray-600">
                          {insight.metrics.target}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm text-gray-600">{insight.metrics.unit}</span>
                        <span className="text-sm text-gray-600">{insight.metrics.unit}</span>
                      </div>
                      <Progress 
                        value={(insight.metrics.current / insight.metrics.target) * 100} 
                        className="h-2"
                      />
                    </div>
                  )}
                  
                  {insight.recommendations && (
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <h4 className="font-medium text-sm mb-2 flex items-center space-x-2 rtl:space-x-reverse">
                        <Zap className="h-4 w-4 text-blue-600" />
                        <span>המלצות לפעולה:</span>
                      </h4>
                      <ul className="space-y-1">
                        {insight.recommendations.map((rec, index) => (
                          <li key={index} className="text-sm flex items-start space-x-2 rtl:space-x-reverse">
                            <span className="text-blue-600 mt-1">•</span>
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Analytics Charts */}
        <div className="space-y-6">
          {/* Performance Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">התפלגות ציונים</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={mockPerformanceDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="count"
                  >
                    {mockPerformanceDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value: number, name, props) => [
                      `${value} שיחות (${props.payload.percentage}%)`,
                      props.payload.scoreRange
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 space-y-2">
                {mockPerformanceDistribution.map((item, index) => (
                  <div key={index} className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: COLORS[index % COLORS.length] }}
                      />
                      <span>{item.scoreRange}</span>
                    </div>
                    <span className="font-medium">{item.percentage}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Technique Usage */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">שימוש בטכניקות</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockTechniqueUsage.map((technique, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">{technique.technique}</span>
                      <span className="text-sm text-gray-600">{technique.usage}%</span>
                    </div>
                    <Progress value={technique.usage} className="h-2" />
                    <div className="flex justify-between text-xs text-gray-600">
                      <span>הצלחה: {technique.success}%</span>
                      <span>ציון: {technique.avgScore}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Call Outcomes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">תוצאות שיחות</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockCallOutcomes.map((outcome, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <div 
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: outcome.color }}
                      />
                      <span className="text-sm">{outcome.outcome}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{outcome.count}</div>
                      <div className="text-xs text-gray-600">{outcome.percentage}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};