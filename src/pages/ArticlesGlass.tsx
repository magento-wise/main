
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCustomerData } from '@/hooks/strategy/useCustomerData';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Progress } from '@/components/ui/progress';
import AppSidebar from '@/components/AppSidebar';
import LiquidGlassContainer from '@/components/liquid-glass/LiquidGlassContainer';
import LiquidGlassCard from '@/components/liquid-glass/LiquidGlassCard';
import LiquidGlassButton from '@/components/liquid-glass/LiquidGlassButton';
import { Edit3, TrendingUp, Eye, Send, Trash2, Youtube, Users, ExternalLink, ArrowRight } from 'lucide-react';

const ArticlesGlass = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { data: customer, isLoading } = useCustomerData(user, loading);
  
  // State management
  const [pendingCount, setPendingCount] = useState(12);
  const [readyCount, setReadyCount] = useState(8);
  const [rejectedCount, setRejectedCount] = useState(3);
  const [monthlyUsage, setMonthlyUsage] = useState(12);
  const [monthlyQuota, setMonthlyQuota] = useState(20);
  const [authorityScore, setAuthorityScore] = useState(67);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

  const channels = [
    { id: 1, name: "Carlos Gil", subscribers: "21K", newVideos: 3, active: true },
    { id: 2, name: "Wes McDowell", subscribers: "404K", newVideos: 1, active: true },
    { id: 3, name: "GaryVee Video Experience", subscribers: "827K", newVideos: 5, active: true },
    { id: 4, name: "Latasha James", subscribers: "223K", newVideos: 2, active: true }
  ];

  // Event handlers
  const handleGoToReview = () => {
    console.log("Navigating to review screen");
    navigate('/articles');
  };

  const handleGoToPublishing = () => {
    console.log("Redirecting to WordPress Publishing System...");
    navigate('/wp-publisher');
  };

  const handleClearRejected = () => {
    setRejectedCount(0);
    console.log("Cleared all rejected articles");
  };

  const handleScanAllChannels = () => {
    console.log("Scanning all channels for new content...");
  };

  const handleGenerateChannel = (channelId: number) => {
    console.log(`Generating articles from channel: ${channelId}`);
  };

  // Mouse tracking for interactive background
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading || isLoading) {
    return (
      <div className="min-h-screen liquid-glass-bg flex items-center justify-center">
        <LiquidGlassCard className="p-8">
          <div className="text-white text-xl animate-pulse">Loading...</div>
        </LiquidGlassCard>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const usagePercentage = (monthlyUsage / monthlyQuota) * 100;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 relative overflow-hidden">
        {/* Background Effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="background-orbs">
            <div className="orb orb-1"></div>
            <div className="orb orb-2"></div>
            <div className="orb orb-3"></div>
          </div>
          <div className="floating-particles">
            <div className="particle particle-1"></div>
            <div className="particle particle-2"></div>
            <div className="particle particle-3"></div>
          </div>
        </div>

        <AppSidebar />
        
        <div className="flex-1 flex flex-col relative z-10">
          {/* Header Section */}
          <header className="h-20 backdrop-blur-md bg-white/5 border-b border-white/10 flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1">
                <SidebarTrigger className="text-white/80 hover:text-white hover:bg-white/5 transition-all duration-300" />
                <ArrowRight className="w-4 h-4 text-white/70" />
              </div>
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-xl bg-white/5 border border-white/10">
                  <Edit3 className="w-6 h-6 text-white/90" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-white">Article Management</h1>
                  <p className="text-sm text-white/70">Transform your YouTube content into authority-building articles</p>
                </div>
              </div>
            </div>
            <div className="authority-widget flex items-center gap-3 px-4 py-2 bg-white/5 rounded-xl border border-white/10">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <div className="text-right">
                <div className="text-xs text-white/60">Authority Score</div>
                <div className="text-lg font-bold text-white">{authorityScore}/100</div>
              </div>
            </div>
          </header>

          {/* Main content area */}
          <main className="flex-1 p-6 overflow-auto">
            <LiquidGlassContainer className="max-w-7xl mx-auto space-y-8">
              
              {/* Monthly Usage Bar */}
              <LiquidGlassCard className="p-6">
                <div className="usage-container space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="text-xl font-semibold text-white mb-1">Monthly Article Usage</h3>
                      <p className="text-white/70 text-sm">Growth Plan - {monthlyQuota} articles per month</p>
                    </div>
                    <span className="text-xs text-white/60 bg-white/10 px-3 py-1 rounded-full border border-white/10">
                      Resets on July 15, 2025
                    </span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-white/90">Used: {monthlyUsage} of {monthlyQuota} articles</span>
                      <span className="text-white/90">{monthlyQuota - monthlyUsage} remaining</span>
                    </div>
                    
                    <div className="relative">
                      <Progress value={usagePercentage} className="h-2 bg-white/10" />
                      <div 
                        className="absolute top-0 left-0 h-2 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-full transition-all duration-500"
                        style={{ width: `${usagePercentage}%` }}
                      />
                    </div>
                    
                    <div className="text-sm text-white/80 bg-white/5 p-3 rounded-lg border border-white/10">
                      💡 Tip: {monthlyQuota - monthlyUsage} articles remaining this cycle. Plan your content strategy accordingly.
                    </div>
                  </div>
                </div>
              </LiquidGlassCard>

              {/* Main Status Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Pending Approval Card */}
                <LiquidGlassCard 
                  className="p-6 cursor-pointer group hover:scale-105 transition-all duration-300 border-orange-500/20 hover:border-orange-500/40"
                  onClick={handleGoToReview}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-orange-500/10 border border-orange-500/20 group-hover:bg-orange-500/20 transition-all duration-300">
                      <Eye className="w-6 h-6 text-orange-400 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <span className="text-3xl font-bold text-orange-400 drop-shadow-lg">{pendingCount}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2 drop-shadow-md">בהמתנה לאישור</h3>
                  <p className="text-white/80 text-sm mb-4">לפני הרחבה למאמר מלא</p>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-xs text-orange-300 mb-3 drop-shadow-sm">
                    Click to review and approve articles
                  </div>
                  <LiquidGlassButton 
                    variant="primary" 
                    className="w-full bg-orange-500/20 hover:bg-orange-500/30 border-orange-500/30"
                  >
                    Review Articles
                  </LiquidGlassButton>
                </LiquidGlassCard>

                {/* Ready to Publish Card */}
                <LiquidGlassCard 
                  className="p-6 cursor-pointer group hover:scale-105 transition-all duration-300 border-emerald-500/20 hover:border-emerald-500/40"
                  onClick={handleGoToPublishing}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 group-hover:bg-emerald-500/20 transition-all duration-300">
                      <Send className="w-6 h-6 text-emerald-400 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <span className="text-3xl font-bold text-emerald-400 drop-shadow-lg">{readyCount}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2 drop-shadow-md">מוכנים לשיגור</h3>
                  <p className="text-white/80 text-sm mb-4">מאמרים שהורחבו ומוכנים לפרסום</p>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-xs text-emerald-300 mb-3 drop-shadow-sm">
                    Click to go to WordPress publishing
                  </div>
                  <LiquidGlassButton 
                    variant="primary" 
                    className="w-full bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-500/30 flex items-center justify-center gap-2"
                  >
                    <ExternalLink className="w-4 h-4" />
                    Go to WordPress
                  </LiquidGlassButton>
                </LiquidGlassCard>

                {/* Rejected Articles Card */}
                <LiquidGlassCard className="p-6 group hover:scale-105 transition-all duration-300 border-red-500/20 hover:border-red-500/40">
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 group-hover:bg-red-500/20 transition-all duration-300">
                      <Trash2 className="w-6 h-6 text-red-400 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <span className="text-3xl font-bold text-red-400 drop-shadow-lg">{rejectedCount}</span>
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2 drop-shadow-md">פסולים</h3>
                  <p className="text-white/80 text-sm mb-4">מאמרים שנדחו</p>
                  <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-xs text-red-300 mb-3 drop-shadow-sm">
                    Click to clear all rejected articles
                  </div>
                  <LiquidGlassButton 
                    variant="secondary" 
                    className="w-full bg-red-500/20 hover:bg-red-500/30 border-red-500/30 flex items-center justify-center gap-2"
                    onClick={handleClearRejected}
                  >
                    <Trash2 className="w-4 h-4" />
                    Clear All
                  </LiquidGlassButton>
                </LiquidGlassCard>
              </div>

              {/* YouTube Channel Management Section */}
              <LiquidGlassCard className="p-6">
                <div className="channels-section space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                        <Youtube className="w-6 h-6 text-red-400" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold text-white drop-shadow-md">Generate New Articles</h2>
                        <p className="text-white/70 text-sm">Scan your YouTube channels for new content</p>
                      </div>
                    </div>
                    <LiquidGlassButton onClick={handleScanAllChannels}>
                      Scan All Channels
                    </LiquidGlassButton>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {channels.map(channel => (
                      <div key={channel.id} className="channel-card bg-white/5 rounded-xl p-4 border border-white/10 hover:bg-white/10 transition-all duration-300">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="p-2 rounded-full bg-red-500/20">
                            <Youtube className="w-4 h-4 text-red-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-white text-sm truncate drop-shadow-sm">{channel.name}</div>
                            <div className="flex items-center gap-1 text-white/70 text-xs">
                              <Users className="w-3 h-3" />
                              {channel.subscribers}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs bg-blue-500/20 text-blue-300 px-2 py-1 rounded-full border border-blue-500/20">
                            {channel.newVideos} new videos
                          </span>
                          <button 
                            onClick={() => handleGenerateChannel(channel.id)}
                            className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1 rounded-full transition-all duration-300 border border-white/10 hover:border-white/20"
                          >
                            Generate
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </LiquidGlassCard>

              {/* Quick Statistics Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <LiquidGlassCard className="p-4 text-center">
                  <div className="text-2xl font-bold text-white mb-1 drop-shadow-md">23</div>
                  <div className="text-sm text-white/70">Total Articles</div>
                </LiquidGlassCard>
                <LiquidGlassCard className="p-4 text-center">
                  <div className="text-2xl font-bold text-emerald-400 mb-1 drop-shadow-md">15</div>
                  <div className="text-sm text-white/70">Published</div>
                </LiquidGlassCard>
                <LiquidGlassCard className="p-4 text-center">
                  <div className="text-2xl font-bold text-blue-400 mb-1 drop-shadow-md">11</div>
                  <div className="text-sm text-white/70">New Videos</div>
                </LiquidGlassCard>
                <LiquidGlassCard className="p-4 text-center">
                  <div className="text-2xl font-bold text-purple-400 mb-1 drop-shadow-md">4</div>
                  <div className="text-sm text-white/70">Active Channels</div>
                </LiquidGlassCard>
              </div>

            </LiquidGlassContainer>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default ArticlesGlass;
