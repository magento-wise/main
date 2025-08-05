import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Trash2, RotateCcw, Calendar, Tag, AlertTriangle, CheckSquare, Square } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { Checkbox } from '@/components/ui/checkbox';

interface RejectedItem {
  id: string;
  title: string;
  type: 'article' | 'preview';
  channel_name?: string;
  video_title?: string;
  rejected_at: string;
  rejected_from_stage?: string;
  created_at: string;
}

interface RejectedBinProps {
  isOpen: boolean;
  onClose: () => void;
  onRefresh?: () => void;
}

export const RejectedBin: React.FC<RejectedBinProps> = ({ isOpen, onClose, onRefresh }) => {
  const { user } = useAuth();
  const [rejectedItems, setRejectedItems] = useState<RejectedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  const fetchRejectedItems = async () => {
    if (!user) return;

    setLoading(true);
    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        throw new Error('Customer not found');
      }

      // Fetch rejected articles and previews
      const [{ data: articles }, { data: previews }] = await Promise.all([
        supabase
          .from('articles')
          .select(`
            id,
            title,
            rejected_at,
            rejected_from_stage,
            created_at,
            video_title
          `)
          .eq('user_id', customer.user_id)
          .eq('status', 'rejected')
          .order('rejected_at', { ascending: false }),
        
        supabase
          .from('article_previews')
          .select(`
            id,
            suggested_title,
            rejected_at,
            created_at,
            channel_name,
            video_title
          `)
          .eq('user_id', user.id)
          .eq('status', 'rejected')
          .order('rejected_at', { ascending: false })
      ]);

      // Combine and format items
      const combinedItems: RejectedItem[] = [
        ...(articles || []).map((article: any) => ({
          id: article.id,
          title: article.title,
          type: 'article' as const,
          video_title: article.video_title,
          rejected_at: article.rejected_at || article.created_at,
          rejected_from_stage: article.rejected_from_stage,
          created_at: article.created_at
        })),
        ...(previews || []).map((preview: any) => ({
          id: preview.id,
          title: preview.suggested_title,
          type: 'preview' as const,
          channel_name: preview.channel_name,
          video_title: preview.video_title,
          rejected_at: preview.rejected_at || preview.created_at,
          rejected_from_stage: 'New Suggestions',
          created_at: preview.created_at
        }))
      ].sort((a, b) => new Date(b.rejected_at).getTime() - new Date(a.rejected_at).getTime());

      console.log('🗑️ RejectedBin fetched items:', {
        articlesCount: articles?.length || 0,
        previewsCount: previews?.length || 0,
        totalItems: combinedItems.length,
        customerId: customer.id,
        userId: user.id,
        debug: 'RejectedBin component'
      });

      setRejectedItems(combinedItems);
    } catch (error) {
      console.error('Error fetching rejected items:', error);
      toast({
        title: 'Error',
        description: 'Failed to load rejected items',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRestore = async (item: RejectedItem) => {
    setProcessingIds(prev => new Set([...prev, item.id]));
    
    try {
      if (item.type === 'article') {
        // Restore article to New Suggestions stage
        const { error } = await supabase
          .from('articles')
          .update({
            status: 'pending',
            workflow_stage: 'queued_for_generation',
            rejected_at: null,
            rejected_from_stage: null
          })
          .eq('id', item.id);

        if (error) throw error;
      } else {
        // Restore preview to pending status
        const { error } = await supabase
          .from('article_previews')
          .update({
            status: 'pending',
            rejected_at: null
          })
          .eq('id', item.id);

        if (error) throw error;
      }

      toast({
        title: 'Item Restored',
        description: `"${item.title}" has been moved back to New Suggestions`,
        duration: 3000
      });

      // Refresh the list
      fetchRejectedItems();
      onRefresh?.();
      
    } catch (error) {
      console.error('Error restoring item:', error);
      toast({
        title: 'Restore Failed',
        description: 'Failed to restore item. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
    }
  };

  const handlePermanentDelete = async (item: RejectedItem) => {
    if (!confirm(`Are you sure you want to permanently delete "${item.title}"? This action cannot be undone.`)) {
      return;
    }

    setProcessingIds(prev => new Set([...prev, item.id]));
    
    try {
      const table = item.type === 'article' ? 'articles' : 'article_previews';
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', item.id);

      if (error) throw error;

      toast({
        title: 'Item Deleted',
        description: `"${item.title}" has been permanently deleted`,
        duration: 3000
      });

      // Refresh the list and update counter
      fetchRejectedItems();
      onRefresh?.();
      
    } catch (error) {
      console.error('Error deleting item:', error);
      toast({
        title: 'Delete Failed',
        description: 'Failed to delete item. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setProcessingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
    }
  };

  const toggleItemSelection = (itemId: string, selected: boolean) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      if (selected) {
        newSet.add(itemId);
      } else {
        newSet.delete(itemId);
      }
      return newSet;
    });
  };

  const toggleSelectAll = (selected: boolean) => {
    if (selected) {
      const allIds = rejectedItems.map(item => item.id);
      setSelectedItems(new Set(allIds));
    } else {
      setSelectedItems(new Set());
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.size === 0) return;
    
    if (!confirm(`Are you sure you want to permanently delete ${selectedItems.size} selected item(s)? This action cannot be undone.`)) {
      return;
    }

    setIsBulkProcessing(true);
    
    try {
      // Group items by type (article or preview)
      const articleIds: string[] = [];
      const previewIds: string[] = [];
      
      rejectedItems
        .filter(item => selectedItems.has(item.id))
        .forEach(item => {
          if (item.type === 'article') {
            articleIds.push(item.id);
          } else {
            previewIds.push(item.id);
          }
        });

      // Delete articles
      if (articleIds.length > 0) {
        const { error: articlesError } = await supabase
          .from('articles')
          .delete()
          .in('id', articleIds);
          
        if (articlesError) throw articlesError;
      }
      
      // Delete previews
      if (previewIds.length > 0) {
        const { error: previewsError } = await supabase
          .from('article_previews')
          .delete()
          .in('id', previewIds);
          
        if (previewsError) throw previewsError;
      }

      toast({
        title: 'Bulk Delete Successful',
        description: `${selectedItems.size} item(s) have been permanently deleted`,
        duration: 3000
      });

      // Clear selection and refresh the list
      setSelectedItems(new Set());
      fetchRejectedItems();
      onRefresh?.();
      
    } catch (error) {
      console.error('Error bulk deleting items:', error);
      toast({
        title: 'Bulk Delete Failed',
        description: 'Failed to delete selected items. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsBulkProcessing(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchRejectedItems();
      setSelectedItems(new Set()); // Reset selection when opening
    }
  }, [isOpen, user]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStageColor = (stage?: string) => {
    switch (stage) {
      case 'New Suggestions':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'awaiting_final_approval':
        return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'publishing_queue':
        return 'bg-green-500/20 text-green-300 border-green-500/30';
      default:
        return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] bg-slate-900/95 border-slate-700">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white flex items-center gap-2">
            <Trash2 className="w-5 h-5 text-red-400" />
            Rejected Content ({rejectedItems.length})
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Review and manage content that has been rejected from the workflow pipeline. You can restore items or permanently delete them.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-400">Loading rejected items...</div>
            </div>
          ) : rejectedItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400">
              <AlertTriangle className="w-12 h-12 mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Rejected Content</h3>
              <p className="text-sm text-gray-500">All your content is in the active pipeline</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="selectAll"
                    checked={selectedItems.size > 0 && selectedItems.size === rejectedItems.length}
                    onCheckedChange={(checked) => toggleSelectAll(!!checked)}
                    className="border-gray-500"
                  />
                  <label htmlFor="selectAll" className="text-sm text-gray-300 cursor-pointer select-none">
                    {selectedItems.size > 0 && selectedItems.size === rejectedItems.length
                      ? "Deselect All"
                      : "Select All"
                    }
                  </label>
                </div>
                
                {selectedItems.size > 0 && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={handleBulkDelete}
                    disabled={isBulkProcessing}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete Selected ({selectedItems.size})
                  </Button>
                )}
              </div>
              
              {rejectedItems.map((item) => (
                <Card key={item.id} className={`bg-slate-800/50 border-slate-700 ${selectedItems.has(item.id) ? 'ring-1 ring-blue-400' : ''}`}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 flex">
                        <div className="flex items-start mr-2 mt-1">
                          <Checkbox
                            id={`item-${item.id}`}
                            checked={selectedItems.has(item.id)}
                            onCheckedChange={(checked) => toggleItemSelection(item.id, !!checked)}
                            className="border-gray-500"
                          />
                        </div>
                        <div>
                          <CardTitle className="text-base font-medium text-white mb-2 line-clamp-2">
                            {item.title}
                          </CardTitle>
                          <div className="flex items-center gap-2 text-sm text-gray-400">
                            <Badge variant="outline" className={getStageColor(item.rejected_from_stage)}>
                              <Tag className="w-3 h-3 mr-1" />
                              Rejected from: {item.rejected_from_stage || 'Unknown Stage'}
                            </Badge>
                            <Badge variant="outline" className="bg-red-500/20 text-red-300 border-red-500/30">
                              {item.type === 'article' ? 'Article' : 'Preview'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleRestore(item)}
                          disabled={processingIds.has(item.id)}
                          className="text-green-400 border-green-400/30 hover:bg-green-500/10"
                        >
                          <RotateCcw className="w-4 h-4 mr-1" />
                          Restore
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handlePermanentDelete(item)}
                          disabled={processingIds.has(item.id)}
                          className="text-red-400 border-red-400/30 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-4 h-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Rejected: {formatDate(item.rejected_at)}
                      </div>
                      {item.channel_name && (
                        <div>Channel: {item.channel_name}</div>
                      )}
                      {item.video_title && (
                        <div className="truncate max-w-xs">Video: {item.video_title}</div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>

        <div className="flex justify-between items-center pt-4 border-t border-slate-700">
          <div className="text-sm text-gray-400">
            {rejectedItems.length > 0 && (
              <>
                {rejectedItems.length} rejected item{rejectedItems.length !== 1 ? 's' : ''} found
                {selectedItems.size > 0 && ` (${selectedItems.size} selected)`}
              </>
            )}
          </div>
          <div className="flex gap-2">
            {selectedItems.size > 0 && (
              <Button 
                onClick={handleBulkDelete} 
                variant="destructive" 
                size="sm" 
                disabled={isBulkProcessing}
                className="bg-red-600 hover:bg-red-700"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete Selected
              </Button>
            )}
            <Button onClick={onClose} variant="outline" className="border-slate-600">
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};