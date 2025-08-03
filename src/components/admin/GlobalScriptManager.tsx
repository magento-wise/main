import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Plus, Code, Trash2, Edit2, AlertTriangle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';

interface GlobalScript {
  id: string;
  name: string;
  script_content: string;
  is_active: boolean;
  position: 'head_end' | 'body_end';
  priority: number;
  created_at: string;
  updated_at: string;
}

const GlobalScriptManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingScript, setEditingScript] = useState<GlobalScript | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    script_content: '',
    position: 'body_end' as 'head_end' | 'body_end',
    priority: 0,
    is_active: true
  });

  // Fetch global scripts
  const { data: scripts, isLoading } = useQuery({
    queryKey: ['global-scripts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('global_scripts')
        .select('*')
        .order('priority', { ascending: false });
      
      if (error) throw error;
      return data as GlobalScript[];
    }
  });

  // Create/Update script mutation
  const saveScriptMutation = useMutation({
    mutationFn: async (scriptData: typeof formData & { id?: string }) => {
      if (scriptData.id) {
        // Update existing script
        const { data, error } = await supabase
          .from('global_scripts')
          .update({
            name: scriptData.name,
            script_content: scriptData.script_content,
            position: scriptData.position,
            priority: scriptData.priority,
            is_active: scriptData.is_active
          })
          .eq('id', scriptData.id)
          .select()
          .single();
        
        if (error) throw error;
        return data;
      } else {
        // Create new script
        const { data, error } = await supabase
          .from('global_scripts')
          .insert({
            name: scriptData.name,
            script_content: scriptData.script_content,
            position: scriptData.position,
            priority: scriptData.priority,
            is_active: scriptData.is_active,
            created_by: user?.id
          })
          .select()
          .single();
        
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['global-scripts'] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: editingScript ? 'Script Updated' : 'Script Created',
        description: 'Global script has been saved successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: 'Failed to save script. Please try again.',
        variant: 'destructive',
      });
    }
  });

  // Delete script mutation
  const deleteScriptMutation = useMutation({
    mutationFn: async (scriptId: string) => {
      const { error } = await supabase
        .from('global_scripts')
        .delete()
        .eq('id', scriptId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['global-scripts'] });
      toast({
        title: 'Script Deleted',
        description: 'Global script has been removed successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Error',
        description: 'Failed to delete script. Please try again.',
        variant: 'destructive',
      });
    }
  });

  // Toggle script active status
  const toggleScriptMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('global_scripts')
        .update({ is_active })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['global-scripts'] });
    }
  });

  const resetForm = () => {
    setFormData({
      name: '',
      script_content: '',
      position: 'body_end',
      priority: 0,
      is_active: true
    });
    setEditingScript(null);
  };

  const openEditDialog = (script: GlobalScript) => {
    setEditingScript(script);
    setFormData({
      name: script.name,
      script_content: script.script_content,
      position: script.position,
      priority: script.priority,
      is_active: script.is_active
    });
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveScriptMutation.mutate(editingScript ? { ...formData, id: editingScript.id } : formData);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Global Scripts</h2>
          <p className="text-gray-300">Manage code that appears on all pages of your site</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog} className="bg-purple-600 hover:bg-purple-700">
              <Plus className="w-4 h-4 mr-2" />
              Add Script
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl bg-slate-800 border-slate-700">
            <DialogHeader>
              <DialogTitle className="text-white">
                {editingScript ? 'Edit Global Script' : 'Add Global Script'}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name" className="text-white">Script Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Google Analytics, Custom CSS, etc."
                  required
                  className="bg-slate-700 border-slate-600 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="position" className="text-white">Position</Label>
                  <Select
                    value={formData.position}
                    onValueChange={(value: 'head_end' | 'body_end') => 
                      setFormData({ ...formData, position: value })
                    }
                  >
                    <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-700 border-slate-600">
                      <SelectItem value="head_end">Before &lt;/head&gt;</SelectItem>
                      <SelectItem value="body_end">Before &lt;/body&gt;</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="priority" className="text-white">Priority</Label>
                  <Input
                    id="priority"
                    type="number"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                    placeholder="0"
                    className="bg-slate-700 border-slate-600 text-white"
                  />
                  <p className="text-xs text-gray-400 mt-1">Higher numbers load first</p>
                </div>
              </div>

              <div>
                <Label htmlFor="script_content" className="text-white">Script Code</Label>
                <Textarea
                  id="script_content"
                  value={formData.script_content}
                  onChange={(e) => setFormData({ ...formData, script_content: e.target.value })}
                  placeholder="<script>
// Your JavaScript code here
console.log('Hello World');
</script>

<!-- Or HTML/CSS -->
<style>
body { font-family: Arial; }
</style>"
                  rows={10}
                  required
                  className="bg-slate-700 border-slate-600 text-white font-mono"
                />
                <div className="flex items-center mt-2 p-2 bg-amber-900/20 rounded border border-amber-600/20">
                  <AlertTriangle className="w-4 h-4 text-amber-400 mr-2" />
                  <p className="text-xs text-amber-200">
                    Only add trusted code. Scripts have access to your entire site.
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="is_active"
                  checked={formData.is_active}
                  onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                />
                <Label htmlFor="is_active" className="text-white">Active</Label>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                  className="border-slate-600 text-white hover:bg-slate-700"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={saveScriptMutation.isPending}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  {saveScriptMutation.isPending ? 'Saving...' : (editingScript ? 'Update' : 'Create')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardContent className="p-6">
            <p className="text-white">Loading scripts...</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {scripts?.length === 0 ? (
            <Card className="bg-white/5 backdrop-blur-md border-white/10">
              <CardContent className="p-6 text-center">
                <Code className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-white mb-2">No global scripts configured</p>
                <p className="text-gray-400 text-sm">Add your first script to get started.</p>
              </CardContent>
            </Card>
          ) : (
            scripts?.map((script) => (
              <Card key={script.id} className="bg-white/5 backdrop-blur-md border-white/10">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-white flex items-center">
                        {script.name}
                        <div className="ml-2 flex items-center space-x-1">
                          <Badge variant={script.is_active ? "default" : "secondary"} className="text-xs">
                            {script.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {script.position === 'head_end' ? 'Head' : 'Body'}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            Priority: {script.priority}
                          </Badge>
                        </div>
                      </CardTitle>
                      <CardDescription className="text-gray-300">
                        Last updated: {new Date(script.updated_at).toLocaleDateString()}
                      </CardDescription>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Switch
                        checked={script.is_active}
                        onCheckedChange={(checked) => 
                          toggleScriptMutation.mutate({ id: script.id, is_active: checked })
                        }
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEditDialog(script)}
                        className="border-slate-600 text-white hover:bg-slate-700"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteScriptMutation.mutate(script.id)}
                        className="border-red-600 text-red-400 hover:bg-red-900/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <pre className="bg-slate-900/50 p-3 rounded text-sm text-gray-300 overflow-x-auto border border-slate-700">
                    <code>{script.script_content.substring(0, 200)}{script.script_content.length > 200 ? '...' : ''}</code>
                  </pre>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default GlobalScriptManager;