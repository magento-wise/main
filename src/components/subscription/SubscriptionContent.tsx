
import { Star, Camera } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface SubscriptionContentProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const SubscriptionContent = ({ activeTab, onTabChange }: SubscriptionContentProps) => {
  return (
    <div className="max-w-4xl mx-auto">
      <Tabs value={activeTab} onValueChange={onTabChange} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="subscriptions" className="flex items-center gap-2">
            <Star className="h-4 w-4" />
            Subscriptions
          </TabsTrigger>
          <TabsTrigger value="partners" className="flex items-center gap-2">
            <Camera className="h-4 w-4" />
            For Partners
          </TabsTrigger>
        </TabsList>

        <TabsContent value="subscriptions" className="mt-6">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Subscription Plans</h2>
              <p className="text-gray-600">Choose the perfect plan for your social media needs</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Plan</CardTitle>
                  <CardDescription>Perfect for getting started</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-4">$9.99<span className="text-sm font-normal text-gray-500">/month</span></div>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• 5 Social accounts</li>
                    <li>• Basic analytics</li>
                    <li>• Email support</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="border-purple-200 bg-purple-50">
                <CardHeader>
                  <CardTitle className="text-purple-700">Premium Plan</CardTitle>
                  <CardDescription>Most popular choice</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-4 text-purple-700">$19.99<span className="text-sm font-normal text-gray-500">/month</span></div>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• 15 Social accounts</li>
                    <li>• Advanced analytics</li>
                    <li>• Priority support</li>
                    <li>• Content scheduling</li>
                  </ul>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Enterprise</CardTitle>
                  <CardDescription>For large teams</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold mb-4">$49.99<span className="text-sm font-normal text-gray-500">/month</span></div>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• Unlimited accounts</li>
                    <li>• Custom analytics</li>
                    <li>• Dedicated support</li>
                    <li>• White-label options</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="partners" className="mt-6">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Partner Benefits</h2>
              <p className="text-gray-600">Tools & benefits for Social-Ninja resellers</p>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Partner Program</CardTitle>
                <CardDescription>Join our reseller network and earn commissions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-semibold mb-2">Benefits</h4>
                      <ul className="space-y-1 text-sm text-gray-600">
                        <li>• Up to 30% commission</li>
                        <li>• Dedicated partner portal</li>
                        <li>• Marketing materials</li>
                        <li>• Priority support</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold mb-2">Requirements</h4>
                      <ul className="space-y-1 text-sm text-gray-600">
                        <li>• Existing customer base</li>
                        <li>• Minimum sales volume</li>
                        <li>• Marketing commitment</li>
                        <li>• Technical expertise</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
