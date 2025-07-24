import { UserYouTubeApiKeyManager } from '@/components/admin/youtube/UserYouTubeApiKeyManager';

export default function YouTubeKeysPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2">
            YouTube API Keys
          </h1>
          <p className="text-gray-300">
            Manage your YouTube Data API v3 keys for automatic rotation and quota management
          </p>
        </div>
        
        <UserYouTubeApiKeyManager />
      </div>
    </div>
  );
}