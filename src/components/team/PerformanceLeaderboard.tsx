import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Trophy, 
  Medal, 
  Award,
  TrendingUp, 
  TrendingDown,
  Minus,
  Phone,
  Clock,
  Target,
  Star,
  Eye,
  Play
} from 'lucide-react';

interface SalespersonPerformance {
  id: string;
  name: string;
  avatar?: string;
  position: number;
  previousPosition?: number;
  metrics: {
    totalCalls: number;
    avgScore: number;
    successRate: number;
    avgDuration: number; // in seconds
    conversionRate: number;
    totalRevenue: number;
  };
  trends: {
    scoreChange: number;
    successRateChange: number;
    callVolumeChange: number;
  };
  topTechniques: string[];
  bestCall?: {
    id: string;
    score: number;
    date: string;
    customerName: string;
  };
}

const mockPerformanceData: SalespersonPerformance[] = [
  {
    id: '1',
    name: 'יוסי כהן',
    position: 1,
    previousPosition: 2,
    metrics: {
      totalCalls: 45,
      avgScore: 8.7,
      successRate: 78,
      avgDuration: 1245,
      conversionRate: 65,
      totalRevenue: 125000
    },
    trends: {
      scoreChange: 0.3,
      successRateChange: 5,
      callVolumeChange: 12
    },
    topTechniques: ['SPIN Selling', 'Challenger Sale', 'Social Proof'],
    bestCall: {
      id: 'call-123',
      score: 9.8,
      date: '2024-01-22',
      customerName: 'חברת ABC'
    }
  },
  {
    id: '2',
    name: 'שרה לוי',
    position: 2,
    previousPosition: 1,
    metrics: {
      totalCalls: 52,
      avgScore: 8.4,
      successRate: 72,
      avgDuration: 1180,
      conversionRate: 58,
      totalRevenue: 98000
    },
    trends: {
      scoreChange: -0.2,
      successRateChange: -3,
      callVolumeChange: 8
    },
    topTechniques: ['Consultative Selling', 'MEDDIC', 'Value Selling'],
    bestCall: {
      id: 'call-456',
      score: 9.5,
      date: '2024-01-21',
      customerName: 'חברת XYZ'
    }
  },
  {
    id: '3',
    name: 'דוד רוזן',
    position: 3,
    previousPosition: 3,
    metrics: {
      totalCalls: 38,
      avgScore: 7.9,
      successRate: 68,
      avgDuration: 1320,
      conversionRate: 52,
      totalRevenue: 87000
    },
    trends: {
      scoreChange: 0.1,
      successRateChange: 2,
      callVolumeChange: -5
    },
    topTechniques: ['Sandler Method', 'Solution Selling', 'Authority'],
    bestCall: {
      id: 'call-789',
      score: 9.2,
      date: '2024-01-20',
      customerName: 'חברת DEF'
    }
  },
  {
    id: '4',
    name: 'מיכל אברהם',
    position: 4,
    previousPosition: 5,
    metrics: {
      totalCalls: 41,
      avgScore: 7.6,
      successRate: 64,
      avgDuration: 1150,
      conversionRate: 48,
      totalRevenue: 76000
    },
    trends: {
      scoreChange: 0.4,
      successRateChange: 8,
      callVolumeChange: 15
    },
    topTechniques: ['CLOSER Framework', 'Reciprocity', 'Scarcity'],
    bestCall: {
      id: 'call-101',
      score: 8.9,
      date: '2024-01-19',
      customerName: 'חברת GHI'
    }
  },
  {
    id: '5',
    name: 'אלי שמואל',
    position: 5,
    previousPosition: 4,
    metrics: {
      totalCalls: 35,
      avgScore: 7.2,
      successRate: 59,
      avgDuration: 1280,
      conversionRate: 44,
      totalRevenue: 65000
    },
    trends: {
      scoreChange: -0.3,
      successRateChange: -4,
      callVolumeChange: -8
    },
    topTechniques: ['Straight Line System', 'Commitment', 'Liking'],
    bestCall: {
      id: 'call-202',
      score: 8.5,
      date: '2024-01-18',
      customerName: 'חברת JKL'
    }
  }
];

interface PerformanceLeaderboardProps {
  period: string;
}

export const PerformanceLeaderboard: React.FC<PerformanceLeaderboardProps> = ({
  period
}) => {
  const [sortBy, setSortBy] = useState('avgScore');
  const [viewMode, setViewMode] = useState<'detailed' | 'compact'>('detailed');

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('he-IL', {
      style: 'currency',
      currency: 'ILS',
      minimumFractionDigits: 0
    }).format(amount);
  };

  const getPositionIcon = (position: number) => {
    switch (position) {
      case 1:
        return <Trophy className="h-5 w-5 text-yellow-500" />;
      case 2:
        return <Medal className="h-5 w-5 text-gray-400" />;
      case 3:
        return <Award className="h-5 w-5 text-amber-600" />;
      default:
        return <span className="text-lg font-bold text-gray-600">#{position}</span>;
    }
  };

  const getPositionChange = (current: number, previous?: number) => {
    if (!previous) return null;
    
    const change = previous - current;
    if (change > 0) {
      return (
        <div className="flex items-center text-green-600 text-sm">
          <TrendingUp className="h-3 w-3 mr-1" />
          <span>+{change}</span>
        </div>
      );
    } else if (change < 0) {
      return (
        <div className="flex items-center text-red-600 text-sm">
          <TrendingDown className="h-3 w-3 mr-1" />
          <span>{change}</span>
        </div>
      );
    } else {
      return (
        <div className="flex items-center text-gray-500 text-sm">
          <Minus className="h-3 w-3 mr-1" />
          <span>0</span>
        </div>
      );
    }
  };

  const getTrendIcon = (value: number) => {
    if (value > 0) return <TrendingUp className="h-4 w-4 text-green-600" />;
    if (value < 0) return <TrendingDown className="h-4 w-4 text-red-600" />;
    return <Minus className="h-4 w-4 text-gray-500" />;
  };

  const getScoreColor = (score: number) => {
    if (score >= 8.5) return 'text-green-600 bg-green-50';
    if (score >= 7.5) return 'text-yellow-600 bg-yellow-50';
    return 'text-red-600 bg-red-50';
  };

  const sortedData = [...mockPerformanceData].sort((a, b) => {
    switch (sortBy) {
      case 'avgScore':
        return b.metrics.avgScore - a.metrics.avgScore;
      case 'successRate':
        return b.metrics.successRate - a.metrics.successRate;
      case 'totalCalls':
        return b.metrics.totalCalls - a.metrics.totalCalls;
      case 'totalRevenue':
        return b.metrics.totalRevenue - a.metrics.totalRevenue;
      default:
        return a.position - b.position;
    }
  });

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="position">דירוג</SelectItem>
                  <SelectItem value="avgScore">ציון ממוצע</SelectItem>
                  <SelectItem value="successRate">שיעור הצלחה</SelectItem>
                  <SelectItem value="totalCalls">מספר שיחות</SelectItem>
                  <SelectItem value="totalRevenue">הכנסות</SelectItem>
                </SelectContent>
              </Select>
              
              <div className="flex border rounded-md">
                <Button
                  variant={viewMode === 'detailed' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('detailed')}
                  className="rounded-r-none"
                >
                  מפורט
                </Button>
                <Button
                  variant={viewMode === 'compact' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('compact')}
                  className="rounded-l-none"
                >
                  קומפקטי
                </Button>
              </div>
            </div>
            
            <Badge variant="outline" className="text-sm">
              תקופה: {period === 'week' ? 'שבוע אחרון' : period === 'month' ? 'חודש אחרון' : 'רבעון אחרון'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Leaderboard */}
      <div className="space-y-4">
        {sortedData.map((person, index) => (
          <Card key={person.id} className={`transition-all hover:shadow-md ${
            person.position <= 3 ? 'ring-2 ring-blue-100' : ''
          }`}>
            <CardContent className="p-6">
              {viewMode === 'detailed' ? (
                <div className="space-y-4">
                  {/* Header */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 rtl:space-x-reverse">
                      <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        {getPositionIcon(person.position)}
                        {getPositionChange(person.position, person.previousPosition)}
                      </div>
                      
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={person.avatar} />
                        <AvatarFallback>
                          {person.name.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div>
                        <h3 className="text-lg font-semibold">{person.name}</h3>
                        <div className="flex items-center space-x-2 rtl:space-x-reverse text-sm text-gray-600">
                          <span>דירוג #{person.position}</span>
                          <span>•</span>
                          <span>{person.metrics.totalCalls} שיחות</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <div className={`px-3 py-1 rounded-full text-sm font-medium ${getScoreColor(person.metrics.avgScore)}`}>
                        {person.metrics.avgScore.toFixed(1)}
                      </div>
                      <Button variant="outline" size="sm">
                        <Eye className="h-4 w-4 mr-1" />
                        פרטים
                      </Button>
                    </div>
                  </div>
                  
                  {/* Metrics Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {person.metrics.successRate}%
                      </div>
                      <div className="text-sm text-gray-600">שיעור הצלחה</div>
                      <div className="flex items-center justify-center mt-1">
                        {getTrendIcon(person.trends.successRateChange)}
                        <span className="text-xs ml-1">
                          {person.trends.successRateChange > 0 ? '+' : ''}{person.trends.successRateChange}%
                        </span>
                      </div>
                    </div>
                    
                    <div className="text-center p-3 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {person.metrics.conversionRate}%
                      </div>
                      <div className="text-sm text-gray-600">שיעור המרה</div>
                    </div>
                    
                    <div className="text-center p-3 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">
                        {formatDuration(person.metrics.avgDuration)}
                      </div>
                      <div className="text-sm text-gray-600">משך ממוצע</div>
                    </div>
                    
                    <div className="text-center p-3 bg-orange-50 rounded-lg">
                      <div className="text-2xl font-bold text-orange-600">
                        {formatCurrency(person.metrics.totalRevenue)}
                      </div>
                      <div className="text-sm text-gray-600">הכנסות</div>
                    </div>
                  </div>
                  
                  {/* Techniques & Best Call */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-medium text-sm mb-2">טכניקות מובילות</h4>
                      <div className="flex flex-wrap gap-1">
                        {person.topTechniques.map((technique, i) => (
                          <Badge key={i} variant="outline" className="text-xs">
                            {technique}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    
                    {person.bestCall && (
                      <div>
                        <h4 className="font-medium text-sm mb-2">שיחה מצטיינת</h4>
                        <div className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                          <div>
                            <div className="text-sm font-medium">{person.bestCall.customerName}</div>
                            <div className="text-xs text-gray-600">
                              ציון {person.bestCall.score} • {new Date(person.bestCall.date).toLocaleDateString('he-IL')}
                            </div>
                          </div>
                          <Button variant="ghost" size="sm">
                            <Play className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                // Compact view
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 rtl:space-x-reverse">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      {getPositionIcon(person.position)}
                      {getPositionChange(person.position, person.previousPosition)}
                    </div>
                    
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="text-sm">
                        {person.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div>
                      <div className="font-medium">{person.name}</div>
                      <div className="text-sm text-gray-600">
                        {person.metrics.totalCalls} שיחות
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-6 rtl:space-x-reverse">
                    <div className="text-center">
                      <div className="font-semibold">{person.metrics.avgScore.toFixed(1)}</div>
                      <div className="text-xs text-gray-600">ציון</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold">{person.metrics.successRate}%</div>
                      <div className="text-xs text-gray-600">הצלחה</div>
                    </div>
                    <div className="text-center">
                      <div className="font-semibold">{formatCurrency(person.metrics.totalRevenue)}</div>
                      <div className="text-xs text-gray-600">הכנסות</div>
                    </div>
                    <Button variant="outline" size="sm">
                      <Eye className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};