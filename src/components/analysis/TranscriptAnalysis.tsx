import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Search, 
  User, 
  Clock, 
  MessageSquare, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  XCircle
} from 'lucide-react';

interface TranscriptSegment {
  start: number;
  end: number;
  text: string;
  speaker: string;
  sentiment?: 'positive' | 'neutral' | 'negative';
  techniques?: string[];
  objections?: string[];
  keywords?: string[];
}

interface TranscriptAnalysisProps {
  segments: TranscriptSegment[];
  onJumpToTime: (time: number) => void;
  currentTime: number;
}

export const TranscriptAnalysis: React.FC<TranscriptAnalysisProps> = ({
  segments,
  onJumpToTime,
  currentTime
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpeaker, setSelectedSpeaker] = useState<string | null>(null);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const highlightText = (text: string, searchTerm: string) => {
    if (!searchTerm) return text;
    
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 px-1 rounded">
          {part}
        </mark>
      ) : part
    );
  };

  const getSentimentIcon = (sentiment?: string) => {
    switch (sentiment) {
      case 'positive':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'negative':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <MessageSquare className="h-4 w-4 text-gray-400" />;
    }
  };

  const getSentimentColor = (sentiment?: string) => {
    switch (sentiment) {
      case 'positive':
        return 'border-l-green-500 bg-green-50';
      case 'negative':
        return 'border-l-red-500 bg-red-50';
      default:
        return 'border-l-gray-300 bg-white';
    }
  };

  const filteredSegments = segments.filter(segment => {
    const matchesSearch = !searchTerm || 
      segment.text.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSpeaker = !selectedSpeaker || segment.speaker === selectedSpeaker;
    
    return matchesSearch && matchesSpeaker;
  });

  const speakers = Array.from(new Set(segments.map(s => s.speaker)));

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="חיפוש בתמלול..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex gap-2">
              <Button
                variant={selectedSpeaker === null ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedSpeaker(null)}
              >
                הכל
              </Button>
              {speakers.map(speaker => (
                <Button
                  key={speaker}
                  variant={selectedSpeaker === speaker ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedSpeaker(speaker)}
                >
                  {speaker === 'salesperson' ? 'איש מכירות' : 'לקוח'}
                </Button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transcript */}
      <div className="space-y-3">
        {filteredSegments.map((segment, index) => {
          const isActive = currentTime >= segment.start && currentTime <= segment.end;
          
          return (
            <Card
              key={index}
              className={`transition-all duration-200 cursor-pointer hover:shadow-md border-l-4 ${
                getSentimentColor(segment.sentiment)
              } ${isActive ? 'ring-2 ring-blue-500' : ''}`}
              onClick={() => onJumpToTime(segment.start)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <User className="h-4 w-4 text-gray-400" />
                    <span className="font-medium text-sm">
                      {segment.speaker === 'salesperson' ? 'איש מכירות' : 'לקוח'}
                    </span>
                    <div className="flex items-center space-x-1 rtl:space-x-reverse text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      <span>{formatTime(segment.start)}</span>
                    </div>
                    {getSentimentIcon(segment.sentiment)}
                  </div>
                  
                  <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    {segment.techniques && segment.techniques.length > 0 && (
                      <Badge variant="outline" className="text-xs">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        טכניקה
                      </Badge>
                    )}
                    {segment.objections && segment.objections.length > 0 && (
                      <Badge variant="outline" className="text-xs text-orange-600">
                        <AlertTriangle className="h-3 w-3 mr-1" />
                        התנגדות
                      </Badge>
                    )}
                  </div>
                </div>
                
                <p className="text-sm leading-relaxed mb-3">
                  {highlightText(segment.text, searchTerm)}
                </p>
                
                {/* Analysis Tags */}
                {(segment.techniques || segment.objections || segment.keywords) && (
                  <div className="flex flex-wrap gap-1">
                    {segment.techniques?.map((technique, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {technique}
                      </Badge>
                    ))}
                    {segment.objections?.map((objection, i) => (
                      <Badge key={i} variant="outline" className="text-xs text-orange-600">
                        {objection}
                      </Badge>
                    ))}
                    {segment.keywords?.map((keyword, i) => (
                      <Badge key={i} variant="outline" className="text-xs text-blue-600">
                        {keyword}
                      </Badge>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
      
      {filteredSegments.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <Search className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-500">לא נמצאו תוצאות</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};