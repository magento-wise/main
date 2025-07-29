import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Area,
  AreaChart
} from 'recharts';
import { 
  TrendingUp, 
  TrendingDown,
  Calendar,
  Users,
  Target,
  Award,
  BarChart3,
  Activity
} from 'lucide-react';

interface TrendData {
  period: string;
  date: string;
  salespeople: {
    [key: string]: {
      avgScore: number;
      successRate: number;
      totalCalls: number;
      revenue: number;
    };
  };
  teamAverage: {
    avgScore: number;
    successRate: number;
    totalCalls: number;
    revenue: number;
  };
}

const mockTrendData: TrendData[] = [
  {
    period: 'שבוע 1',
    date: '2024-01-01',
    salespeople: {
      'יוסי כהן': { avgScore: 8.2, successRate: 72, totalCalls: 12, revenue: 28000 },
      'שרה לוי': { avgScore: 8.1, successRate: 68, totalCalls: 14, revenue: 22000 },
      'דוד רוזן': { avgScore: 7.5, successRate: 65, totalCalls: 10, revenue: 18000 },
      'מיכל אברהם': { avgScore: 7.1, successRate: 58, totalCalls: 11, revenue: 15000 },
      'אלי שמואל': { avgScore: 6.8, successRate: 55, totalCalls: 9, revenue: 12000 }
    },
    teamAverage: { avgScore: 7.5, successRate: 63.6, totalCalls: 56, revenue: 95000 }
  },
  {
    period: 'שבוע 2',
    date: '2024-01-08',
    salespeople: {
      'יוסי כהן': { avgScore: 8.4, successRate: 75, totalCalls: 13, revenue: 32000 },
      'שרה לוי': { avgScore: 8.3, successRate: 71, totalCalls: 15, revenue: 25000 },
      'דוד רוזן': { avgScore: 7.7, successRate: 67, totalCalls: 11, revenue: 20000 },
      'מיכל אברהם': { avgScore: 7.3, successRate: 61, totalCalls: 12, revenue: 17000 },
      'אלי שמואל': { avgScore: 7.0, successRate: 57, totalCalls: 10, revenue: 14000 }
    },
    teamAverage: { avgScore: 7.7, successRate: 66.2, totalCalls: 61, revenue: 108000 }
  },
  {
    period: 'שבוע 3',
    date: '2024-01-15',
    salespeople: {
      'יוסי כהן': { avgScore: 8.6, successRate: 77, totalCalls: 14, revenue: 35000 },
      'שרה לוי': { avgScore: 8.2, successRate: 69, totalCalls: 16, revenue: 24000 },
      'דוד רוזן': { avgScore: 7.8, successRate: 68, totalCalls: 12, revenue: 22000 },
      'מיכל אברהם': { avgScore: 7.5, successRate: 63, totalCalls: 13, revenue: 19000 },
      'אלי שמואל': { avgScore: 7.1, successRate: 58, totalCalls: 11, revenue: 15000 }
    },
    teamAverage: { avgScore: 7.8, successRate: 67, totalCalls: 66, revenue: 115000 }
  },
  {
    period: 'שבוע 4',
    date: '2024-01-22',
    salespeople: {
      'יוסי כהן': { avgScore: 8.7, successRate: 78, totalCalls: 15, revenue: 38000 },
      'שרה לוי': { avgScore: 8.4, successRate: 72, totalCalls: 17, revenue: 27000 },
      'דוד רוזן': { avgScore: 7.9, successRate: 68, totalCalls: 13, revenue: 24000 },
      'מיכל אברהם': { avgScore: 7.6, successRate: 64, totalCalls: 14, revenue: 21000 },
      'אלי שמואל': { avgScore: 7.2, successRate: 59, totalCalls: 12, revenue: 16000 }
    },
    teamAverage: { avgScore: 8.0, successRate: 68.2, totalCalls: 71, revenue: 126000 }
  }
];

const salespeople = ['יוסי כהן', 'שרה לוי', 'דוד רוזן', 'מיכל אברהם', 'אלי שמואל'];
const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

interface PerformanceTrendsProps {
  period: string;
}

export const PerformanceTrends: React.FC<PerformanceTrendsProps> = ({
  period
}) => {
  const [selectedMetric, setSelectedMetric] = useState('avgScore');
  const [selectedPeople, setSelectedPeople] = useState<string[]>(salespeople);
  const [chartType, setChartType] = useState<'line' | 'bar' | 'area'>('line');

  const getMetricLabel = (metric: string) => {
    switch (metric) {
      case 'avgScore': return 'ציון ממוצע';
      case 'successRate': return 'שיעור הצלחה (%)';
      case 'totalCalls': return 'מספר שיחות';
      case 'revenue': return 'הכנסות (₪)';
      default: return metric;
    }
  };

  const formatValue = (value: number, metric: string) => {
    switch (metric) {
      case 'avgScore':
        return value.toFixed(1);
      case 'successRate':
        return `${value}%`;
      case 'totalCalls':
        return value.toString();
      case 'revenue':
        return new Intl.NumberFormat('he-IL', {
          style: 'currency',
          currency: 'ILS',
          minimumFractionDigits: 0
        }).format(value);
      default:
        return value.toString();
    }
  };

  const getChartData = () => {
    return mockTrendData.map(item => {
      const dataPoint: any = {
        period: item.period,
        date: item.date,
        teamAverage: item.teamAverage[selectedMetric as keyof typeof item.teamAverage]
      };
      
      selectedPeople.forEach(person => {
        if (item.salespeople[person]) {
          dataPoint[person] = item.salespeople[person][selectedMetric as keyof typeof item.salespeople[person]];
        }
      });
      
      return dataPoint;
    });
  };

  const togglePerson = (person: string) => {
    setSelectedPeople(prev => 
      prev.includes(person) 
        ? prev.filter(p => p !== person)
        : [...prev, person]
    );
  };

  const getPersonColor = (person: string) => {
    const index = salespeople.indexOf(person);
    return colors[index] || '#6b7280';
  };

  const calculateTrend = (metric: string, person?: string) => {
    const data = mockTrendData;
    if (data.length < 2) return 0;
    
    const latest = data[data.length - 1];
    const previous = data[data.length - 2];
    
    const latestValue = person 
      ? latest.salespeople[person]?.[metric as keyof typeof latest.salespeople[person]] || 0
      : latest.teamAverage[metric as keyof typeof latest.teamAverage];
      
    const previousValue = person
      ? previous.salespeople[person]?.[metric as keyof typeof previous.salespeople[person]] || 0
      : previous.teamAverage[metric as keyof typeof previous.teamAverage];
    
    return ((latestValue - previousValue) / previousValue) * 100;
  };

  const renderChart = () => {
    const data = getChartData();
    
    const commonProps = {
      width: '100%',
      height: 400,
      data,
      margin: { top: 5, right: 30, left: 20, bottom: 5 }
    };

    switch (chartType) {
      case 'bar':
        return (
          <ResponsiveContainer {...commonProps}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" />
              <YAxis />
              <Tooltip 
                formatter={(value: number) => formatValue(value, selectedMetric)}
                labelFormatter={(label) => `תקופה: ${label}`}
              />
              <Legend />
              {selectedPeople.map((person, index) => (
                <Bar
                  key={person}
                  dataKey={person}
                  fill={getPersonColor(person)}
                  name={person}
                />
              ))}
              <Bar
                dataKey="teamAverage"
                fill="#6b7280"
                name="ממוצע צוות"
                opacity={0.7}
              />
            </BarChart>
          </ResponsiveContainer>
        );
        
      case 'area':
        return (
          <ResponsiveContainer {...commonProps}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" />
              <YAxis />
              <Tooltip 
                formatter={(value: number) => formatValue(value, selectedMetric)}
                labelFormatter={(label) => `תקופה: ${label}`}
              />
              <Legend />
              {selectedPeople.map((person, index) => (
                <Area
                  key={person}
                  type="monotone"
                  dataKey={person}
                  stackId="1"
                  stroke={getPersonColor(person)}
                  fill={getPersonColor(person)}
                  fillOpacity={0.6}
                  name={person}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        );
        
      default: // line
        return (
          <ResponsiveContainer {...commonProps}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="period" />
              <YAxis />
              <Tooltip 
                formatter={(value: number) => formatValue(value, selectedMetric)}
                labelFormatter={(label) => `תקופה: ${label}`}
              />
              <Legend />
              {selectedPeople.map((person, index) => (
                <Line
                  key={person}
                  type="monotone"
                  dataKey={person}
                  stroke={getPersonColor(person)}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  name={person}
                />
              ))}
              <Line
                type="monotone"
                dataKey="teamAverage"
                stroke="#6b7280"
                strokeWidth={3}
                strokeDasharray="5 5"
                dot={{ r: 4 }}
                name="ממוצע צוות"
              />
            </LineChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <Select value={selectedMetric} onValueChange={setSelectedMetric}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="avgScore">ציון ממוצע</SelectItem>
                  <SelectItem value="successRate">שיעור הצלחה</SelectItem>
                  <SelectItem value="totalCalls">מספר שיחות</SelectItem>
                  <SelectItem value="revenue">הכנסות</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={chartType} onValueChange={(value: any) => setChartType(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="line">קו</SelectItem>
                  <SelectItem value="bar">עמודות</SelectItem>
                  <SelectItem value="area">שטח</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex flex-wrap gap-2">
              {salespeople.map(person => (
                <Badge
                  key={person}
                  variant={selectedPeople.includes(person) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  style={selectedPeople.includes(person) ? { 
                    backgroundColor: getPersonColor(person),
                    borderColor: getPersonColor(person)
                  } : {}}
                  onClick={() => togglePerson(person)}
                >
                  {person}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trend Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {['avgScore', 'successRate', 'totalCalls', 'revenue'].map(metric => {
          const trend = calculateTrend(metric);
          const isPositive = trend > 0;
          
          return (
            <Card key={metric}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">{getMetricLabel(metric)}</p>
                    <p className="text-2xl font-bold">
                      {formatValue(
                        mockTrendData[mockTrendData.length - 1].teamAverage[metric as keyof (typeof mockTrendData[0].teamAverage)],
                        metric
                      )}
                    </p>
                  </div>
                  <div className={`flex items-center ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                    {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    <span className="text-sm font-medium ml-1">
                      {Math.abs(trend).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Main Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
            <Activity className="h-5 w-5" />
            <span>מגמות {getMetricLabel(selectedMetric)}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {renderChart()}
        </CardContent>
      </Card>

      {/* Individual Performance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {selectedPeople.map(person => {
          const personTrend = calculateTrend(selectedMetric, person);
          const isPositive = personTrend > 0;
          
          return (
            <Card key={person}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-medium">{person}</h3>
                  <div className={`flex items-center ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                    {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    <span className="text-sm font-medium ml-1">
                      {Math.abs(personTrend).toFixed(1)}%
                    </span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  {['avgScore', 'successRate', 'totalCalls'].map(metric => {
                    const latestData = mockTrendData[mockTrendData.length - 1];
                    const value = latestData.salespeople[person]?.[metric as keyof (typeof latestData.salespeople[person])] || 0;
                    
                    return (
                      <div key={metric} className="flex justify-between text-sm">
                        <span className="text-gray-600">{getMetricLabel(metric)}:</span>
                        <span className="font-medium">{formatValue(value, metric)}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};