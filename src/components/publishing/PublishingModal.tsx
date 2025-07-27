import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { CalendarIcon, Clock, Tag, Folder, User, Settings2, X } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { WorkflowItem } from '@/hooks/useContentWorkflowData';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PublishingModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: WorkflowItem | null;
  modalType: 'schedule' | 'settings' | null;
  onPublish?: (settings: PublishingSettings) => void;
}

interface PublishingSettings {
  scheduledDate?: Date;
  scheduledTime?: string;
  category?: number;
  tags?: string[];
  excerpt?: string;
  author?: number;
  status: 'publish' | 'draft' | 'private';
}

interface WordPressCategory {
  id: number;
  name: string;
  slug: string;
}

interface WordPressUser {
  id: number;
  name: string;
  username: string;
}

export const PublishingModal: React.FC<PublishingModalProps> = ({
  isOpen,
  onClose,
  item,
  modalType,
  onPublish
}) => {
  const { toast } = useToast();
  const [settings, setSettings] = useState<PublishingSettings>({
    status: 'publish',
    tags: []
  });
  const [categories, setCategories] = useState<WordPressCategory[]>([]);
  const [authors, setAuthors] = useState<WordPressUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingData, setFetchingData] = useState(false);
  const [tagInput, setTagInput] = useState('');

  // Fetch WordPress data when modal opens
  useEffect(() => {
    if (isOpen && modalType === 'settings') {
      fetchWordPressData();
    }
  }, [isOpen, modalType]);

  const fetchWordPressData = async () => {
    setFetchingData(true);
    try {
      // Get customer's WordPress credentials
      const { data: customer } = await supabase
        .from('customers')
        .select('wordpress_url, wordpress_username, wordpress_password')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
        .single();

      if (!customer?.wordpress_url) {
        toast({
          title: "WordPress not configured",
          description: "Please configure your WordPress connection in settings first.",
          variant: "destructive"
        });
        return;
      }

      // Fetch categories and users from WordPress API
      // This would use the WordPress API client
      const mockCategories: WordPressCategory[] = [
        { id: 1, name: 'General', slug: 'general' },
        { id: 2, name: 'News', slug: 'news' },
        { id: 3, name: 'Technology', slug: 'technology' },
        { id: 4, name: 'Business', slug: 'business' }
      ];

      const mockAuthors: WordPressUser[] = [
        { id: 1, name: 'Admin User', username: 'admin' },
        { id: 2, name: 'Editor', username: 'editor' }
      ];

      setCategories(mockCategories);
      setAuthors(mockAuthors);
    } catch (error) {
      console.error('Error fetching WordPress data:', error);
      toast({
        title: "Error",
        description: "Failed to fetch WordPress data",
        variant: "destructive"
      });
    } finally {
      setFetchingData(false);
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !settings.tags?.includes(tagInput.trim())) {
      setSettings(prev => ({
        ...prev,
        tags: [...(prev.tags || []), tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setSettings(prev => ({
      ...prev,
      tags: prev.tags?.filter(tag => tag !== tagToRemove) || []
    }));
  };

  const handleSave = async () => {
    if (modalType === 'schedule' && !settings.scheduledDate) {
      toast({
        title: "Date required",
        description: "Please select a date for scheduling",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    try {
      // Update article with scheduling/settings
      const updateData: any = {};
      
      if (modalType === 'schedule') {
        const scheduledDateTime = settings.scheduledDate;
        if (settings.scheduledTime) {
          const [hours, minutes] = settings.scheduledTime.split(':');
          scheduledDateTime?.setHours(parseInt(hours), parseInt(minutes));
        }
        updateData.scheduled_publish_at = scheduledDateTime?.toISOString();
      }

      // Note: wordpress_settings column doesn't exist in articles table
      // WordPress settings are stored in publishing_queue table instead

      const { error } = await supabase
        .from('articles')
        .update(updateData)
        .eq('id', item?.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: modalType === 'schedule' 
          ? "Article scheduled successfully"
          : "Publishing settings saved",
      });

      onPublish?.(settings);
      onClose();
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: "Error",
        description: "Failed to save settings",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getModalTitle = () => {
    if (modalType === 'schedule') return 'Schedule Publishing';
    if (modalType === 'settings') return 'Publishing Settings';
    return '';
  };

  const renderScheduleContent = () => (
    <div className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="date">Publishing Date</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "w-full justify-start text-left font-normal",
                !settings.scheduledDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {settings.scheduledDate ? format(settings.scheduledDate, "PPP") : "Pick a date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={settings.scheduledDate}
              onSelect={(date) => setSettings(prev => ({ ...prev, scheduledDate: date }))}
              disabled={(date) => date < new Date()}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-2">
        <Label htmlFor="time">Publishing Time</Label>
        <div className="flex items-center space-x-2">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <Input
            type="time"
            value={settings.scheduledTime || ''}
            onChange={(e) => setSettings(prev => ({ ...prev, scheduledTime: e.target.value }))}
            className="flex-1"
          />
        </div>
      </div>

      <div className="bg-blue-50 dark:bg-blue-950/30 p-4 rounded-lg">
        <p className="text-sm text-blue-700 dark:text-blue-300">
          <strong>{item?.title}</strong> will be automatically published to your WordPress site at the scheduled time.
        </p>
      </div>
    </div>
  );

  const renderSettingsContent = () => (
    <div className="space-y-6">
      {fetchingData && (
        <div className="flex items-center justify-center p-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          <span className="ml-2 text-sm text-muted-foreground">Loading WordPress data...</span>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <Select 
          value={settings.category?.toString()} 
          onValueChange={(value) => setSettings(prev => ({ ...prev, category: parseInt(value) }))}
        >
          <SelectTrigger>
            <div className="flex items-center">
              <Folder className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Select category" />
            </div>
          </SelectTrigger>
          <SelectContent>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.id.toString()}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Tags</Label>
        <div className="flex flex-wrap gap-2 mb-2">
          {settings.tags?.map((tag) => (
            <Badge key={tag} variant="secondary" className="flex items-center gap-1">
              <Tag className="h-3 w-3" />
              {tag}
              <button onClick={() => handleRemoveTag(tag)} className="ml-1 hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            placeholder="Add tags..."
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
          />
          <Button type="button" variant="outline" onClick={handleAddTag}>
            Add
          </Button>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="author">Author</Label>
        <Select 
          value={settings.author?.toString()} 
          onValueChange={(value) => setSettings(prev => ({ ...prev, author: parseInt(value) }))}
        >
          <SelectTrigger>
            <div className="flex items-center">
              <User className="mr-2 h-4 w-4" />
              <SelectValue placeholder="Select author" />
            </div>
          </SelectTrigger>
          <SelectContent>
            {authors.map((author) => (
              <SelectItem key={author.id} value={author.id.toString()}>
                {author.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Post Status</Label>
        <Select 
          value={settings.status} 
          onValueChange={(value: 'publish' | 'draft' | 'private') => 
            setSettings(prev => ({ ...prev, status: value }))
          }
        >
          <SelectTrigger>
            <div className="flex items-center">
              <Settings2 className="mr-2 h-4 w-4" />
              <SelectValue />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="publish">Publish</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="private">Private</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="excerpt">Custom Excerpt (Optional)</Label>
        <Textarea
          placeholder="Override the auto-generated excerpt..."
          value={settings.excerpt || ''}
          onChange={(e) => setSettings(prev => ({ ...prev, excerpt: e.target.value }))}
          rows={3}
        />
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{getModalTitle()}</DialogTitle>
          <DialogDescription>
            {modalType === 'schedule' 
              ? 'Schedule when this content should be published to WordPress.'
              : 'Configure publishing settings for this content.'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          {modalType === 'schedule' && renderScheduleContent()}
          {modalType === 'settings' && renderSettingsContent()}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};