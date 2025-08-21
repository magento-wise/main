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
    <section className="py-24 bg-black/20">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">
            Choose Your <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">Authority Building Plan</span>
          </h2>
          <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
            Start free, scale as you grow your digital dominance
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 max-w-7xl mx-auto">
          {plans.map((plan, index) => (
            <Card key={index} className={`relative p-8 rounded-2xl ${
              plan.popular 
                ? 'glass-card bg-gradient-to-b from-blue-900/20 to-purple-900/20 border-blue-400/50 shadow-glow transform scale-105' 
                : 'glass-card glass-card-hover'
            } transition-all duration-300`}>
              {plan.popular && (
                <Badge className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm px-4 py-2 rounded-full">
                  <Star className="w-4 h-4 mr-1" />
                  Most Popular
                </Badge>
              )}
              
              <CardHeader className="text-center pb-8">
                <CardTitle className="text-3xl font-bold text-white mb-4">{plan.name}</CardTitle>
                <div className="mb-6">
                  <span className="text-5xl font-bold text-white">{plan.price}</span>
                  <span className="text-gray-400 text-xl">{plan.period}</span>
                </div>
                <p className="text-gray-300 text-lg">{plan.description}</p>
              </CardHeader>
              
              <CardContent className="space-y-6">
                <ul className="space-y-4">
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-center gap-3">
                      <Check className="w-5 h-5 text-green-400 flex-shrink-0" />
                      <span className="text-gray-300 text-lg">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <Link to="/dashboard" className="block">
                  <Button 
                    variant={plan.ctaVariant}
                    className={`w-full mt-8 py-4 text-lg font-semibold rounded-2xl ${
                      plan.popular 
                        ? 'btn-primary text-white' 
                        : 'btn-glass text-blue-300 border-blue-300/30 hover:text-white'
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