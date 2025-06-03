
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Youtube, Plus } from 'lucide-react';
import { Loader2 } from 'lucide-react';

interface ChannelPreview {
  channelId: string;
  channelName: string;
  profileImage: string;
  subscriberCount: number;
}

interface ChannelPreviewProps {
  channelPreview: ChannelPreview;
  adding: boolean;
  onAdd: () => void;
  onCancel: () => void;
}

const ChannelPreviewComponent = ({ channelPreview, adding, onAdd, onCancel }: ChannelPreviewProps) => {
  return (
    <div className="space-y-4">
      <div className="bg-white/10 rounded-lg p-4">
        <h4 className="text-white font-medium mb-3">Channel Preview</h4>
        <div className="flex items-center space-x-4">
          <Avatar className="w-16 h-16">
            <AvatarImage src={channelPreview.profileImage} alt={channelPreview.channelName} />
            <AvatarFallback>
              <Youtube className="w-8 h-8 text-red-500" />
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <h5 className="text-white font-medium">{channelPreview.channelName}</h5>
            <p className="text-gray-400 text-sm">ID: {channelPreview.channelId}</p>
            <p className="text-gray-400 text-sm">{channelPreview.subscriberCount.toLocaleString()} subscribers</p>
          </div>
        </div>
      </div>
      <div className="flex space-x-3">
        <Button 
          onClick={onAdd}
          disabled={adding}
          className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700"
        >
          {adding && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
          <Plus className="w-4 h-4 mr-2" />
          Add Channel
        </Button>
        <Button 
          onClick={onCancel}
          variant="outline"
          className="bg-white/10 border-white/20 text-white hover:bg-white/20"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
};

export default ChannelPreviewComponent;
