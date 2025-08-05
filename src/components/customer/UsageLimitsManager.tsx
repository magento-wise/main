import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import {
  FileText,
  Youtube,
  Crown,
  TrendingUp,
  Zap,
  Star,
  CheckCircle,
  AlertTriangle,
  ExternalLink
} from 'lucide-react';

interface PlanLimits {
  name: string;
  articles_per_month: number;
  youtube_channels: number;
  price: number;
  features: string[];
  recommended?: boolean;
}

const AVAILABLE_PLANS: PlanLimits[] = [
  {
    name: 'Starter',
    articles_per_month: 10,
    youtube_channels: 3,
    price: 29,
    features: [
      '10 articles per month',
      '3 YouTube channels',
      'Basic support',
      'Article templates'
    ]
  },
  {
    name: 'Professional',
    articles_per_month: 50,
    youtube_channels: 10,
    price: 79,
    features: [
      '50 articles per month',
      '10 YouTube channels',
      'Advanced support',
      'Custom templates',
      'Performance analytics'
    ],
    recommended: true
  },
  {
    name: 'Enterprise',
    articles_per_month: 200,
    youtube_channels: 50,
    price: 199,
    features: [
      '200 articles per month',
      '50 YouTube channels',
      'VIP support',
      'Custom templates',
      'Advanced analytics',
      'Custom integrations'
    ]
  }
];

const UsageLimitsManager: React.FC = () => {
  const { user } = useAuth();
  const [currentPlan, setCurrentPlan] = useState<PlanLimits | null>(null);
  const [usage, setUsage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadCurrentPlan();
    }
  }, [user]);

  const loadCurrentPlan = async () => {
    try {
      setLoading(true);

      // Get customer data (use only existing columns)
      const { data: customerData, error: customerError } = await supabase
        .from('customers')
        .select('id, created_at, user_id')
        .eq('user_id', user?.id)
        .single();

      if (customerError) {
        console.error('Error loading customer data:', customerError);
        return;
      }

      // Find current plan based on limits
      const plan = AVAILABLE_PLANS.find(p =>
        p.articles_per_month === 10 && // Default since column doesn't exist
        p.youtube_channels === 2 // Default since column doesn't exist
      ) || AVAILABLE_PLANS[0];

      setCurrentPlan(plan);

      // Get current usage
      const currentMonth = new Date().toISOString().slice(0, 7);

      const { count: articlesCount } = await supabase
        .from('articles')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', customerData.user_id)
        .gte('created_at', `${currentMonth}-01`)
        .lt('created_at', `${currentMonth}-32`);

      const { count: channelsCount } = await supabase
        .from('youtube_channels')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', customerData.user_id)
        .eq('active_status', true);

      setUsage({
        articles_used: articlesCount || 0,
        channels_used: channelsCount || 0,
        articles_limit: 10, // Default since column doesn't exist
        channels_limit: 2 // Default since column doesn't exist
      });

    } catch (error) {
      console.error('Error loading plan data:', error);
      toast.error('Error loading plan data');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgrade = (plan: PlanLimits) => {
    // In a real app, this would redirect to billing/payment
    toast.success(`Upgrade to ${plan.name} - Redirecting to payment page`);
    // navigate('/billing/upgrade', { state: { plan } });
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5" />
            Usage Limits Management
          </CardTitle>
          <CardDescription>Loading plan data...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!currentPlan || !usage) {
    return null;
  }

  const articlesProgress = (usage.articles_used / usage.articles_limit) * 100;
  const channelsProgress = (usage.channels_used / usage.channels_limit) * 100;

  return (
    <div className="space-y-6">
      {/* Current Plan Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="h-5 w-5" />
            Your Current Plan
          </CardTitle>
          <CardDescription>
            {currentPlan.name} - ${currentPlan.price}/month
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">

          {/* Usage Progress */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  <span className="font-medium">Articles per month</span>
                </div>
                <Badge variant={articlesProgress >= 90 ? "destructive" : articlesProgress >= 75 ? "secondary" : "default"}>
                  {usage.articles_limit - usage.articles_used} remaining
                </Badge>
              </div>
              <Progress value={articlesProgress} className="h-2" />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{usage.articles_used} of {usage.articles_limit}</span>
                <span>{articlesProgress.toFixed(1)}%</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Youtube className="h-4 w-4" />
                  <span className="font-medium">YouTube Channels</span>
                </div>
                <Badge variant={channelsProgress >= 90 ? "destructive" : channelsProgress >= 75 ? "secondary" : "default"}>
                  {usage.channels_limit - usage.channels_used} remaining
                </Badge>
              </div>
              <Progress value={channelsProgress} className="h-2" />
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>{usage.channels_used} of {usage.channels_limit}</span>
                <span>{channelsProgress.toFixed(1)}%</span>
              </div>
            </div>
          </div>

          {/* Current Plan Features */}
          <div className="pt-4 border-t">
            <h4 className="font-medium mb-3">Current Plan Features:</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {currentPlan.features.map((feature, index) => (
                <div key={index} className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Available Plans */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Available Plans
          </CardTitle>
          <CardDescription>
            Choose the plan that best fits your needs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {AVAILABLE_PLANS.map((plan) => (
              <Card key={plan.name} className={`relative ${plan.recommended ? 'border-blue-500 bg-blue-50' : ''}`}>
                {plan.recommended && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-blue-500 text-white">Recommended</Badge>
                  </div>
                )}
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {plan.name === 'Enterprise' && <Crown className="h-4 w-4" />}
                    {plan.name === 'Professional' && <TrendingUp className="h-4 w-4" />}
                    {plan.name === 'Starter' && <Star className="h-4 w-4" />}
                    {plan.name}
                  </CardTitle>
                  <CardDescription>
                    ${plan.price}/month
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm">Articles per month:</span>
                        <span className="font-medium">{plan.articles_per_month}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm">YouTube channels:</span>
                        <span className="font-medium">{plan.youtube_channels}</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Features:</h4>
                      <ul className="text-sm space-y-1">
                        {plan.features.map((feature, index) => (
                          <li key={index} className="flex items-center gap-2">
                            <CheckCircle className="h-3 w-3 text-green-500" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Button
                      className="w-full"
                      onClick={() => handleUpgrade(plan)}
                      variant={plan.recommended ? "default" : "outline"}
                    >
                      {plan.name === currentPlan.name ? 'Current Plan' : 'Upgrade'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Usage Tips */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Efficient Usage Tips
          </CardTitle>
          <CardDescription>
            Make the most of your plan limits
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium mb-2">For Articles:</h4>
              <ul className="text-sm space-y-1">
                <li>• Plan your articles in advance</li>
                <li>• Use templates to save time</li>
                <li>• Review articles before publishing</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">For YouTube Channels:</h4>
              <ul className="text-sm space-y-1">
                <li>• Choose active channels with new content</li>
                <li>• Monitor channel activity regularly</li>
                <li>• Remove inactive channels</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UsageLimitsManager; 