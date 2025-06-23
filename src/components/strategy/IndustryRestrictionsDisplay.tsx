
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, Shield, AlertTriangle, Globe } from 'lucide-react';

interface IndustryRestrictionsDisplayProps {
  industryInfo?: {
    industry: string;
    details: {
      primary_sector: string;
      sub_categories: string[];
      business_type: string;
      market_focus: string;
    };
  };
  restrictionsInfo?: {
    compliance_requirements: string[];
    prohibited_topics: string[];
    tone_guidelines: string[];
    legal_considerations: string[];
    platform_restrictions: string[];
  };
}

const IndustryRestrictionsDisplay: React.FC<IndustryRestrictionsDisplayProps> = ({
  industryInfo,
  restrictionsInfo
}) => {
  if (!industryInfo && !restrictionsInfo) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="p-6">
          <div className="text-center text-gray-400">
            <Building2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>Industry and restrictions information will be automatically populated after website analysis.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Industry Information */}
      {industryInfo && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Building2 className="w-5 h-5 mr-2 text-blue-400" />
              Industry Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-300">Primary Industry</label>
                <p className="text-white font-semibold">{industryInfo.industry}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-300">Business Type</label>
                <Badge variant="secondary" className="ml-2">
                  {industryInfo.details.business_type}
                </Badge>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-300">Market Focus</label>
                <div className="flex items-center">
                  <Globe className="w-4 h-4 mr-1 text-green-400" />
                  <span className="text-white capitalize">{industryInfo.details.market_focus}</span>
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-300">Primary Sector</label>
                <p className="text-white">{industryInfo.details.primary_sector}</p>
              </div>
            </div>
            
            {industryInfo.details.sub_categories.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-300 block mb-2">Sub-categories</label>
                <div className="flex flex-wrap gap-2">
                  {industryInfo.details.sub_categories.map((category, index) => (
                    <Badge key={index} variant="outline" className="text-blue-300 border-blue-500/30">
                      {category}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Content Restrictions */}
      {restrictionsInfo && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Shield className="w-5 h-5 mr-2 text-amber-400" />
              Content Restrictions & Guidelines
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {restrictionsInfo.compliance_requirements.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-300 flex items-center mb-2">
                  <AlertTriangle className="w-4 h-4 mr-1 text-red-400" />
                  Compliance Requirements
                </label>
                <div className="flex flex-wrap gap-2">
                  {restrictionsInfo.compliance_requirements.map((req, index) => (
                    <Badge key={index} variant="destructive" className="bg-red-500/20 text-red-300">
                      {req}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {restrictionsInfo.tone_guidelines.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-300 block mb-2">Tone Guidelines</label>
                <div className="flex flex-wrap gap-2">
                  {restrictionsInfo.tone_guidelines.map((guideline, index) => (
                    <Badge key={index} variant="secondary" className="bg-green-500/20 text-green-300">
                      {guideline}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {restrictionsInfo.prohibited_topics.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-300 block mb-2">Prohibited Topics</label>
                <div className="flex flex-wrap gap-2">
                  {restrictionsInfo.prohibited_topics.map((topic, index) => (
                    <Badge key={index} variant="outline" className="text-yellow-300 border-yellow-500/30">
                      {topic}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {restrictionsInfo.legal_considerations.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-300 block mb-2">Legal Considerations</label>
                <ul className="text-gray-300 text-sm space-y-1">
                  {restrictionsInfo.legal_considerations.map((consideration, index) => (
                    <li key={index} className="flex items-start">
                      <span className="w-2 h-2 bg-blue-400 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                      {consideration}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {restrictionsInfo.platform_restrictions.length > 0 && (
              <div>
                <label className="text-sm font-medium text-gray-300 block mb-2">Platform Restrictions</label>
                <ul className="text-gray-300 text-sm space-y-1">
                  {restrictionsInfo.platform_restrictions.map((restriction, index) => (
                    <li key={index} className="flex items-start">
                      <span className="w-2 h-2 bg-purple-400 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                      {restriction}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default IndustryRestrictionsDisplay;
