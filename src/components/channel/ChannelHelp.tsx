
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';

const ChannelHelp = () => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <span className="inline-flex items-center text-gray-400 hover:text-white cursor-pointer">
          <span className="text-sm">How to find your YouTube Channel ID</span>
          <HelpCircle className="w-4 h-4 ml-1" />
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-80 bg-white border border-gray-200 shadow-lg">
        <div className="space-y-3">
          <h4 className="font-medium text-gray-900">How to find your YouTube Channel ID</h4>
          <p className="text-sm text-gray-600">
            Follow the steps shown in this guide:
          </p>
          <div className="bg-gray-50 rounded-lg p-3">
            <video 
              src="/how-to-find-channel-id.mp4"
              controls
              className="w-full rounded"
              style={{ maxHeight: '200px' }}
            >
              Your browser does not support the video tag.
            </video>
          </div>
          <p className="text-xs text-gray-500">
            Channel IDs start with "UC" and are 24 characters long
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default ChannelHelp;
