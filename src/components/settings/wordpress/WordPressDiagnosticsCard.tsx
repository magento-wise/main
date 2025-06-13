
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { HelpCircle, Info } from 'lucide-react';
import { CorsHelpTab } from '../diagnostics/tabs/CorsHelpTab';
import { InstructionsTab } from '../diagnostics/tabs/InstructionsTab';

interface WordPressDiagnosticsCardProps {
  wordpress_url: string;
  wordpress_username: string;
  wordpress_password: string;
}

export const WordPressDiagnosticsCard: React.FC<WordPressDiagnosticsCardProps> = ({
  wordpress_url,
  wordpress_username,
  wordpress_password
}) => {
  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <HelpCircle className="w-5 h-5 mr-2" />
          WordPress Setup Help
        </CardTitle>
      </CardHeader>
      
      <CardContent>
        <Tabs defaultValue="instructions" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-white/5">
            <TabsTrigger value="instructions" className="text-white data-[state=active]:bg-white/10">
              <Info className="w-4 h-4 mr-2" />
              Setup Guide
            </TabsTrigger>
            <TabsTrigger value="cors" className="text-white data-[state=active]:bg-white/10">
              <HelpCircle className="w-4 h-4 mr-2" />
              CORS Help
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="instructions" className="mt-4">
            <InstructionsTab />
          </TabsContent>
          
          <TabsContent value="cors" className="mt-4">
            <CorsHelpTab wordpressUrl={wordpress_url} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
