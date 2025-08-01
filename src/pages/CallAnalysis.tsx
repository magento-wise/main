import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward, 
  Volume2,
  Clock,
  User,
  Phone,
  Calendar
} from 'lucide-react';
import { ScoreDisplay } from '@/components/analysis/ScoreDisplay';
import { MethodologyAnalysis } from '@/components/analysis/MethodologyAnalysis';
import { RecommendationsList } from '@/components/recommendations/RecommendationsList';
import { WaveformVisualization } from '@/components/audio/WaveformVisualization';
import { TranscriptAnalysis } from '@/components/analysis/TranscriptAnalysis';

interface CallData {
  id: string;
  caller_number: string;
  callee_number: string;
  call_direction: 'inbound' | 'outbound';
  duration: number;
  created_at: string;
  status: string;
  audio_url?: string;
  transcription?: {
    text: string;
    segments: Array<{
      start: number;
      end: number;
      text: string;
      speaker: string;
    }>;
  };
  analysis?: {
    overall_score: number;
    tone_analysis: any;
    sales_techniques: any[];
    objections_handling: any[];
  };
  methodology_analysis?: {
    detected_methodologies: any[];
    psychology_principles: any[];
    overall_effectiveness: number;
  };
  recommendations?: Array<{
    type: string;
    priority: number;
    title: string;
    description: string;
    example: string;
  }>;
}

export const CallAnalysis: React.FC = () => {
  const { callId } = useParams<{ callId: string }>();
  const [callData, setCallData] = useState<CallData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeTab, setActiveTab] = useState('transcript');

  useEffect(() => {
    if (callId) {
      fetchCallData(callId);
    }
  }, [callId]);

  const fetchCallData = async (id: string) => {
    try {
      setLoading(true);
      // TODO: Implement actual API call to fetch call data
      // This is mock data for now
      const mockData: CallData = {
        id,
        caller_number: '+972-50-123-4567',
        callee_number: '+972-50-987-6543',
        call_direction: 'outbound',
        duration: 1245,
        created_at: new Date().toISOString(),
        status: 'completed',
        audio_url: '/mock-audio.mp3',
        transcription: {
          text: 'שלום, אני מתקשר מחברת XYZ...',
          segments: [
            {
              start: 0,
              end: 5,
              text: 'שלום, אני מתקשר מחברת XYZ. אני רוצה לספר לך על המוצר החדש שלנו שיכול לחסוך לך הרבה כסף.',
              speaker: 'salesperson',
              sentiment: 'positive',
              techniques: ['Opening', 'Value Proposition'],
              keywords: ['מוצר חדש', 'חסוך כסף']
            },
            {
              start: 5,
              end: 12,
              text: 'שלום, תודה אבל אני לא מעוניין כרגע. יש לי כבר פתרון דומה.',
              speaker: 'customer',
              sentiment: 'negative',
              objections: ['לא מעוניין', 'יש פתרון קיים'],
              keywords: ['לא מעוניין', 'פתרון דומה']
            },
            {
              start: 12,
              end: 20,
              text: 'אני מבין לחלוטין. אבל האם אתה מרוצה מהפתרון הנוכחי? האם הוא עונה על כל הצרכים שלך?',
              speaker: 'salesperson',
              sentiment: 'neutral',
              techniques: ['Empathy', 'SPIN - Situation Questions'],
              keywords: ['מרוצה', 'צרכים']
            },
            {
              start: 20,
              end: 28,
              text: 'בעצם, יש כמה בעיות עם המערכת הנוכחית. היא לא תמיד עובדת כמו שצריך.',
              speaker: 'customer',
              sentiment: 'neutral',
              keywords: ['בעיות', 'מערכת נוכחית', 'לא עובדת']
            },
            {
              start: 28,
              end: 35,
              text: 'זה בדיוק מה שאני רציתי לשמוע. אפשר לספר לי יותר על הבעיות האלה? איך זה משפיע על העבודה שלך?',
              speaker: 'salesperson',
              sentiment: 'positive',
              techniques: ['SPIN - Problem Questions', 'Active Listening'],
              keywords: ['בעיות', 'משפיע על העבודה']
            }
          ]
        },
        analysis: {
          overall_score: 7.5,
          tone_analysis: {
            confidence: 0.8,
            enthusiasm: 0.7,
            professionalism: 0.9
          },
          sales_techniques: [],
          objections_handling: []
        },
        methodology_analysis: {
          detected_methodologies: [],
          psychology_principles: [],
          overall_effectiveness: 75
        },
        recommendations: [
          {
            type: 'improvement',
            priority: 1,
            title: 'שיפור פתיחת השיחה',
            description: 'הפתיחה הייתה קצת מהירה מדי',
            example: 'במקום "שלום אני מתקשר מ..." נסה "שלום, האם זה זמן נוח לשיחה קצרה?"'
          }
        ]
      };
      
      setCallData(mockData);
    } catch (error) {
      console.error('Error fetching call data:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('he-IL', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePlayPause = () => {
    setIsPlaying(!isPlaying);
    // TODO: Implement actual audio control
  };

  const handleSeek = (time: number) => {
    setCurrentTime(time);
    // TODO: Implement actual audio seeking
  };

  const jumpToTimestamp = (timestamp: number) => {
    handleSeek(timestamp);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>Loading call data...</p>
        </div>
      </div>
    );
  }

  if (!callData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">Call not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Call Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 rtl:space-x-reverse">
              <div className="flex items-center space-x-2 rtl:space-x-reverse">
                <Phone className="h-5 w-5 text-blue-600" />
                <span className="font-medium">{callData.caller_number}</span>
                <span className="text-gray-400">→</span>
                <span className="font-medium">{callData.callee_number}</span>
              </div>
                              <Badge variant={callData.call_direction === 'outbound' ? 'default' : 'secondary'}>
                  {callData.call_direction === 'outbound' ? 'Outbound' : 'Inbound'}
                </Badge>
            </div>
            <div className="flex items-center space-x-4 rtl:space-x-reverse text-sm text-gray-500">
              <div className="flex items-center space-x-1 rtl:space-x-reverse">
                <Calendar className="h-4 w-4" />
                <span>{formatDate(callData.created_at)}</span>
              </div>
              <div className="flex items-center space-x-1 rtl:space-x-reverse">
                <Clock className="h-4 w-4" />
                <span>{formatDuration(callData.duration)}</span>
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Audio Player */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2 rtl:space-x-reverse">
                <Volume2 className="h-5 w-5" />
                <span>Audio Player</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {/* Waveform */}
                <WaveformVisualization
                  audioUrl={callData.audio_url}
                  currentTime={currentTime}
                  duration={duration || callData.duration}
                  onSeek={handleSeek}
                />
                
                {/* Controls */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSeek(Math.max(0, currentTime - 10))}
                    >
                      <SkipBack className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handlePlayPause}
                    >
                      {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleSeek(Math.min(duration, currentTime + 10))}
                    >
                      <SkipForward className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="text-sm text-gray-500">
                    {formatDuration(currentTime)} / {formatDuration(duration)}
                  </div>
                </div>
                
                {/* Progress Bar */}
                <Progress value={(currentTime / duration) * 100} className="w-full" />
              </div>
            </CardContent>
          </Card>

          {/* Content Tabs */}
          <Card>
            <CardContent className="p-0">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="transcript">תמלול</TabsTrigger>
                  <TabsTrigger value="analysis">ניתוח</TabsTrigger>
                  <TabsTrigger value="methodology">מתודולוגיות</TabsTrigger>
                  <TabsTrigger value="recommendations">המלצות</TabsTrigger>
                </TabsList>
                
                <div className="p-6">
                  <TabsContent value="transcript">
                    {callData.transcription && (
                      <TranscriptAnalysis
                        segments={callData.transcription.segments}
                        onJumpToTime={jumpToTimestamp}
                        currentTime={currentTime}
                      />
                    )}
                  </TabsContent>
                  
                  <TabsContent value="analysis">
                    <div className="space-y-6">
                      <h3 className="text-lg font-semibold">ניתוח השיחה</h3>
                      {callData.analysis && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <h4 className="font-medium">ציון כללי</h4>
                            <ScoreDisplay score={callData.analysis.overall_score} />
                          </div>
                          <div className="space-y-2">
                            <h4 className="font-medium">ניתוח טון</h4>
                            <div className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span>ביטחון</span>
                                <span>{Math.round(callData.analysis.tone_analysis.confidence * 100)}%</span>
                              </div>
                              <Progress value={callData.analysis.tone_analysis.confidence * 100} />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                  
                  <TabsContent value="methodology">
                    {callData.methodology_analysis && (
                      <MethodologyAnalysis analysis={callData.methodology_analysis} />
                    )}
                  </TabsContent>
                  
                  <TabsContent value="recommendations">
                    <RecommendationsList 
                      callId={callData.id}
                      onJumpToTimestamp={jumpToTimestamp}
                      showActions={true}
                    />
                  </TabsContent>
                </div>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <Card>
            <CardHeader>
              <CardTitle>סטטיסטיקות מהירות</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">ציון כללי</span>
                <span className="font-semibold text-lg">
                  {callData.analysis?.overall_score}/10
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">משך שיחה</span>
                <span className="font-semibold">
                  {formatDuration(callData.duration)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">סטטוס</span>
                <Badge variant="outline">הושלם</Badge>
              </div>
            </CardContent>
          </Card>

          {/* Key Insights */}
          <Card>
            <CardHeader>
              <CardTitle>תובנות מרכזיות</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-800">
                    שימוש טוב בטכניקת SPIN selling
                  </p>
                </div>
                <div className="p-3 bg-yellow-50 rounded-lg">
                  <p className="text-sm text-yellow-800">
                    ניתן לשפר את הטיפול בהתנגדויות
                  </p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    טון מקצועי ואמפתי
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};