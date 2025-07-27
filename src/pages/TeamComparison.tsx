import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PerformanceLeaderboard } from '@/components/team/PerformanceLeaderboard';
import { PerformanceTrends } from '@/components/team/PerformanceTrends';
import { BestPractices } from '@/components/team/BestPractices';
import { TeamInsights } from '@/components/team/TeamInsights';
import { 
  Trophy, 
  TrendingUp, 
  Lightbulb, 
  BarChart3,
  Users,
  Calendar,
  Download,
  Share2
} from 'lucide-react';

export const TeamComparison: React.FC = () => {
  const [activeTab, setActiveTab] = useState('leaderboard');
  const [selectedPeriod, setSelectedPeriod] = useState('week');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">השוואת ביצועי צוות</h1>
          <p className="text-gray-600 mt-1">
            נתח וצפה בביצועי אנשי המכירות השונים
          </p>
        </div>
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <Button variant="outline">
            <Calendar className="h-4 w-4 mr-1" />
            תקופה
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-1" />
            ייצא
          </Button>
          <Button variant="outline">
            <Share2 className="h-4 w-4 mr-1" />
            שתף
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="leaderboard" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Trophy className="h-4 w-4" />
            <span>לוח תוצאות</span>
          </TabsTrigger>
          <TabsTrigger value="trends" className="flex items-center space-x-2 rtl:space-x-reverse">
            <TrendingUp className="h-4 w-4" />
            <span>מגמות</span>
          </TabsTrigger>
          <TabsTrigger value="practices" className="flex items-center space-x-2 rtl:space-x-reverse">
            <Lightbulb className="h-4 w-4" />
            <span>שיטות עבודה</span>
          </TabsTrigger>
          <TabsTrigger value="insights" className="flex items-center space-x-2 rtl:space-x-reverse">
            <BarChart3 className="h-4 w-4" />
            <span>תובנות</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-6">
          <TabsContent value="leaderboard">
            <PerformanceLeaderboard period={selectedPeriod} />
          </TabsContent>
          
          <TabsContent value="trends">
            <PerformanceTrends period={selectedPeriod} />
          </TabsContent>
          
          <TabsContent value="practices">
            <BestPractices />
          </TabsContent>
          
          <TabsContent value="insights">
            <TeamInsights period={selectedPeriod} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};