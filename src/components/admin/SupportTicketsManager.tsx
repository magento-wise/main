
import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { MessageSquare, Clock, User, Mail, Calendar, FileText, Edit } from 'lucide-react';

interface SupportTicket {
  id: string;
  ticket_number: string;
  subject: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  related_feature: string;
  email: string;
  full_name: string;
  admin_notes: string;
  created_at: string;
  updated_at: string;
  resolved_at: string;
  customer_id: string;
  customers?: {
    company: string;
    full_name: string;
    email: string;
  };
}

const statusColors = {
  open: 'bg-red-100 text-red-800',
  in_progress: 'bg-yellow-100 text-yellow-800', 
  resolved: 'bg-green-100 text-green-800',
  closed: 'bg-gray-100 text-gray-800'
};

const priorityColors = {
  low: 'bg-blue-100 text-blue-800',
  medium: 'bg-orange-100 text-orange-800',
  high: 'bg-red-100 text-red-800',
  urgent: 'bg-purple-100 text-purple-800'
};

const statusLabels = {
  open: 'פתוחה',
  in_progress: 'בטיפול',
  resolved: 'נפתרה',
  closed: 'סגורה'
};

const priorityLabels = {
  low: 'נמוכה',
  medium: 'בינונית',
  high: 'גבוהה',
  urgent: 'דחופה'
};

const SupportTicketsManager = () => {
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [ticketStatus, setTicketStatus] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const queryClient = useQueryClient();

  const { data: tickets, isLoading } = useQuery({
    queryKey: ['support-tickets', filterStatus],
    queryFn: async () => {
      let query = supabase
        .from('support_tickets')
        .select(`
          *,
          customers:customer_id (
            company,
            full_name,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (filterStatus !== 'all') {
        query = query.eq('status', filterStatus);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as SupportTicket[];
    }
  });

  const updateTicketMutation = useMutation({
    mutationFn: async ({ ticketId, updates }: { ticketId: string; updates: any }) => {
      const { error } = await supabase
        .from('support_tickets')
        .update(updates)
        .eq('id', ticketId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] });
      toast({
        title: "הקריאה עודכנה בהצלחה",
        description: "השינויים נשמרו במערכת"
      });
      setSelectedTicket(null);
    },
    onError: (error) => {
      console.error('Error updating ticket:', error);
      toast({
        title: "שגיאה",
        description: "לא ניתן לעדכן את הקריאה",
        variant: "destructive"
      });
    }
  });

  const handleUpdateTicket = () => {
    if (!selectedTicket) return;

    const updates: any = {};
    
    if (adminNotes !== selectedTicket.admin_notes) {
      updates.admin_notes = adminNotes;
    }
    
    if (ticketStatus !== selectedTicket.status) {
      updates.status = ticketStatus;
      if (ticketStatus === 'resolved' || ticketStatus === 'closed') {
        updates.resolved_at = new Date().toISOString();
      }
    }

    if (Object.keys(updates).length > 0) {
      updateTicketMutation.mutate({ ticketId: selectedTicket.id, updates });
    }
  };

  const openTicketDetails = (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    setAdminNotes(ticket.admin_notes || '');
    setTicketStatus(ticket.status);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">טוען קריאות שירות...</div>
        </CardContent>
      </Card>
    );
  }

  const stats = {
    total: tickets?.length || 0,
    open: tickets?.filter(t => t.status === 'open').length || 0,
    inProgress: tickets?.filter(t => t.status === 'in_progress').length || 0,
    resolved: tickets?.filter(t => t.status === 'resolved').length || 0
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm text-gray-600">סה״כ קריאות</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-red-600" />
              <div>
                <p className="text-sm text-gray-600">פתוחות</p>
                <p className="text-2xl font-bold text-red-600">{stats.open}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Edit className="h-5 w-5 text-yellow-600" />
              <div>
                <p className="text-sm text-gray-600">בטיפול</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.inProgress}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <User className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm text-gray-600">נפתרו</p>
                <p className="text-2xl font-bold text-green-600">{stats.resolved}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Table */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>קריאות שירות</CardTitle>
              <CardDescription>ניהול ומעקב אחר קריאות השירות של הלקוחות</CardDescription>
            </div>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="סנן לפי סטטוס" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">הכל</SelectItem>
                <SelectItem value="open">פתוחות</SelectItem>
                <SelectItem value="in_progress">בטיפול</SelectItem>
                <SelectItem value="resolved">נפתרו</SelectItem>
                <SelectItem value="closed">סגורות</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>מספר קריאה</TableHead>
                <TableHead>לקוח</TableHead>
                <TableHead>נושא</TableHead>
                <TableHead>עדיפות</TableHead>
                <TableHead>סטטוס</TableHead>
                <TableHead>תאריך יצירה</TableHead>
                <TableHead>פעולות</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tickets?.map((ticket) => (
                <TableRow key={ticket.id}>
                  <TableCell className="font-mono">{ticket.ticket_number}</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">
                        {ticket.customers?.company || ticket.full_name || 'לקוח אנונימי'}
                      </div>
                      <div className="text-sm text-gray-500">{ticket.email}</div>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs truncate">{ticket.subject}</TableCell>
                  <TableCell>
                    <Badge className={priorityColors[ticket.priority]}>
                      {priorityLabels[ticket.priority]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={statusColors[ticket.status]}>
                      {statusLabels[ticket.status]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {new Date(ticket.created_at).toLocaleDateString('he-IL')}
                  </TableCell>
                  <TableCell>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => openTicketDetails(ticket)}
                        >
                          פתח
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            קריאה #{selectedTicket?.ticket_number}
                          </DialogTitle>
                        </DialogHeader>
                        
                        {selectedTicket && (
                          <div className="space-y-6">
                            {/* Ticket Info */}
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <h4 className="font-medium mb-2">פרטי הקריאה</h4>
                                <div className="space-y-2 text-sm">
                                  <div><strong>נושא:</strong> {selectedTicket.subject}</div>
                                  <div><strong>תכונה קשורה:</strong> {selectedTicket.related_feature}</div>
                                  <div className="flex gap-2">
                                    <strong>עדיפות:</strong>
                                    <Badge className={priorityColors[selectedTicket.priority]}>
                                      {priorityLabels[selectedTicket.priority]}
                                    </Badge>
                                  </div>
                                  <div className="flex gap-2">
                                    <strong>סטטוס נוכחי:</strong>
                                    <Badge className={statusColors[selectedTicket.status]}>
                                      {statusLabels[selectedTicket.status]}
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                              
                              <div>
                                <h4 className="font-medium mb-2">פרטי הלקוח</h4>
                                <div className="space-y-2 text-sm">
                                  <div><strong>שם:</strong> {selectedTicket.full_name || 'לא צוין'}</div>
                                  <div><strong>אימייל:</strong> {selectedTicket.email}</div>
                                  <div><strong>חברה:</strong> {selectedTicket.customers?.company || 'לא צוין'}</div>
                                  <div><strong>תאריך יצירה:</strong> {new Date(selectedTicket.created_at).toLocaleString('he-IL')}</div>
                                </div>
                              </div>
                            </div>

                            {/* Message Content */}
                            <div>
                              <h4 className="font-medium mb-2">תוכן ההודעה</h4>
                              <div className="bg-gray-50 p-4 rounded-lg text-sm whitespace-pre-wrap">
                                {selectedTicket.message}
                              </div>
                            </div>

                            {/* Admin Controls */}
                            <div className="space-y-4">
                              <div>
                                <label className="block text-sm font-medium mb-2">
                                  עדכון סטטוס
                                </label>
                                <Select value={ticketStatus} onValueChange={setTicketStatus}>
                                  <SelectTrigger>
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="open">פתוחה</SelectItem>
                                    <SelectItem value="in_progress">בטיפול</SelectItem>
                                    <SelectItem value="resolved">נפתרה</SelectItem>
                                    <SelectItem value="closed">סגורה</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              <div>
                                <label className="block text-sm font-medium mb-2">
                                  הערות אדמין
                                </label>
                                <Textarea
                                  value={adminNotes}
                                  onChange={(e) => setAdminNotes(e.target.value)}
                                  placeholder="הוסף הערות פנימיות..."
                                  rows={4}
                                />
                              </div>

                              <div className="flex justify-end gap-2">
                                <Button
                                  onClick={handleUpdateTicket}
                                  disabled={updateTicketMutation.isPending}
                                >
                                  {updateTicketMutation.isPending ? 'שומר...' : 'שמור שינויים'}
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}
                      </DialogContent>
                    </Dialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {!tickets?.length && (
            <div className="text-center py-8 text-gray-500">
              אין קריאות שירות להצגה
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SupportTicketsManager;
