import React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ArticlePreviewCard } from "@/components/articles/ArticlePreviewCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";

const LoadingGrid = () => (
  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
    {Array.from({ length: 6 }).map((_, i) => (
      <Skeleton key={i} className="h-[520px] rounded-2xl bg-white/10" />
    ))}
  </div>
);

// Service function to get previews
const getPreviewsForUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("No user found");

  const { data, error } = await supabase
    .from('article_previews')
    .select(`
      id,
      channel_name,
      video_title,
      video_url,
      suggested_title,
      summary,
      strategic_value,
      strategic_fit,
      created_at,
      status,
      video_id
    `)
    .or(`user_id.eq.${user.id},customer_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  if (error) throw error;

  // Transform data to include youtube_thumbnail_url
  return data?.map(preview => ({
    ...preview,
    youtube_thumbnail_url: preview.video_id ? `https://img.youtube.com/vi/${preview.video_id}/hqdefault.jpg` : null
  })) || [];
};

export default function ARDashboard() {
  const { user } = useAuth();
  
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["article-previews-ar"],
    queryFn: getPreviewsForUser,
    refetchOnWindowFocus: false,
    enabled: !!user,
  });

  const handleArticleGenerated = (previewId: string) => {
    console.log('🔄 Article generated, refetching data...');
    // Refetch data after a short delay to allow the database to update
    setTimeout(() => {
      refetch();
    }, 2000);
  };

  return (
    <div className="min-h-screen w-full bg-[#2b0f49] px-6 py-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6">
          <h1 className="text-2xl font-bold text-white">AR Dashboard</h1>
          <p className="text-white/70">AI-generated article ideas from your tracked YouTube channels</p>
        </header>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="bg-white/10">
            <TabsTrigger value="all" className="text-white data-[state=active]:bg-purple-600">
              All
            </TabsTrigger>
            <TabsTrigger value="new-suggestions" className="text-white data-[state=active]:bg-purple-600">
              New Suggestions
            </TabsTrigger>
            <TabsTrigger value="approved" className="text-white data-[state=active]:bg-purple-600">
              Approved
            </TabsTrigger>
            <TabsTrigger value="rejected" className="text-white data-[state=active]:bg-purple-600">
              Rejected
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6">
            {isLoading ? (
              <LoadingGrid />
            ) : error ? (
              <Alert variant="destructive">
                <AlertDescription>Failed to load suggestions. Try again.</AlertDescription>
              </Alert>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(data ?? []).map((p) => (
                  <ArticlePreviewCard
                    key={p.id}
                    id={p.id!}
                    channel_name={p.channel_name}
                    video_title={p.video_title}
                    video_url={p.video_url}
                    youtube_thumbnail_url={p.youtube_thumbnail_url}
                    suggested_title={p.suggested_title}
                    summary={p.summary}
                    strategic_value={p.strategic_value}
                    strategic_fit={p.strategic_fit}
                    created_at={p.created_at}
                    status={(p.status as any) ?? "pending"}
                    onOpen={handleArticleGenerated}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="new-suggestions" className="mt-6">
            {isLoading ? (
              <LoadingGrid />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(data ?? [])
                  .filter((p) => p.status === "pending")
                  .map((p) => (
                    <ArticlePreviewCard 
                      key={p.id} 
                      {...(p as any)} 
                      id={p.id!} 
                      onOpen={handleArticleGenerated}
                    />
                  ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="approved" className="mt-6">
            {isLoading ? (
              <LoadingGrid />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(data ?? [])
                  .filter((p) => p.status === "approved")
                  .map((p) => (
                    <ArticlePreviewCard 
                      key={p.id} 
                      {...(p as any)} 
                      id={p.id!} 
                      onOpen={handleArticleGenerated}
                    />
                  ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="rejected" className="mt-6">
            {isLoading ? (
              <LoadingGrid />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {(data ?? [])
                  .filter((p) => p.status === "rejected")
                  .map((p) => (
                    <ArticlePreviewCard 
                      key={p.id} 
                      {...(p as any)} 
                      id={p.id!} 
                      onOpen={handleArticleGenerated}
                    />
                  ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
