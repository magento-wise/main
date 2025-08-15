import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Star } from 'lucide-react';
import { Link } from 'react-router-dom';

const PricingSection = () => {
  const plans = [
    {
      name: "STARTER",
      price: "$0",
      period: "/month",
      description: "Perfect for getting started",
      features: [
        "5 articles per month",
        "1 YouTube channel",
        "Basic WordPress integration",
        "Community support"
      ],
      cta: "Start Free Trial",
      popular: false,
      ctaVariant: "outline" as const
    },
    {
      name: "AUTHORITY",
      price: "$97",
      period: "/month",
      description: "Most popular for growing businesses",
      features: [
        "20 articles per month",
        "3 YouTube channels",
        "Premium AI optimization",
        "Priority support",
        "Analytics dashboard"
      ],
      cta: "Start Authority Building",
      popular: true,
      ctaVariant: "default" as const
    },
    {
      name: "EXPERT",
      price: "$297",
      period: "/month",
      description: "For serious authority builders",
      features: [
        "50+ articles per month",
        "Unlimited channels",
        "White-label options",
        "Dedicated account manager",
        "Advanced customization"
      ],
      cta: "Scale Your Authority",
      popular: false,
      ctaVariant: "outline" as const
    }
  ];

  return (
    <section className="py-20 bg-black/20">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Choose Your <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">Authority Building Plan</span>
          </h2>
          <p className="text-xl text-gray-300 max-w-4xl mx-auto">
            Start free, scale as you grow your digital dominance
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
          {plans.map((plan, index) => (
            <Card key={index} className={`relative ${
              plan.popular 
                ? 'bg-gradient-to-b from-blue-900/30 to-purple-900/30 border-blue-400 scale-105' 
                : 'bg-white/5 border-white/10'
            } backdrop-blur-md transition-all duration-300 hover:scale-105`}>
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-blue-500 to-purple-500 text-white">
                  <Star className="w-4 h-4 mr-1" />
                  Most Popular
                </Badge>
              )}
              
              <CardHeader className="text-center">
                <CardTitle className="text-2xl font-bold text-white mb-2">{plan.name}</CardTitle>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-white">{plan.price}</span>
                  <span className="text-gray-400">{plan.period}</span>
                </div>
                <p className="text-gray-300">{plan.description}</p>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <ul className="space-y-3">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-green-400 flex-shrink-0" />
                      <span className="text-gray-300">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <Link to="/dashboard" className="block">
                  <Button 
                    variant={plan.ctaVariant}
                    className={`w-full mt-6 ${
                      plan.popular 
                        ? 'bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white' 
                        : 'border-blue-400 text-blue-400 hover:bg-blue-400/10'
                    }`}
                    size="lg"
                  >
                    {plan.cta}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default PricingSection;