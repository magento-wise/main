
import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Trash2, GripVertical, Plus } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Customer } from '@/types/customer';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

interface SEOKeyword {
  id: string;
  keyword_text: string;
  is_primary: boolean;
  priority_order: number;
}

interface SEOKeywordsProps {
  customer: Customer;
}

const SEOKeywords = ({ customer }: SEOKeywordsProps) => {
  const [keywords, setKeywords] = useState<SEOKeyword[]>([]);
  const queryClient = useQueryClient();

  const { data: keywordsData, isLoading } = useQuery({
    queryKey: ['seo-keywords', customer.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('seo_keywords')
        .select('*')
        .eq('customer_id', customer.id)
        .order('priority_order', { ascending: true });
      
      if (error) throw error;
      return data as SEOKeyword[];
    }
  });

  useEffect(() => {
    if (keywordsData) {
      setKeywords(keywordsData);
    }
  }, [keywordsData]);

  const saveKeywordsMutation = useMutation({
    mutationFn: async (updatedKeywords: SEOKeyword[]) => {
      // Delete all existing keywords first
      await supabase
        .from('seo_keywords')
        .delete()
        .eq('customer_id', customer.id);

      // Insert updated keywords if any exist
      if (updatedKeywords.length > 0) {
        const { error } = await supabase
          .from('seo_keywords')
          .insert(
            updatedKeywords.map((keyword, index) => ({
              customer_id: customer.id,
              keyword_text: keyword.keyword_text,
              is_primary: keyword.is_primary,
              priority_order: index
            }))
          );
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['seo-keywords', customer.id] });
      toast({
        title: "Success",
        description: "✅ Your keywords have been saved and will be used in future articles.",
      });
    },
    onError: (error) => {
      console.error('Error saving keywords:', error);
      toast({
        title: "Error",
        description: "Failed to save keywords. Please try again.",
        variant: "destructive",
      });
    }
  });

  const addKeyword = () => {
    if (keywords.length >= 15) {
      toast({
        title: "Limit Reached",
        description: "You can add up to 15 keywords maximum.",
        variant: "destructive",
      });
      return;
    }

    const newKeyword: SEOKeyword = {
      id: `temp-${Date.now()}`,
      keyword_text: '',
      is_primary: false,
      priority_order: keywords.length
    };
    
    setKeywords([...keywords, newKeyword]);
  };

  const updateKeyword = (id: string, field: keyof SEOKeyword, value: string | boolean) => {
    setKeywords(keywords.map(keyword => 
      keyword.id === id ? { ...keyword, [field]: value } : keyword
    ));
  };

  const deleteKeyword = (id: string) => {
    setKeywords(keywords.filter(keyword => keyword.id !== id));
  };

  const handleDragEnd = (result: any) => {
    if (!result.destination) return;

    const items = Array.from(keywords);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setKeywords(items);
  };

  const saveKeywords = () => {
    const validKeywords = keywords.filter(k => k.keyword_text.trim() !== '');
    saveKeywordsMutation.mutate(validKeywords);
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-white">Loading SEO keywords...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white">Your SEO Focus Keywords</CardTitle>
        <CardDescription className="text-gray-300">
          We'll integrate these keywords into the blog articles generated for your YouTube videos.
          Drag and reorder them by importance. Keywords at the top will receive more SEO weight — in titles, subheadings, and metadata.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="keywords">
            {(provided) => (
              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                {keywords.map((keyword, index) => (
                  <Draggable key={keyword.id} draggableId={keyword.id} index={index}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.draggableProps}
                        className={`flex items-center gap-3 p-3 bg-white/10 rounded-lg border border-white/20 transition-all ${
                          snapshot.isDragging ? 'shadow-lg scale-105' : ''
                        }`}
                      >
                        <div
                          {...provided.dragHandleProps}
                          className="text-gray-400 hover:text-white cursor-grab active:cursor-grabbing"
                        >
                          <GripVertical className="h-5 w-5" />
                        </div>
                        
                        <div className="flex-1">
                          <Input
                            value={keyword.keyword_text}
                            onChange={(e) => updateKeyword(keyword.id, 'keyword_text', e.target.value)}
                            placeholder="Enter keyword..."
                            className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
                            autoFocus={keyword.keyword_text === ''}
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-sm text-gray-300">Primary</label>
                          <Switch
                            checked={keyword.is_primary}
                            onCheckedChange={(checked) => updateKeyword(keyword.id, 'is_primary', checked)}
                          />
                        </div>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteKeyword(keyword.id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        <div className="flex gap-3">
          <Button
            onClick={addKeyword}
            variant="outline"
            className="bg-white/10 border-white/20 text-white hover:bg-white/20"
            disabled={keywords.length >= 15}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Another Keyword
          </Button>
          
          <Button
            onClick={saveKeywords}
            disabled={saveKeywordsMutation.isPending}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {saveKeywordsMutation.isPending ? 'Saving...' : 'Save My SEO Keyword Preferences'}
          </Button>
        </div>

        {keywords.length >= 15 && (
          <p className="text-yellow-400 text-sm">
            Maximum of 15 keywords reached.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export default SEOKeywords;
