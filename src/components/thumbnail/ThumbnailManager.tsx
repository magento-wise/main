import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { 
  Image, 
  RefreshCw, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Loader2,
  Download,
  Eye,
  Settings
} from 'lucide-react';

interface ThumbnailItem {
  id: string;
  video_id: string;
  title: string;
  featured_image_url?: string | null;
  youtube_thumbnail_url?: string | null;
  type: 'article' | 'preview';
}

interface ThumbnailFixResult {
  total: number;
  fixed: number;
  failed: number;
  errors: string[];
}

export const ThumbnailManager = () => {
  const { user } = useAuth();
  const [isScanning, setIsScanning] = useState(false);
  const [isFixing, setIsFixing] = useState(false);
  const [missingThumbnails, setMissingThumbnails] = useState<ThumbnailItem[]>([]);
  const [fixProgress, setFixProgress] = useState(0);
  const [fixResults, setFixResults] = useState<ThumbnailFixResult | null>(null);
  const [scanResults, setScanResults] = useState<{
    total: number;
    missing: number;
    broken: number;
  } | null>(null);

  // Scan for missing thumbnails
  const scanForMissingThumbnails = async () => {
    if (!user) return;
    
    setIsScanning(true);
    setMissingThumbnails([]);
    setScanResults(null);

    try {
      // Get customer ID
      const { data: customer } = await supabase
        .from('customers')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (!customer) {
        toast({
          title: "Error",
          description: "Customer profile not found",
          variant: "destructive"
        });
        return;
      }

      // Fetch articles and previews with video data
      // Note: articles table doesn't have youtube_thumbnail_url, so we'll get video info through previews
      const [articlesResult, previewsResult] = await Promise.all([
        supabase
          .from('articles')
          .select(`
            id,
            title,
            featured_image_url,
            preview_id
          `)
          .eq('customer_id', customer.id)
          .not('preview_id', 'is', null),
        supabase
          .from('article_previews')
          .select(`
            id,
            video_id,
            suggested_title,
            youtube_thumbnail_url
          `)
          .eq('user_id', user.id)
          .not('video_id', 'is', null)
      ]);

      if (articlesResult.error) throw articlesResult.error;
      if (previewsResult.error) throw previewsResult.error;

      // Create a map of preview data for articles
      const previewMap = new Map(
        (previewsResult.data || []).map(preview => [preview.id, preview])
      );

      const allItems: ThumbnailItem[] = [
        // Articles with their linked preview data
        ...(articlesResult.data || []).map(article => {
          const linkedPreview = previewMap.get(article.preview_id);
          return {
            id: article.id,
            video_id: linkedPreview?.video_id || '',
            title: article.title,
            featured_image_url: article.featured_image_url,
            youtube_thumbnail_url: linkedPreview?.youtube_thumbnail_url,
            type: 'article' as const
          };
        }).filter(item => item.video_id), // Only include articles with video data
        // Direct previews
        ...(previewsResult.data || []).map(item => ({
          ...item,
          title: item.suggested_title,
          featured_image_url: null, // article_previews doesn't have featured_image_url
          type: 'preview' as const
        }))
      ];

      // Find items with missing thumbnails
      const missing = allItems.filter(item => 
        item.video_id && 
        (!item.featured_image_url || item.featured_image_url === null) &&
        (!item.youtube_thumbnail_url || item.youtube_thumbnail_url === null)
      );

      // Test thumbnail URLs to find broken ones
      const broken = await Promise.all(
        allItems.filter(item => item.featured_image_url || item.youtube_thumbnail_url)
          .map(async (item) => {
            const url = item.featured_image_url || item.youtube_thumbnail_url;
            if (!url) return null;
            
            try {
              const response = await fetch(url, { method: 'HEAD' });
              return response.ok ? null : item;
            } catch {
              return item;
            }
          })
      );

      const brokenItems = broken.filter(Boolean) as ThumbnailItem[];

      setMissingThumbnails([...missing, ...brokenItems]);
      setScanResults({
        total: allItems.length,
        missing: missing.length,
        broken: brokenItems.length
      });

      toast({
        title: "Scan Complete",
        description: `Found ${missing.length + brokenItems.length} items with missing or broken thumbnails out of ${allItems.length} total items.`
      });

    } catch (error: any) {
      console.error('Error scanning thumbnails:', error);
      toast({
        title: "Scan Failed",
        description: error.message || "Failed to scan for missing thumbnails",
        variant: "destructive"
      });
    } finally {
      setIsScanning(false);
    }
  };

  // Fix missing thumbnails
  const fixMissingThumbnails = async () => {
    if (missingThumbnails.length === 0) return;
    
    setIsFixing(true);
    setFixProgress(0);
    setFixResults(null);

    const results: ThumbnailFixResult = {
      total: missingThumbnails.length,
      fixed: 0,
      failed: 0,
      errors: []
    };

    for (let i = 0; i < missingThumbnails.length; i++) {
      const item = missingThumbnails[i];
      setFixProgress((i / missingThumbnails.length) * 100);

      try {
        // Try to fetch YouTube thumbnail
        const thumbnailUrl = await fetchYouTubeThumbnail(item.video_id);
        
        if (thumbnailUrl) {
          // Update database with new thumbnail URL
          if (item.type === 'article') {
            // For articles, we need to update the linked preview's thumbnail
            // First get the article's preview_id
            const { data: article } = await supabase
              .from('articles')
              .select('preview_id')
              .eq('id', item.id)
              .single();

            if (article?.preview_id) {
              const { error } = await supabase
                .from('article_previews')
                .update({ 
                  youtube_thumbnail_url: thumbnailUrl,
                  updated_at: new Date().toISOString()
                })
                .eq('id', article.preview_id);

              if (error) throw error;
            }
          } else {
            const { error } = await supabase
              .from('article_previews')
              .update({ 
                youtube_thumbnail_url: thumbnailUrl,
                updated_at: new Date().toISOString()
              })
              .eq('id', item.id);

            if (error) throw error;
          }

          results.fixed++;
        } else {
          results.failed++;
          results.errors.push(`Failed to fetch thumbnail for ${item.title}`);
        }

        // Small delay to avoid overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 100));

      } catch (error: any) {
        results.failed++;
        results.errors.push(`Error fixing ${item.title}: ${error.message}`);
      }
    }

    setFixProgress(100);
    setFixResults(results);
    setIsFixing(false);

    toast({
      title: "Fix Complete",
      description: `Fixed ${results.fixed} thumbnails, ${results.failed} failed.`
    });
  };

  // Fetch YouTube thumbnail with fallback qualities
  const fetchYouTubeThumbnail = async (videoId: string): Promise<string | null> => {
    const qualities = ['maxresdefault', 'hqdefault', 'mqdefault', 'sddefault'];
    
    for (const quality of qualities) {
      try {
        const url = `https://img.youtube.com/vi/${videoId}/${quality}.jpg`;
        const response = await fetch(url, { method: 'HEAD' });
        
        if (response.ok) {
          return url;
        }
      } catch {
        continue;
      }
    }
    
    return null;
  };

  // Auto-scan on component mount
  useEffect(() => {
    if (user) {
      scanForMissingThumbnails();
    }
  }, [user]);

  return (
    <Card className="bg-gray-800/50 backdrop-blur-md border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-white">
          <Image className="w-5 h-5" />
          Thumbnail Manager
        </CardTitle>
        <p className="text-gray-300 text-sm">
          Scan and fix missing or broken video thumbnails
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Scan Results */}
        {scanResults && (
          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center p-3 bg-blue-500/10 rounded-lg">
              <div className="text-2xl font-bold text-blue-400">{scanResults.total}</div>
              <div className="text-xs text-blue-300">Total Items</div>
            </div>
            <div className="text-center p-3 bg-yellow-500/10 rounded-lg">
              <div className="text-2xl font-bold text-yellow-400">{scanResults.missing}</div>
              <div className="text-xs text-yellow-300">Missing</div>
            </div>
            <div className="text-center p-3 bg-red-500/10 rounded-lg">
              <div className="text-2xl font-bold text-red-400">{scanResults.broken}</div>
              <div className="text-xs text-red-300">Broken</div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button 
            onClick={scanForMissingThumbnails}
            disabled={isScanning}
            variant="outline"
            className="flex-1"
          >
            {isScanning ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Scanning...
              </>
            ) : (
              <>
                <Eye className="w-4 h-4 mr-2" />
                Scan Thumbnails
              </>
            )}
          </Button>
          
          <Button 
            onClick={fixMissingThumbnails}
            disabled={isFixing || missingThumbnails.length === 0}
            className="flex-1"
          >
            {isFixing ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Fixing...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                Fix {missingThumbnails.length} Items
              </>
            )}
          </Button>
        </div>

        {/* Progress Bar */}
        {isFixing && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-300">Fixing thumbnails...</span>
              <span className="text-gray-300">{Math.round(fixProgress)}%</span>
            </div>
            <Progress value={fixProgress} className="h-2" />
          </div>
        )}

        {/* Fix Results */}
        {fixResults && (
          <Alert className={fixResults.failed === 0 ? 'bg-green-500/10 border-green-500/20' : 'bg-yellow-500/10 border-yellow-500/20'}>
            <div className="flex items-start gap-3">
              {fixResults.failed === 0 ? (
                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5" />
              )}
              <div className="flex-1">
                <AlertDescription className="font-medium">
                  Fix Complete: {fixResults.fixed} fixed, {fixResults.failed} failed
                </AlertDescription>
                {fixResults.errors.length > 0 && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs opacity-70">
                      View Errors ({fixResults.errors.length})
                    </summary>
                    <ul className="text-xs mt-1 space-y-1">
                      {fixResults.errors.slice(0, 5).map((error, index) => (
                        <li key={index} className="text-red-300">• {error}</li>
                      ))}
                      {fixResults.errors.length > 5 && (
                        <li className="text-gray-400">... and {fixResults.errors.length - 5} more</li>
                      )}
                    </ul>
                  </details>
                )}
              </div>
            </div>
          </Alert>
        )}

        {/* Missing Items List */}
        {missingThumbnails.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-sm font-medium text-white">Missing/Broken Thumbnails:</h4>
            <div className="max-h-40 overflow-y-auto space-y-1">
              {missingThumbnails.slice(0, 10).map((item, index) => (
                <div key={item.id} className="flex items-center justify-between p-2 bg-gray-700/30 rounded text-xs">
                  <span className="text-gray-300 truncate">{item.title}</span>
                  <Badge variant="outline" className="text-xs">
                    {item.type}
                  </Badge>
                </div>
              ))}
              {missingThumbnails.length > 10 && (
                <div className="text-center text-xs text-gray-400 py-2">
                  ... and {missingThumbnails.length - 10} more
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 