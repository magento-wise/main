import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { 
  Search, 
  Filter, 
  Grid3X3, 
  List, 
  Check, 
  X, 
  Clock, 
  Eye, 
  MessageSquare,
  ChevronDown,
  ChevronUp,
  MoreHorizontal,
  Download,
  CheckCircle2,
  XCircle,
  Timer
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

type ContentStatus = 'pending' | 'approved' | 'rejected';
type ViewMode = 'card' | 'table';

interface ContentItem {
  id: string;
  title: string;
  summary: string;
  thumbnail: string;
  channel: string;
  duration: string;
  strategicFit: string;
  strategicValue: string;
  status: ContentStatus;
  createdAt: string;
  comments: Comment[];
  fullContent?: string;
}

interface Comment {
  id: string;
  text: string;
  author: string;
  timestamp: string;
}

// Mock data for demonstration
const mockData: ContentItem[] = [
  {
    id: '1',
    title: 'The Future of AI in Content Marketing: Revolutionary Strategies for 2024',
    summary: 'This comprehensive analysis explores cutting-edge AI technologies transforming content marketing, featuring expert insights on automation, personalization, and ROI optimization strategies that modern businesses can implement immediately.',
    thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=300&h=200&fit=crop',
    channel: 'TechForward',
    duration: '12:45',
    strategicFit: 'High - Aligns perfectly with our AI-first content strategy and target audience of marketing professionals',
    strategicValue: 'Excellent - Trending topic with high search volume and engagement potential',
    status: 'pending',
    createdAt: '2024-03-15T10:30:00Z',
    comments: [],
    fullContent: 'This is the full article content that would be displayed when expanded...'
  },
  {
    id: '2', 
    title: 'Cybersecurity Best Practices for Remote Teams: Complete Protection Guide',
    summary: 'Essential cybersecurity protocols and tools for distributed workforces, covering VPN setup, password management, secure communication channels, and incident response procedures.',
    thumbnail: 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=300&h=200&fit=crop',
    channel: 'CyberSecPro',
    duration: '18:22',
    strategicFit: 'Medium - Good fit for our business audience but slightly outside core content pillars',
    strategicValue: 'Good - Evergreen content with consistent search demand',
    status: 'approved',
    createdAt: '2024-03-14T14:20:00Z',
    comments: [
      {
        id: '1',
        text: 'Great topic, but consider adding more specific tool recommendations',
        author: 'Content Manager',
        timestamp: '2024-03-14T15:00:00Z'
      }
    ]
  },
  {
    id: '3',
    title: 'Digital Transformation Roadmap: Step-by-Step Implementation Strategy',
    summary: 'Practical framework for organizations planning digital transformation initiatives, including change management, technology selection, team training, and success metrics.',
    thumbnail: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=300&h=200&fit=crop',
    channel: 'BusinessGrowth',
    duration: '25:10',
    strategicFit: 'High - Perfect alignment with our enterprise transformation content series',
    strategicValue: 'Excellent - High-value topic for decision makers and C-suite audience',
    status: 'pending',
    createdAt: '2024-03-13T09:15:00Z',
    comments: []
  }
];

const StatusIcon = ({ status }: { status: ContentStatus }) => {
  switch (status) {
    case 'pending':
      return <Timer className="w-4 h-4 text-yellow-500" />;
    case 'approved':
      return <CheckCircle2 className="w-4 h-4 text-green-500" />;
    case 'rejected':
      return <XCircle className="w-4 h-4 text-red-500" />;
  }
};

const StatusBadge = ({ status }: { status: ContentStatus }) => {
  const styles = {
    pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    approved: 'bg-green-100 text-green-800 border-green-200',
    rejected: 'bg-red-100 text-red-800 border-red-200'
  };

  const icons = {
    pending: '🟡',
    approved: '🟢', 
    rejected: '🔴'
  };

  return (
    <Badge className={cn('border', styles[status])}>
      <span className="mr-1">{icons[status]}</span>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </Badge>
  );
};

export const ArticleReviewPage = () => {
  const [data, setData] = useState<ContentItem[]>(mockData);
  const [filteredData, setFilteredData] = useState<ContentItem[]>(mockData);
  const [viewMode, setViewMode] = useState<ViewMode>('card');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ContentStatus | 'all'>('all');
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const [reviewDialog, setReviewDialog] = useState<{
    isOpen: boolean;
    item: ContentItem | null;
    comment: string;
  }>({
    isOpen: false,
    item: null,
    comment: ''
  });

  // Filter and search logic
  useEffect(() => {
    let filtered = data;

    // Apply status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(item => item.status === statusFilter);
    }

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.summary.toLowerCase().includes(query) ||
        item.channel.toLowerCase().includes(query) ||
        item.strategicFit.toLowerCase().includes(query) ||
        item.strategicValue.toLowerCase().includes(query)
      );
    }

    setFilteredData(filtered);
  }, [data, statusFilter, searchQuery]);

  // Calculate stats
  const stats = {
    total: data.length,
    pending: data.filter(item => item.status === 'pending').length,
    approved: data.filter(item => item.status === 'approved').length,
    rejected: data.filter(item => item.status === 'rejected').length,
    progress: Math.round((data.filter(item => item.status !== 'pending').length / data.length) * 100)
  };

  const handleStatusUpdate = (itemId: string, newStatus: ContentStatus, comment?: string) => {
    setData(prev => prev.map(item => {
      if (item.id === itemId) {
        const updatedItem = { ...item, status: newStatus };
        if (comment) {
          updatedItem.comments = [...item.comments, {
            id: Date.now().toString(),
            text: comment,
            author: 'Current User',
            timestamp: new Date().toISOString()
          }];
        }
        return updatedItem;
      }
      return item;
    }));

    toast({
      title: `Article ${newStatus}`,
      description: `"${data.find(item => item.id === itemId)?.title}" has been ${newStatus}.`,
    });
  };

  const handleBulkAction = (action: 'approve' | 'reject') => {
    if (selectedItems.length === 0) {
      toast({
        title: "No items selected",
        description: "Please select items to perform bulk actions.",
        variant: "destructive"
      });
      return;
    }

    const newStatus = action === 'approve' ? 'approved' : 'rejected';
    setData(prev => prev.map(item => 
      selectedItems.includes(item.id) 
        ? { ...item, status: newStatus }
        : item
    ));

    setSelectedItems([]);
    toast({
      title: `Bulk ${action} completed`,
      description: `${selectedItems.length} items have been ${newStatus}.`,
    });
  };

  const toggleItemSelection = (itemId: string) => {
    setSelectedItems(prev => 
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedItems.length === filteredData.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(filteredData.map(item => item.id));
    }
  };

  const toggleExpand = (itemId: string) => {
    setExpandedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const openReviewDialog = (item: ContentItem) => {
    setReviewDialog({
      isOpen: true,
      item,
      comment: ''
    });
  };

  const closeReviewDialog = () => {
    setReviewDialog({
      isOpen: false,
      item: null,
      comment: ''
    });
  };

  const submitReview = (status: ContentStatus) => {
    if (reviewDialog.item) {
      handleStatusUpdate(reviewDialog.item.id, status, reviewDialog.comment);
      closeReviewDialog();
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header with Progress */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Article Review & Approval</h1>
            <p className="text-muted-foreground mt-1">Processing & Generation Section</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-foreground">
              {stats.approved + stats.rejected} of {stats.total}
            </div>
            <div className="text-sm text-muted-foreground">articles reviewed</div>
          </div>
        </div>

        {/* Progress Bar */}
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Review Progress</span>
                <span className="font-medium">{stats.progress}% Complete</span>
              </div>
              <Progress value={stats.progress} className="h-2" />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>🟡 {stats.pending} Pending</span>
                <span>🟢 {stats.approved} Approved</span>
                <span>🔴 {stats.rejected} Rejected</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search articles, channels, or content..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="w-full md:w-auto">
                  <Filter className="w-4 h-4 mr-2" />
                  Status: {statusFilter === 'all' ? 'All' : statusFilter}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setStatusFilter('all')}>
                  All Status
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setStatusFilter('pending')}>
                  🟡 Pending
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('approved')}>
                  🟢 Approved
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('rejected')}>
                  🔴 Rejected
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* View Mode Toggle */}
            <div className="flex border rounded-lg p-1">
              <Button
                variant={viewMode === 'card' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('card')}
                className="rounded-md"
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'table' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('table')}
                className="rounded-md"
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedItems.length > 0 && (
            <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">
                  {selectedItems.length} item{selectedItems.length > 1 ? 's' : ''} selected
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => handleBulkAction('approve')}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Check className="w-4 h-4 mr-1" />
                    Approve Selected
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleBulkAction('reject')}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Reject Selected
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setSelectedItems([])}
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Content Display */}
      {viewMode === 'card' ? (
        <CardView
          data={filteredData}
          selectedItems={selectedItems}
          expandedItems={expandedItems}
          onToggleSelection={toggleItemSelection}
          onToggleExpand={toggleExpand}
          onStatusUpdate={handleStatusUpdate}
          onOpenReview={openReviewDialog}
          onSelectAll={toggleSelectAll}
          allSelected={selectedItems.length === filteredData.length}
        />
      ) : (
        <TableView
          data={filteredData}
          selectedItems={selectedItems}
          onToggleSelection={toggleItemSelection}
          onStatusUpdate={handleStatusUpdate}
          onOpenReview={openReviewDialog}
          onSelectAll={toggleSelectAll}
          allSelected={selectedItems.length === filteredData.length}
        />
      )}

      {/* Review Dialog */}
      <ReviewDialog
        isOpen={reviewDialog.isOpen}
        item={reviewDialog.item}
        comment={reviewDialog.comment}
        onCommentChange={(comment) => setReviewDialog(prev => ({ ...prev, comment }))}
        onSubmit={submitReview}
        onClose={closeReviewDialog}
      />
    </div>
  );
};

// Card View Component
const CardView = ({
  data,
  selectedItems,
  expandedItems,
  onToggleSelection,
  onToggleExpand,
  onStatusUpdate,
  onOpenReview,
  onSelectAll,
  allSelected
}: {
  data: ContentItem[];
  selectedItems: string[];
  expandedItems: string[];
  onToggleSelection: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onStatusUpdate: (id: string, status: ContentStatus, comment?: string) => void;
  onOpenReview: (item: ContentItem) => void;
  onSelectAll: () => void;
  allSelected: boolean;
}) => {
  return (
    <div className="space-y-4">
      {/* Select All Header */}
      <div className="flex items-center gap-2 px-2">
        <Checkbox
          checked={allSelected}
          onCheckedChange={onSelectAll}
          id="select-all"
        />
        <label htmlFor="select-all" className="text-sm font-medium cursor-pointer">
          Select All ({data.length} items)
        </label>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {data.map((item) => (
          <Card key={item.id} className="group hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                <Checkbox
                  checked={selectedItems.includes(item.id)}
                  onCheckedChange={() => onToggleSelection(item.id)}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <StatusBadge status={item.status} />
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => onOpenReview(item)}>
                          <MessageSquare className="w-4 h-4 mr-2" />
                          Add Comment
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Eye className="w-4 h-4 mr-2" />
                          View Full Article
                        </DropdownMenuItem>
                        <DropdownMenuItem>
                          <Download className="w-4 h-4 mr-2" />
                          Export
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  <CardTitle className="text-lg line-clamp-2 mb-2">{item.title}</CardTitle>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-3">
                    <span>{item.channel}</span>
                    <span>•</span>
                    <span>{item.duration}</span>
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <img
                src={item.thumbnail}
                alt={item.title}
                className="w-full h-32 object-cover rounded-lg mb-4"
              />

              <div className="space-y-3">
                <div>
                  <h4 className="font-medium text-sm mb-1">Summary</h4>
                  <p className="text-sm text-muted-foreground line-clamp-3">{item.summary}</p>
                </div>

                {expandedItems.includes(item.id) && (
                  <div className="space-y-3 animate-in slide-in-from-top-2">
                    <div>
                      <h4 className="font-medium text-sm mb-1">Strategic Fit</h4>
                      <p className="text-sm text-muted-foreground">{item.strategicFit}</p>
                    </div>
                    <div>
                      <h4 className="font-medium text-sm mb-1">Strategic Value</h4>
                      <p className="text-sm text-muted-foreground">{item.strategicValue}</p>
                    </div>
                    {item.comments.length > 0 && (
                      <div>
                        <h4 className="font-medium text-sm mb-2">Comments ({item.comments.length})</h4>
                        <div className="space-y-2">
                          {item.comments.map((comment) => (
                            <div key={comment.id} className="bg-muted/50 p-2 rounded text-sm">
                              <p>{comment.text}</p>
                              <div className="text-xs text-muted-foreground mt-1">
                                {comment.author} • {new Date(comment.timestamp).toLocaleDateString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleExpand(item.id)}
                  className="w-full"
                >
                  {expandedItems.includes(item.id) ? (
                    <>Show Less <ChevronUp className="w-4 h-4 ml-1" /></>
                  ) : (
                    <>Show More <ChevronDown className="w-4 h-4 ml-1" /></>
                  )}
                </Button>

                {/* Action Buttons */}
                {item.status === 'pending' && (
                  <div className="flex gap-2 mt-4">
                    <Button
                      size="sm"
                      onClick={() => onStatusUpdate(item.id, 'approved')}
                      className="flex-1 bg-green-600 hover:bg-green-700"
                    >
                      <Check className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => onStatusUpdate(item.id, 'rejected')}
                      className="flex-1"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

// Table View Component
const TableView = ({
  data,
  selectedItems,
  onToggleSelection,
  onStatusUpdate,
  onOpenReview,
  onSelectAll,
  allSelected
}: {
  data: ContentItem[];
  selectedItems: string[];
  onToggleSelection: (id: string) => void;
  onStatusUpdate: (id: string, status: ContentStatus, comment?: string) => void;
  onOpenReview: (item: ContentItem) => void;
  onSelectAll: () => void;
  allSelected: boolean;
}) => {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b">
              <tr>
                <th className="text-left p-4">
                  <Checkbox
                    checked={allSelected}
                    onCheckedChange={onSelectAll}
                  />
                </th>
                <th className="text-left p-4 font-medium">Article</th>
                <th className="text-left p-4 font-medium">Channel</th>
                <th className="text-left p-4 font-medium">Status</th>
                <th className="text-left p-4 font-medium">Strategic Fit</th>
                <th className="text-left p-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item) => (
                <tr key={item.id} className="border-b hover:bg-muted/50">
                  <td className="p-4">
                    <Checkbox
                      checked={selectedItems.includes(item.id)}
                      onCheckedChange={() => onToggleSelection(item.id)}
                    />
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-16 h-12 object-cover rounded"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-medium line-clamp-2 text-sm">{item.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                          {item.summary}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-sm">
                    <div>
                      <div className="font-medium">{item.channel}</div>
                      <div className="text-muted-foreground">{item.duration}</div>
                    </div>
                  </td>
                  <td className="p-4">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="p-4 text-sm max-w-xs">
                    <p className="line-clamp-2">{item.strategicFit}</p>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      {item.status === 'pending' ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => onStatusUpdate(item.id, 'approved')}
                            className="bg-green-600 hover:bg-green-700"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => onStatusUpdate(item.id, 'rejected')}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onOpenReview(item)}
                        >
                          <MessageSquare className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};

// Review Dialog Component
const ReviewDialog = ({
  isOpen,
  item,
  comment,
  onCommentChange,
  onSubmit,
  onClose
}: {
  isOpen: boolean;
  item: ContentItem | null;
  comment: string;
  onCommentChange: (comment: string) => void;
  onSubmit: (status: ContentStatus) => void;
  onClose: () => void;
}) => {
  if (!item) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Review Article</DialogTitle>
          <DialogDescription>
            Add your feedback and approve or reject this article
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <h3 className="font-medium mb-2">{item.title}</h3>
            <p className="text-sm text-muted-foreground">{item.summary}</p>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">
              Add Comment (Optional)
            </label>
            <Textarea
              placeholder="Add your feedback, suggestions, or notes..."
              value={comment}
              onChange={(e) => onCommentChange(e.target.value)}
              rows={4}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              onClick={() => onSubmit('approved')}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              <Check className="w-4 h-4 mr-2" />
              Approve Article
            </Button>
            <Button
              variant="destructive"
              onClick={() => onSubmit('rejected')}
              className="flex-1"
            >
              <X className="w-4 h-4 mr-2" />
              Reject Article
            </Button>
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};