
import { useState } from 'react';
import { X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { timeZones } from '@/data/timeZones';

interface NewSubscriptionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewSubscriptionModal = ({ isOpen, onClose }: NewSubscriptionModalProps) => {
  const [formData, setFormData] = useState({
    subscriptionName: '',
    plan: 'premium',
    timeZone: 'Asia/Hebron',
    billingCycle: 'monthly',
    discountCode: '',
    showDiscountField: false
  });

  const [isLoading, setIsLoading] = useState(false);

  const plans = [
    { value: 'basic', label: 'Basic (US$9.99/month)', price: 9.99 },
    { value: 'premium', label: 'Premium (US$19.99/month)', price: 19.99 },
    { value: 'enterprise', label: 'Enterprise (US$49.99/month)', price: 49.99 }
  ];

  const selectedPlan = plans.find(p => p.value === formData.plan);
  const isAnnual = formData.billingCycle === 'annual';
  const annualDiscount = 0.2; // 20% discount
  const finalPrice = selectedPlan ? (isAnnual ? selectedPlan.price * 12 * (1 - annualDiscount) : selectedPlan.price) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setIsLoading(false);
    onClose();
    
    // Show success message or redirect
    alert('Subscription created successfully!');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
            New Subscription
          </DialogTitle>
          <DialogDescription>
            Create a new subscription plan for your content automation needs. Choose your plan and billing preferences.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-6">
          {/* Main Form */}
          <form onSubmit={handleSubmit} className="flex-1 space-y-6">
            {/* Subscription Name */}
            <div className="space-y-2">
              <Label htmlFor="subscriptionName">Subscription Name (Optional)</Label>
              <Input
                id="subscriptionName"
                placeholder="My Awesome Plan"
                value={formData.subscriptionName}
                onChange={(e) => setFormData(prev => ({ ...prev, subscriptionName: e.target.value }))}
              />
              <p className="text-xs text-gray-500">For your internal use only (optional)</p>
            </div>

            {/* Subscription Plan */}
            <div className="space-y-2">
              <Label htmlFor="plan">Subscription Plan *</Label>
              <Select value={formData.plan} onValueChange={(value) => setFormData(prev => ({ ...prev, plan: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plans.map(plan => (
                    <SelectItem key={plan.value} value={plan.value}>
                      {plan.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Time Zone */}
            <div className="space-y-2">
              <Label htmlFor="timeZone">Time Zone *</Label>
              <Select value={formData.timeZone} onValueChange={(value) => setFormData(prev => ({ ...prev, timeZone: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="max-h-[200px] overflow-y-auto">
                  {timeZones.map(tz => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Billing Cycle */}
            <div className="space-y-3">
              <Label>Billing Cycle</Label>
              <div className="flex items-center gap-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="billing-cycle"
                    checked={isAnnual}
                    onCheckedChange={(checked) => 
                      setFormData(prev => ({ ...prev, billingCycle: checked ? 'annual' : 'monthly' }))
                    }
                  />
                  <Label htmlFor="billing-cycle" className="flex items-center gap-2">
                    {isAnnual ? 'Annual' : 'Monthly'}
                    {isAnnual && <span className="text-green-600 text-sm font-medium">Save 20% annually</span>}
                  </Label>
                </div>
              </div>
            </div>

            {/* Discount Code */}
            <div className="space-y-2">
              {!formData.showDiscountField ? (
                <button
                  type="button"
                  className="text-purple-600 hover:text-purple-700 text-sm font-medium"
                  onClick={() => setFormData(prev => ({ ...prev, showDiscountField: true }))}
                >
                  Do you have a discount code?
                </button>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="discountCode">Discount Code</Label>
                  <Input
                    id="discountCode"
                    placeholder="Enter code"
                    value={formData.discountCode}
                    onChange={(e) => setFormData(prev => ({ ...prev, discountCode: e.target.value }))}
                  />
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Processing...
                  </div>
                ) : (
                  'Start My Subscription'
                )}
              </Button>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </form>

          {/* Summary Sidebar */}
          <div className="w-64 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg p-4 space-y-4 border border-purple-200">
            <h3 className="font-semibold text-purple-900">Order Summary</h3>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-purple-600">Plan:</span>
                <span className="font-medium text-purple-900">{selectedPlan?.label.split(' (')[0]}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-purple-600">Billing:</span>
                <span className="font-medium text-purple-900 capitalize">{formData.billingCycle}</span>
              </div>
              
              {isAnnual && (
                <div className="flex justify-between text-green-600">
                  <span>Annual Discount:</span>
                  <span>-20%</span>
                </div>
              )}
              
              <hr className="border-purple-200" />
              
              <div className="flex justify-between font-semibold">
                <span className="text-purple-600">Total:</span>
                <span className="text-purple-900">US${finalPrice.toFixed(2)}{isAnnual ? '/year' : '/month'}</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
