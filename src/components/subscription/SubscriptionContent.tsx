
import { Star } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const SubscriptionContent = () => {
  return (
    <div className="max-w-4xl mx-auto">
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
    </div>
  );
};
