import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, FileText, Clock, Target } from 'lucide-react';

const SocialProofSection = () => {
  const metrics = [
    {
      icon: TrendingUp,
      number: "500+",
      label: "articles published daily",
      color: "text-green-400"
    },
    {
      icon: FileText,
      number: "2M+",
      label: "words of authority content created",
      color: "text-blue-400"
    },
    {
      icon: Clock,
      number: "40+",
      label: "hours saved weekly by our users",
      color: "text-purple-400"
    },
    {
      icon: Target,
      number: "89%",
      label: "of users see AI citation within 30 days",
      color: "text-orange-400"
    }
  ];

  return (
    <section className="py-24">
      <div className="container mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-20">
          <h2 className="text-4xl md:text-6xl font-bold text-white mb-8">
            Join the <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">AEO + GEO Revolution</span>
          </h2>
        </div>

        {/* Metrics Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
          {metrics.map((metric, index) => {
            const IconComponent = metric.icon;
            return (
              <Card key={index} className="glass-card glass-card-hover p-8 rounded-2xl text-center">
                <CardContent className="p-0">
                  <div className={`w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center`}>
                    <IconComponent className="w-10 h-10 text-white" />
                  </div>
                  <div className={`text-5xl font-bold ${metric.color} mb-4`}>
                    {metric.number}
                  </div>
                  <p className="text-gray-300 font-medium text-lg">
                    {metric.label}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default SocialProofSection;