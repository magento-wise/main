import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { UserPrivilege, useAllUserPrivileges, useGrantPrivilege, useRevokePrivilege } from '@/hooks/useUserPrivileges';
import { 
  Shield, Plus, Trash2, Calendar, User,
  FileText,
  Code
} from 'lucide-react';
import { format } from 'date-fns';

const PRIVILEGE_LABELS: Record<UserPrivilege, string> = {
  admin_full_access: '🔑 Full Admin Access',
  view_all_users: '👥 View All Users',
  manage_users: '✏️ Manage Users',
  delete_users: '🗑️ Delete Users',
  view_content: 'View Content',
  manage_content: '📝 Manage Content',
  delete_content: '🗑️ Delete Content',
  view_analytics: '📊 View Analytics',
  manage_system_settings: '⚙️ System Settings',
  manage_api_keys: '🔐 API Keys',
  view_audit_logs: '📋 Audit Logs',
  manage_developers: 'Manage Developers',
  view_financial_data: '💰 Financial Data',
  manage_notifications: '🔔 Notifications'
};

const PrivilegeManagement: React.FC = () => {
  const { data: privileges, isLoading } = useAllUserPrivileges();
  const grantPrivilege = useGrantPrivilege();
  const revokePrivilege = useRevokePrivilege();
  
  const [isGrantDialogOpen, setIsGrantDialogOpen] = useState(false);
  const [grantForm, setGrantForm] = useState({
    userId: '',
    privilege: '' as UserPrivilege,
    expiresAt: '',
    notes: ''
  });

  const handleGrantPrivilege = async () => {
    if (!grantForm.userId || !grantForm.privilege) return;
    
    await grantPrivilege.mutateAsync({
      userId: grantForm.userId,
      privilege: grantForm.privilege,
      expiresAt: grantForm.expiresAt || undefined,
      notes: grantForm.notes || undefined
    });
    
    setIsGrantDialogOpen(false);
    setGrantForm({ userId: '', privilege: '' as UserPrivilege, expiresAt: '', notes: '' });
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-muted rounded w-1/2"></div>
            <div className="h-8 bg-muted rounded"></div>
            <div className="h-4 bg-muted rounded w-3/4"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Shield className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <CardTitle className="text-white">User Privileges Management</CardTitle>
                <CardDescription className="text-gray-300">
                  Manage granular permissions for all users
                </CardDescription>
              </div>
            </div>
            
            <Dialog open={isGrantDialogOpen} onOpenChange={setIsGrantDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700">
                  <Plus className="w-4 h-4 mr-2" />
                  Grant Privilege
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-slate-900 border-slate-700">
                <DialogHeader>
                  <DialogTitle className="text-white">Grant New Privilege</DialogTitle>
                  <DialogDescription className="text-gray-300">
                    Grant a specific privilege to a user
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="userId" className="text-white">User ID</Label>
                    <Input
                      id="userId"
                      value={grantForm.userId}
                      onChange={(e) => setGrantForm({ ...grantForm, userId: e.target.value })}
                      placeholder="Enter user UUID"
                      className="bg-slate-800 border-slate-600 text-white"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="privilege" className="text-white">Privilege</Label>
                    <Select 
                      value={grantForm.privilege} 
                      onValueChange={(value: UserPrivilege) => setGrantForm({ ...grantForm, privilege: value })}
                    >
                      <SelectTrigger className="bg-slate-800 border-slate-600 text-white">
                        <SelectValue placeholder="Select a privilege" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-600">
                        {Object.entries(PRIVILEGE_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key} className="text-white hover:bg-slate-700">
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="expiresAt" className="text-white">Expires At (Optional)</Label>
                    <Input
                      id="expiresAt"
                      type="datetime-local"
                      value={grantForm.expiresAt}
                      onChange={(e) => setGrantForm({ ...grantForm, expiresAt: e.target.value })}
                      className="bg-slate-800 border-slate-600 text-white"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="notes" className="text-white">Notes (Optional)</Label>
                    <Textarea
                      id="notes"
                      value={grantForm.notes}
                      onChange={(e) => setGrantForm({ ...grantForm, notes: e.target.value })}
                      placeholder="Add any notes about this privilege grant"
                      className="bg-slate-800 border-slate-600 text-white"
                    />
                  </div>
                </div>
                
                <DialogFooter>
                  <Button
                    onClick={handleGrantPrivilege}
                    disabled={!grantForm.userId || !grantForm.privilege || grantPrivilege.isPending}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {grantPrivilege.isPending ? 'Granting...' : 'Grant Privilege'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="space-y-4">
            {privileges?.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No custom privileges granted yet</p>
                <p className="text-sm">All access is currently managed through owner_config table</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {privileges?.map((privilege: any) => (
                  <div key={privilege.id} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700">
                    <div className="flex items-center space-x-4">
                      <User className="w-8 h-8 text-blue-400" />
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-white font-medium">
                            {privilege.profiles?.full_name || privilege.profiles?.username || 'Unknown User'}
                          </span>
                          <Badge variant="outline" className="border-blue-500 text-blue-400">
                            {PRIVILEGE_LABELS[privilege.privilege as UserPrivilege] || privilege.privilege}
                          </Badge>
                        </div>
                        <div className="flex items-center space-x-4 text-sm text-gray-400 mt-1">
                          <span className="flex items-center">
                            <Calendar className="w-3 h-3 mr-1" />
                            Granted: {format(new Date(privilege.granted_at), 'MMM dd, yyyy')}
                          </span>
                          {privilege.expires_at && (
                            <span className="flex items-center text-orange-400">
                              <Calendar className="w-3 h-3 mr-1" />
                              Expires: {format(new Date(privilege.expires_at), 'MMM dd, yyyy')}
                            </span>
                          )}
                        </div>
                        {privilege.notes && (
                          <p className="text-sm text-gray-400 mt-1">{privilege.notes}</p>
                        )}
                      </div>
                    </div>
                    
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => revokePrivilege.mutate(privilege.id)}
                      disabled={revokePrivilege.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PrivilegeManagement;