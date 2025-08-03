
import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Eye, EyeOff } from 'lucide-react';

interface WordPressConnectionDetailsProps {
  wordpress_url: string;
  wordpress_username: string;
  wordpress_password: string;
  onInputChange: (field: string, value: string) => void;
}

export const WordPressConnectionDetails: React.FC<WordPressConnectionDetailsProps> = ({
  wordpress_url,
  wordpress_username,
  wordpress_password,
  onInputChange
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="wordpress_url" className="text-white">WordPress Site URL</Label>
        <Input
          id="wordpress_url"
          type="url"
          placeholder="https://yoursite.com"
          value={wordpress_url}
          onChange={(e) => onInputChange('wordpress_url', e.target.value)}
          className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
        />
        <p className="text-xs text-gray-400 mt-1">
          Enter your full WordPress site URL (e.g., https://yoursite.com)
        </p>
      </div>

      <div>
        <Label htmlFor="wordpress_username" className="text-white">WordPress Username</Label>
        <Input
          id="wordpress_username"
          type="text"
          placeholder="admin"
          value={wordpress_username}
          onChange={(e) => onInputChange('wordpress_username', e.target.value)}
          className="bg-white/5 border-white/10 text-white placeholder:text-gray-400"
        />
      </div>

      <div>
        <Label htmlFor="wordpress_password" className="text-white">WordPress Password</Label>
        <div className="relative">
          <Input
            id="wordpress_password"
            type={showPassword ? "text" : "password"}
            placeholder="Your WordPress password"
            value={wordpress_password}
            onChange={(e) => onInputChange('wordpress_password', e.target.value)}
            className="bg-white/5 border-white/10 text-white placeholder:text-gray-400 pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
        <p className="text-xs text-gray-400 mt-1">
          Use your regular WordPress admin password or an Application Password
        </p>
      </div>
    </div>
  );
};
