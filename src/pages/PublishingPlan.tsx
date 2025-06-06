
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CreditCard, 
  Check, 
  AlertTriangle, 
  CheckCircle, 
  Star,
  Users,
  Zap
} from 'lucide-react';

interface Plan {
  posts: number;
  name: string;
  price: number;
  description: string;
  features: string[];
  recommended: boolean;
  savings: string | null;
  planLevel: number;
}

interface Subscription {
  status: string;
  planLevel: number;
  planName: string;
}

const PublishingPlan = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [currentSubscription, setCurrentSubscription] = useState<Subscription | null>({
    status: 'active',
    planLevel: 5,
    planName: 'Starter'
  });
  const [connectedSources] = useState(2); // Mock data
  const [showPayment, setShowPayment] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  const planCards: Plan[] = [
    {
      posts: 5,
      name: "Starter",
      price: 29,
      description: "Perfect for testing the waters",
      features: [
        "5 high-quality posts per month",
        "Basic AI content generation", 
        "Email support",
        "3 content sources included"
      ],
      recommended: false,
      savings: null,
      planLevel: 1
    },
    {
      posts: 10,
      name: "Growth",
      price: 49,
      description: "Great for consistent presence",
      features: [
        "10 engaging posts per month",
        "Advanced AI content",
        "Priority email support", 
        "5 content sources included",
        "Content calendar"
      ],
      recommended: false,
      savings: null,
      planLevel: 2
    },
    {
      posts: 15,
      name: "Professional",
      price: 79,
      description: "Most popular choice",
      features: [
        "15 premium posts per month",
        "Premium AI with trends analysis",
        "Phone & email support",
        "10 content sources included", 
        "A/B testing tools",
        "Advanced analytics"
      ],
      recommended: true,
      savings: "Best Value",
      planLevel: 3
    },
    {
      posts: 20,
      name: "Business",
      price: 99,
      description: "For active content creators",
      features: [
        "20 optimized posts per month",
        "Enterprise-grade AI",
        "Dedicated account manager",
        "15 content sources included",
        "Team collaboration tools",
        "Custom content templates"
      ],
      recommended: false,
      savings: null,
      planLevel: 4
    },
    {
      posts: 50,
      name: "Enterprise",
      price: 199,
      description: "Maximum content velocity",
      features: [
        "50 posts per month",
        "Custom AI models",
        "24/7 priority support",
        "Unlimited content sources",
        "White-label options",
        "API access",
        "Custom integrations"
      ],
      recommended: false,
      savings: "60% cheaper per post",
      planLevel: 5
    }
  ];

  const checkSubscription = (plan: Plan) => {
    if (!currentSubscription || currentSubscription.status !== 'active') {
      return { needsPayment: true, message: "No active subscription" };
    }
    
    if (currentSubscription.planLevel >= plan.planLevel) {
      return { needsPayment: false, message: "Current plan supports this frequency" };
    }
    
    return { 
      needsPayment: true, 
      message: `Upgrade required from ${currentSubscription.planName} to ${plan.name}` 
    };
  };

  const handlePlanSelect = (plan: Plan) => {
    setSelectedPlan(plan);
    const result = checkSubscription(plan);
    setShowPayment(result.needsPayment);
  };

  const handleUpgrade = async () => {
    setPaymentLoading(true);
    // Simulate payment process
    setTimeout(() => {
      setPaymentLoading(false);
      setShowPayment(false);
      // Redirect to success or next step
    }, 2000);
  };

  const ContentSourceCheck = () => {
    if (!selectedPlan) return null;
    
    const recommendedSources = Math.ceil(selectedPlan.posts / 3);
    const isInsufficient = connectedSources < recommendedSources;
    
    return (
      <div className={`rounded-lg border-2 p-6 mt-6 ${
        isInsufficient ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200'
      }`}>
        <div className="flex items-start gap-3">
          {isInsufficient ? (
            <AlertTriangle className="w-6 h-6 text-yellow-500 mt-1 shrink-0" />
          ) : (
            <CheckCircle className="w-6 h-6 text-green-500 mt-1 shrink-0" />
          )}
          <div className="flex-1">
            <h3 className={`font-semibold mb-2 ${
              isInsufficient ? 'text-yellow-900' : 'text-green-900'
            }`}>
              Content Sources Analysis
            </h3>
            
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-white rounded-lg p-3">
                <div className="text-sm text-gray-600">Connected Sources</div>
                <div className="text-2xl font-bold text-gray-900">{connectedSources}</div>
              </div>
              <div className="bg-white rounded-lg p-3">
                <div className="text-sm text-gray-600">Recommended</div>
                <div className="text-2xl font-bold text-blue-600">{recommendedSources}</div>
              </div>
            </div>
            
            {isInsufficient ? (
              <div>
                <p className="text-yellow-800 mb-3">
                  ⚠️ You may not have enough fresh content sources to support {selectedPlan.posts} posts/month reliably.
                </p>
                <div className="space-y-2">
                  <h4 className="font-medium text-yellow-900">Suggested Actions:</h4>
                  <ul className="space-y-1 text-sm text-yellow-800">
                    <li>• Connect {recommendedSources - connectedSources} more YouTube channels</li>
                    <li>• Use trending/AI-sourced content as fallback</li>
                    <li>• Bank unused post credits for next month</li>
                    <li>• Consider reducing to {connectedSources * 3} posts/month</li>
                  </ul>
                </div>
              </div>
            ) : (
              <p className="text-green-800">
                ✅ Perfect! You have sufficient content sources for {selectedPlan.posts} posts/month.
              </p>
            )}
          </div>
        </div>
        
        <div className="flex gap-3 mt-4">
          <Button 
            className="flex-1" 
            onClick={() => navigate('/channels')}
          >
            Connect More Sources
          </Button>
          <Button 
            variant="outline" 
            className="flex-1"
            onClick={() => navigate('/strategy')}
          >
            Proceed with Current Settings
          </Button>
        </div>
      </div>
    );
  };

  const PaymentPrompt = () => {
    if (!selectedPlan || !currentSubscription) return null;

    return (
      <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6 mt-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center shrink-0">
            <CreditCard className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-blue-900">Upgrade Required</h3>
            <p className="text-blue-700">To publish {selectedPlan.posts} posts/month, upgrade to {selectedPlan.name}</p>
          </div>
        </div>
        
        <div className="bg-white rounded-lg p-4 mb-4">
          <div className="flex justify-between items-center">
            <span className="text-gray-600">Current Plan:</span>
            <span className="font-medium">{currentSubscription.planName} - 5 posts/month</span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="text-gray-600">Upgrading to:</span>
            <span className="font-bold text-blue-600">{selectedPlan.name} - {selectedPlan.posts} posts/month</span>
          </div>
          <div className="flex justify-between items-center mt-2 pt-2 border-t">
            <span className="text-gray-900 font-medium">Monthly Price:</span>
            <span className="text-2xl font-bold text-blue-600">${selectedPlan.price}/month</span>
          </div>
        </div>
        
        <Button 
          className="w-full bg-blue-600 hover:bg-blue-700" 
          onClick={handleUpgrade}
          disabled={paymentLoading}
        >
          {paymentLoading ? 'Processing...' : `Upgrade to ${selectedPlan.name} Plan`}
        </Button>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
        <AppSidebar />
        
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-white/10 bg-slate-900/50 backdrop-blur-md flex items-center justify-between px-6">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-white hover:bg-white/10" />
              <div>
                <h1 className="text-2xl font-bold text-white">Choose Your Monthly Publishing Plan</h1>
                <p className="text-sm text-gray-300">Select how many posts you want published per month</p>
              </div>
            </div>
          </header>

          <main className="flex-1 p-6">
            <div className="max-w-7xl mx-auto">
              {/* Plan Selection Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                {planCards.map((plan) => (
                  <Card 
                    key={plan.name}
                    className={`relative cursor-pointer transition-all hover:shadow-lg ${
                      plan.recommended ? 'ring-2 ring-blue-500 scale-105' : ''
                    } ${
                      selectedPlan?.name === plan.name ? 'ring-2 ring-green-500 bg-green-50' : 'bg-white/10 border-white/20'
                    }`}
                    onClick={() => handlePlanSelect(plan)}
                  >
                    {plan.recommended && (
                      <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-blue-500 text-white">
                        Most Popular
                      </Badge>
                    )}
                    {plan.savings && !plan.recommended && (
                      <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-green-500 text-white">
                        {plan.savings}
                      </Badge>
                    )}
                    
                    <CardHeader className="text-center">
                      <div className="flex items-center justify-center gap-2 mb-2">
                        {plan.name === 'Enterprise' && <Zap className="w-5 h-5 text-yellow-500" />}
                        {plan.name === 'Business' && <Users className="w-5 h-5 text-blue-500" />}
                        {plan.recommended && <Star className="w-5 h-5 text-blue-500" />}
                      </div>
                      <CardTitle className={selectedPlan?.name === plan.name ? 'text-gray-900' : 'text-white'}>
                        {plan.name}
                      </CardTitle>
                      <CardDescription className={selectedPlan?.name === plan.name ? 'text-gray-600' : 'text-gray-300'}>
                        {plan.description}
                      </CardDescription>
                      <div className="mt-4">
                        <span className={`text-3xl font-bold ${selectedPlan?.name === plan.name ? 'text-gray-900' : 'text-white'}`}>
                          ${plan.price}
                        </span>
                        <span className={`text-sm ${selectedPlan?.name === plan.name ? 'text-gray-600' : 'text-gray-400'}`}>
                          /month
                        </span>
                      </div>
                      <div className={`text-lg font-semibold ${selectedPlan?.name === plan.name ? 'text-blue-600' : 'text-blue-400'}`}>
                        {plan.posts} posts/month
                      </div>
                    </CardHeader>
                    
                    <CardContent>
                      <ul className="space-y-2 mb-6">
                        {plan.features.map((feature, index) => (
                          <li key={index} className="flex items-start gap-2">
                            <Check className={`w-4 h-4 mt-0.5 shrink-0 ${
                              selectedPlan?.name === plan.name ? 'text-green-600' : 'text-green-400'
                            }`} />
                            <span className={`text-sm ${
                              selectedPlan?.name === plan.name ? 'text-gray-700' : 'text-gray-300'
                            }`}>
                              {feature}
                            </span>
                          </li>
                        ))}
                      </ul>
                      
                      <Button 
                        className={`w-full ${
                          selectedPlan?.name === plan.name 
                            ? 'bg-green-600 hover:bg-green-700 text-white' 
                            : 'bg-blue-600 hover:bg-blue-700'
                        }`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePlanSelect(plan);
                        }}
                      >
                        {selectedPlan?.name === plan.name ? 'Selected' : `Select ${plan.name}`}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>

              {/* Conditional Content */}
              {selectedPlan && (
                <div className="space-y-6">
                  {showPayment && <PaymentPrompt />}
                  <ContentSourceCheck />
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default PublishingPlan;
