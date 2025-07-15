import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Brain, Calendar, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

interface CustomInstructionHistory {
  id: string;
  custom_prompt_content: string;
  created_at: string;
  updated_at: string;
  metadata: any;
}

interface CustomizeAIInstructionsBlockProps {
  userId: string;
  customerId: string;
}

const CustomizeAIInstructionsBlock: React.FC<CustomizeAIInstructionsBlockProps> = ({ 
  userId, 
  customerId 
}) => {
  const [instructions, setInstructions] = useState<CustomInstructionHistory[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchInstructions = async () => {
      if (!userId || !customerId) return;
      
      setIsLoading(true);
      try {
        const { data, error } = await supabase
          .from('user_prompt_overrides')
          .select('id, custom_prompt_content, created_at, updated_at, metadata')
          .eq('user_id', userId)
          .eq('customer_id', customerId)
          .eq('prompt_type', 'content_generation')
          .order('created_at', { ascending: false })
          .limit(10);

        if (error) {
          console.error('Error fetching custom instructions:', error);
          return;
        }

        setInstructions(data || []);
      } catch (error) {
        console.error('Error fetching custom instructions:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchInstructions();
  }, [userId, customerId]);

  const truncateText = (text: string, maxLength: number = 100) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const getSourceBadge = (metadata: any) => {
    const source = metadata?.updated_from || metadata?.source;
    
    if (source === 'awaiting_final_approval_card') {
      return <Badge variant="outline" className="text-blue-300 border-blue-300">Dashboard</Badge>;
    } else if (source === 'strategy') {
      return <Badge variant="outline" className="text-purple-300 border-purple-300">Strategy</Badge>;
    }
    
    return <Badge variant="outline" className="text-gray-300 border-gray-300">System</Badge>;
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Brain className="w-5 h-5 mr-2" />
          Customize AI Instructions
        </CardTitle>
        <p className="text-gray-400 text-sm mt-2">
          These are your custom AI instructions saved from the Dashboard's "Awaiting Final Approval" card. 
          The most recent instruction is used to customize how AI generates content for all your future articles. 
          Each instruction overrides the default prompts to match your specific requirements and writing style.
        </p>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-gray-400">Loading instructions...</div>
          </div>
        ) : instructions.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-400">No custom instructions found</p>
            <p className="text-sm text-gray-500 mt-2">
              Create your first custom instruction using the form below
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-white/10">
                  <TableHead className="text-gray-300">Date</TableHead>
                  <TableHead className="text-gray-300">Custom Prompt</TableHead>
                  <TableHead className="text-gray-300">Source</TableHead>
                  <TableHead className="text-gray-300">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {instructions.map((instruction, index) => (
                  <TableRow key={instruction.id} className="border-white/10 hover:bg-white/5">
                    <TableCell className="text-gray-300">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <div>
                          <div className="text-sm">
                            {format(new Date(instruction.created_at), 'MMM d, yyyy')}
                          </div>
                          <div className="text-xs text-gray-500">
                            {format(new Date(instruction.created_at), 'h:mm a')}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-300">
                      <div className="max-w-md">
                        <p className="text-sm leading-relaxed">
                          {truncateText(instruction.custom_prompt_content)}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      {getSourceBadge(instruction.metadata)}
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={index === 0 ? "default" : "secondary"}
                        className={index === 0 ? "bg-green-600/20 text-green-300" : "bg-gray-600/20 text-gray-400"}
                      >
                        {index === 0 ? "Current" : "Previous"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CustomizeAIInstructionsBlock;