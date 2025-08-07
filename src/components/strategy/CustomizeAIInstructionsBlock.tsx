import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Brain, Calendar, FileText, Edit3, Save, X, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';
import { toast } from '@/hooks/use-toast';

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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState<string>('');
  const [newInstructionContent, setNewInstructionContent] = useState<string>('');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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

  const handleEditClick = (instruction: CustomInstructionHistory) => {
    setEditingId(instruction.id);
    setEditingContent(instruction.custom_prompt_content);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingContent('');
  };

  const handleSaveEdit = async (instructionId: string) => {
    if (!editingContent.trim()) {
      toast({
        title: "Error",
        description: "Instruction content cannot be empty",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('user_prompt_overrides')
        .update({
          custom_prompt_content: editingContent,
          updated_at: new Date().toISOString(),
          metadata: { updated_from: 'strategy' }
        })
        .eq('id', instructionId);

      if (error) throw error;

      // Update local state
      setInstructions(prev => 
        prev.map(inst => 
          inst.id === instructionId 
            ? { ...inst, custom_prompt_content: editingContent, updated_at: new Date().toISOString() }
            : inst
        )
      );

      setEditingId(null);
      setEditingContent('');

      toast({
        title: "Success",
        description: "Custom instruction updated successfully",
      });
    } catch (error: any) {
      console.error('Error updating instruction:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to update instruction",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddNew = async () => {
    if (!newInstructionContent.trim()) {
      toast({
        title: "Error",
        description: "Instruction content cannot be empty",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      // Create a unique prompt name using timestamp to avoid duplicates
      const timestamp = new Date().getTime();
      const uniquePromptName = `Custom Content Generation Instructions - strategy-${timestamp}`;
      
      const { data, error } = await supabase
        .from('user_prompt_overrides')
        .insert({
          user_id: userId,
          customer_id: customerId, // Include customer_id for backward compatibility
          prompt_type: 'content_generation',
          prompt_name: uniquePromptName,
          custom_prompt_content: newInstructionContent,
          is_active: true,
          metadata: { source: 'strategy' }
        })
        .select('id, custom_prompt_content, created_at, updated_at, metadata')
        .single();

      if (error) throw error;

      // Add to local state at the beginning (most recent)
      setInstructions(prev => [data, ...prev]);
      setIsAddingNew(false);
      setNewInstructionContent('');

      toast({
        title: "Success",
        description: "New custom instruction added successfully",
      });
    } catch (error: any) {
      console.error('Error adding new instruction:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to add new instruction",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (instructionId: string) => {
    if (!confirm('Are you sure you want to delete this custom instruction? This action cannot be undone.')) {
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('user_prompt_overrides')
        .delete()
        .eq('id', instructionId);

      if (error) throw error;

      // Remove from local state
      setInstructions(prev => prev.filter(inst => inst.id !== instructionId));

      toast({
        title: "Success",
        description: "Custom instruction deleted successfully",
      });
    } catch (error: any) {
      console.error('Error deleting instruction:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to delete instruction",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-white flex items-center">
              <Brain className="w-5 h-5 mr-2" />
              Customize AI Instructions
            </CardTitle>
            <p className="text-gray-400 text-sm mt-2">
              Create and edit custom AI instructions to customize how AI generates content for your articles. 
              ALL instructions in this table are combined and used together for article generation.
            </p>
          </div>
          <Button
            onClick={() => setIsAddingNew(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white"
            disabled={isAddingNew}
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Add New Instruction Form */}
        {isAddingNew && (
          <div className="mb-6 p-4 bg-white/5 rounded-lg border border-white/10">
            <h3 className="text-white font-medium mb-3">Add New Custom Instruction</h3>
            <Textarea
              value={newInstructionContent}
              onChange={(e) => setNewInstructionContent(e.target.value)}
              placeholder="Enter your custom AI instructions here..."
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 min-h-[100px] mb-3"
            />
            <div className="flex gap-2">
              <Button
                onClick={handleAddNew}
                disabled={isSaving || !newInstructionContent.trim()}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
              <Button
                onClick={() => {
                  setIsAddingNew(false);
                  setNewInstructionContent('');
                }}
                variant="outline"
                className="border-white/20 text-gray-300 hover:bg-white/10"
              >
                <X className="w-4 h-4 mr-2" />
                Cancel
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="text-gray-400">Loading instructions...</div>
          </div>
        ) : instructions.length === 0 ? (
          <div className="text-center py-8">
            <FileText className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-400">No custom instructions found</p>
            <p className="text-sm text-gray-500 mt-2">
              Create your first custom instruction using the "Add New" button above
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
                  <TableHead className="text-gray-300">Actions</TableHead>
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
                        {editingId === instruction.id ? (
                          <Textarea
                            value={editingContent}
                            onChange={(e) => setEditingContent(e.target.value)}
                            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400 min-h-[80px] text-sm"
                          />
                        ) : (
                          <p className="text-sm leading-relaxed">
                            {truncateText(instruction.custom_prompt_content)}
                          </p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {getSourceBadge(instruction.metadata)}
                    </TableCell>
                     <TableCell>
                       <Badge 
                         variant={index === 0 ? "default" : "secondary"}
                         className={index === 0 ? "bg-green-600/20 text-green-300" : "bg-blue-600/20 text-blue-300"}
                       >
                         {index === 0 ? "Latest" : "Active"}
                       </Badge>
                     </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {editingId === instruction.id ? (
                          <>
                            <Button
                              onClick={() => handleSaveEdit(instruction.id)}
                              disabled={isSaving}
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 text-white"
                            >
                              <Save className="w-3 h-3" />
                            </Button>
                            <Button
                              onClick={handleCancelEdit}
                              size="sm"
                              variant="outline"
                              className="border-white/20 text-gray-300 hover:bg-white/10"
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          </>
                         ) : (
                           <div className="flex gap-2">
                             <Button
                               onClick={() => handleEditClick(instruction)}
                               size="sm"
                               variant="outline"
                               className="border-white/20 text-gray-300 hover:bg-white/10"
                             >
                               <Edit3 className="w-3 h-3" />
                             </Button>
                             <Button
                               onClick={() => handleDelete(instruction.id)}
                               size="sm"
                               variant="outline"
                               className="border-red-400/20 text-red-400 hover:bg-red-500/10 hover:border-red-400/40"
                               disabled={isSaving}
                             >
                               <Trash2 className="w-3 h-3" />
                             </Button>
                           </div>
                         )}
                       </div>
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