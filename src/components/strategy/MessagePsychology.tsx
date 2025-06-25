
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Brain, Globe } from 'lucide-react';

interface MessagePsychologyProps {
  messageStyle: string[];
  language: string;
  onMessageStyleToggle: (style: string) => void;
  onLanguageChange: (language: string) => void;
}

const MessagePsychology: React.FC<MessagePsychologyProps> = ({ 
  messageStyle, 
  language,
  onMessageStyleToggle,
  onLanguageChange
}) => {
  const messageStyles = [
    { id: 'emotional', label: 'Emotional - "Transform your business dreams into reality"' },
    { id: 'rational', label: 'Rational - "Studies show 300% ROI improvement"' },
    { id: 'inspirational', label: 'Inspirational - "You can be the next success story"' },
    { id: 'humorous', label: 'Humorous - Light, entertaining, memorable' },
    { id: 'educational', label: 'Educational - Teaching, explaining, informing' },
    { id: 'authoritative', label: 'Authoritative - "Industry experts recommend this approach"' }
  ];

  const handleCheckboxChange = (styleId: string) => {
    onMessageStyleToggle(styleId);
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            Content Language
          </CardTitle>
          <CardDescription className="text-gray-300">
            Choose the language for your content generation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label className="text-white">Content Language</Label>
            <Select
              value={language}
              onValueChange={onLanguageChange}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-900 border-white/20">
                <SelectItem value="english">English</SelectItem>
                <SelectItem value="hebrew">עברית (Hebrew)</SelectItem>
                <SelectItem value="spanish">Español (Spanish)</SelectItem>
                <SelectItem value="french">Français (French)</SelectItem>
                <SelectItem value="german">Deutsch (German)</SelectItem>
                <SelectItem value="italian">Italiano (Italian)</SelectItem>
                <SelectItem value="portuguese">Português (Portuguese)</SelectItem>
                <SelectItem value="russian">Русский (Russian)</SelectItem>
                <SelectItem value="arabic">العربية (Arabic)</SelectItem>
                <SelectItem value="chinese">中文 (Chinese)</SelectItem>
                <SelectItem value="japanese">日本語 (Japanese)</SelectItem>
                <SelectItem value="korean">한국어 (Korean)</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-gray-400">
              All generated articles will be written in the selected language
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Brain className="w-5 h-5 mr-2" />
            Message Psychology
          </CardTitle>
          <CardDescription className="text-gray-300">
            Select messaging styles (you can choose multiple)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {messageStyles.map((style) => (
              <div key={style.id} className="flex items-start space-x-3">
                <Checkbox
                  id={style.id}
                  checked={messageStyle.includes(style.id)}
                  onCheckedChange={() => handleCheckboxChange(style.id)}
                  className="mt-1"
                />
                <Label 
                  htmlFor={style.id} 
                  className="text-white text-sm leading-relaxed cursor-pointer flex-1"
                  onClick={() => handleCheckboxChange(style.id)}
                >
                  {style.label}
                </Label>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MessagePsychology;
