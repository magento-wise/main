
import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Calendar, Clock, Mail, User, MessageSquare, AlertCircle } from 'lucide-react';

interface TicketDetailModalProps {
  ticket: any;
  isOpen: boolean;
  onClose: () => void;
}

export const TicketDetailModal = ({ ticket, isOpen, onClose }: TicketDetailModalProps) => {
  if (!ticket) return null;

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      open: { variant: 'destructive' as const, label: 'Open' },
      in_progress: { variant: 'default' as const, label: 'In Progress' },
      resolved: { variant: 'secondary' as const, label: 'Resolved' },
      closed: { variant: 'outline' as const, label: 'Closed' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.open;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const priorityConfig = {
      low: { variant: 'secondary' as const, label: 'Low' },
      medium: { variant: 'default' as const, label: 'Medium' },
      high: { variant: 'destructive' as const, label: 'High' }
    };

    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.medium;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-slate-900 border-white/20">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Ticket Details - {ticket.ticket_number}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Ticket Info Grid */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-white/5 rounded-lg border border-white/10">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Name</p>
                <p className="text-white">{ticket.full_name}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Email</p>
                <p className="text-white">{ticket.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Created</p>
                <p className="text-white">
                  {format(new Date(ticket.created_at), 'PPP')}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-400">Last Updated</p>
                <p className="text-white">
                  {format(new Date(ticket.updated_at), 'PPP')}
                </p>
              </div>
            </div>
          </div>

          {/* Subject */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">Subject</h3>
            <p className="text-gray-300 bg-white/5 p-3 rounded-lg border border-white/10">
              {ticket.subject}
            </p>
          </div>

          {/* Priority and Status */}
          <div className="flex gap-4">
            <div>
              <p className="text-sm text-gray-400 mb-1">Priority</p>
              {getPriorityBadge(ticket.priority)}
            </div>
            <div>
              <p className="text-sm text-gray-400 mb-1">Status</p>
              {getStatusBadge(ticket.status)}
            </div>
          </div>

          {/* Message */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-2">Message</h3>
            <div className="bg-white/5 p-4 rounded-lg border border-white/10">
              <p className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                {ticket.message}
              </p>
            </div>
          </div>

          {/* Related Feature */}
          {ticket.related_feature && (
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Related Feature</h3>
              <p className="text-gray-300 bg-white/5 p-3 rounded-lg border border-white/10">
                {ticket.related_feature}
              </p>
            </div>
          )}

          {/* Admin Notes */}
          {ticket.admin_notes && (
            <div>
              <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Admin Notes
              </h3>
              <div className="bg-blue-500/10 p-4 rounded-lg border border-blue-500/20">
                <p className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {ticket.admin_notes}
                </p>
              </div>
            </div>
          )}

          {/* Attachments */}
          {ticket.attachments && ticket.attachments.length > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-white mb-2">Attachments</h3>
              <div className="space-y-2">
                {ticket.attachments.map((attachment: any, index: number) => (
                  <div key={index} className="bg-white/5 p-3 rounded-lg border border-white/10">
                    <p className="text-gray-300">{attachment.name}</p>
                    <p className="text-xs text-gray-400">
                      {(attachment.size / 1024).toFixed(1)} KB • {attachment.type}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
