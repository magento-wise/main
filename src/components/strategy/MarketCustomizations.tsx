
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Globe, Phone, DollarSign, Scale } from 'lucide-react';

interface MarketCustomizationsProps {
  settings: any;
  onSettingsChange: (settings: any) => void;
}

const MarketCustomizations: React.FC<MarketCustomizationsProps> = ({
  settings,
  onSettingsChange
}) => {
  const handleMarketChange = (market: string) => {
    onSettingsChange({
      ...settings,
      targetMarket: market,
      marketAdaptations: {
        ...settings.marketAdaptations,
        [market]: getDefaultMarketAdaptations(market)
      }
    });
  };

  const getDefaultMarketAdaptations = (market: string) => {
    const defaults = {
      israel: {
        whatsappCta: true,
        hebrewCultural: true,
        localHolidays: true,
        shekelCurrency: true,
        businessHours: 'sunday-thursday'
      },
      us: {
        scheduleCta: true,
        americanCultural: true,
        americanHolidays: true,
        dollarCurrency: true,
        businessHours: 'monday-friday'
      },
      uk: {
        scheduleCta: true,
        britishCultural: true,
        britishHolidays: true,
        poundCurrency: true,
        businessHours: 'monday-friday'
      }
    };

    return defaults[market as keyof typeof defaults] || {};
  };

  const handleAdaptationToggle = (adaptation: string, checked: boolean) => {
    onSettingsChange({
      ...settings,
      marketAdaptations: {
        ...settings.marketAdaptations,
        [settings.targetMarket]: {
          ...settings.marketAdaptations[settings.targetMarket],
          [adaptation]: checked
        }
      }
    });
  };

  const currentAdaptations = settings.marketAdaptations[settings.targetMarket] || {};

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Globe className="w-5 h-5 mr-2" />
            Target Market & Localization
          </CardTitle>
          <CardDescription className="text-gray-300">
            Configure market-specific adaptations and cultural context
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="primaryMarket" className="text-white">Primary Market</Label>
            <Select
              value={settings.targetMarket}
              onValueChange={handleMarketChange}
            >
              <SelectTrigger className="bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="israel">🇮🇱 Israel</SelectItem>
                <SelectItem value="us">🇺🇸 United States</SelectItem>
                <SelectItem value="uk">🇬🇧 United Kingdom</SelectItem>
                <SelectItem value="canada">🇨🇦 Canada</SelectItem>
                <SelectItem value="australia">🇦🇺 Australia</SelectItem>
                <SelectItem value="germany">🇩🇪 Germany</SelectItem>
                <SelectItem value="france">🇫🇷 France</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Market-Specific Adaptations */}
      {settings.targetMarket === 'israel' && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              🇮🇱 Israeli Market Customizations
            </CardTitle>
            <CardDescription className="text-gray-300">
              Hebrew cultural context and local business practices
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="text-white font-medium mb-3 flex items-center">
                <Phone className="w-4 h-4 mr-2" />
                Communication Preferences
              </h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="whatsappCta"
                    checked={currentAdaptations.whatsappCta || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('whatsappCta', checked as boolean)}
                  />
                  <Label htmlFor="whatsappCta" className="text-white">
                    WhatsApp CTAs ("שלחו וואטסאפ")
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="hebrewCultural"
                    checked={currentAdaptations.hebrewCultural || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('hebrewCultural', checked as boolean)}
                  />
                  <Label htmlFor="hebrewCultural" className="text-white">
                    Hebrew cultural references
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="localHolidays"
                    checked={currentAdaptations.localHolidays || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('localHolidays', checked as boolean)}
                  />
                  <Label htmlFor="localHolidays" className="text-white">
                    Jewish holiday awareness
                  </Label>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-white font-medium mb-3 flex items-center">
                <DollarSign className="w-4 h-4 mr-2" />
                Business Context
              </h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="shekelCurrency"
                    checked={currentAdaptations.shekelCurrency || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('shekelCurrency', checked as boolean)}
                  />
                  <Label htmlFor="shekelCurrency" className="text-white">
                    Shekel currency mentions (₪)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="startupNation"
                    checked={currentAdaptations.startupNation || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('startupNation', checked as boolean)}
                  />
                  <Label htmlFor="startupNation" className="text-white">
                    Startup Nation references for tech content
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="localTax"
                    checked={currentAdaptations.localTax || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('localTax', checked as boolean)}
                  />
                  <Label htmlFor="localTax" className="text-white">
                    Israeli tax implications when relevant
                  </Label>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-white font-medium mb-3 flex items-center">
                <Scale className="w-4 h-4 mr-2" />
                Compliance & Legal
              </h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="consumerProtection"
                    checked={currentAdaptations.consumerProtection || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('consumerProtection', checked as boolean)}
                  />
                  <Label htmlFor="consumerProtection" className="text-white">
                    Israeli consumer protection law mentions
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="privacyLaw"
                    checked={currentAdaptations.privacyLaw || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('privacyLaw', checked as boolean)}
                  />
                  <Label htmlFor="privacyLaw" className="text-white">
                    Privacy law compliance (not GDPR)
                  </Label>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {settings.targetMarket === 'us' && (
        <Card className="bg-white/5 backdrop-blur-md border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              🇺🇸 US Market Customizations
            </CardTitle>
            <CardDescription className="text-gray-300">
              American business culture and regulatory context
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="text-white font-medium mb-3 flex items-center">
                <Phone className="w-4 h-4 mr-2" />
                Communication Preferences
              </h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="scheduleCta"
                    checked={currentAdaptations.scheduleCta || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('scheduleCta', checked as boolean)}
                  />
                  <Label htmlFor="scheduleCta" className="text-white">
                    "Schedule a call" CTAs
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="americanCultural"
                    checked={currentAdaptations.americanCultural || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('americanCultural', checked as boolean)}
                  />
                  <Label htmlFor="americanCultural" className="text-white">
                    American cultural references
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="americanHolidays"
                    checked={currentAdaptations.americanHolidays || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('americanHolidays', checked as boolean)}
                  />
                  <Label htmlFor="americanHolidays" className="text-white">
                    American holiday awareness
                  </Label>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-white font-medium mb-3 flex items-center">
                <DollarSign className="w-4 h-4 mr-2" />
                Business Context
              </h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="dollarCurrency"
                    checked={currentAdaptations.dollarCurrency || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('dollarCurrency', checked as boolean)}
                  />
                  <Label htmlFor="dollarCurrency" className="text-white">
                    Dollar currency ($)
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="siliconValley"
                    checked={currentAdaptations.siliconValley || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('siliconValley', checked as boolean)}
                  />
                  <Label htmlFor="siliconValley" className="text-white">
                    Silicon Valley references for tech
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="usTax"
                    checked={currentAdaptations.usTax || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('usTax', checked as boolean)}
                  />
                  <Label htmlFor="usTax" className="text-white">
                    US tax implications
                  </Label>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-white font-medium mb-3 flex items-center">
                <Scale className="w-4 h-4 mr-2" />
                Compliance & Legal
              </h4>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="ccpaCompliance"
                    checked={currentAdaptations.ccpaCompliance || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('ccpaCompliance', checked as boolean)}
                  />
                  <Label htmlFor="ccpaCompliance" className="text-white">
                    CCPA compliance mentions
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="ftcGuidelines"
                    checked={currentAdaptations.ftcGuidelines || false}
                    onCheckedChange={(checked) => handleAdaptationToggle('ftcGuidelines', checked as boolean)}
                  />
                  <Label htmlFor="ftcGuidelines" className="text-white">
                    FTC guidelines awareness
                  </Label>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MarketCustomizations;
