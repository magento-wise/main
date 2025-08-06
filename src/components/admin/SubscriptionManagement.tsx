import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  CreditCard, 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  Users,
  Calendar,
  BarChart3,
  Plus,
  Edit,
  Trash2
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: 'monthly' | 'yearly';
  features: string[];
  limits: {
    calls: number;
    storage: number;
    users: number;
    scanFrequency: string;
  };
  isActive: boolean;
  subscribersCount: number;
  revenue: number;
}

interface SubscriptionStats {
  totalRevenue: number;
  monthlyRevenue: number;
  totalSubscribers: number;
  activeSubscribers: number;
  churnRate: number;
  averageRevenuePerUser: number;
}

const mockPlans: SubscriptionPlan[] = [
  {
    id: '1',
    name: 'Basic',
    price: 99,
    currency: 'ILS',
    interval: 'monthly',
    features: ['100 שיחות/חודש', '2GB אחסון', 'ניתוח בסיסי', 'תמיכה במייל'],
    limits: {
      calls: 100,
      storage: 2,
      users: 1,
      scanFrequency: 'Daily'
    },
    isActive: true,
    subscribersCount: 45,
    revenue: 4455
  },
  {
    id: '2',
    name: 'Pro',
    price: 299,
    currency: 'ILS',
    interval: 'monthly',
    features: ['1,000 שיחות/חודש', '10GB אחסון', 'ניתוח מתקדם', 'תמיכה בטלפון', 'דוחות מותאמים'],
    limits: {
      calls: 1000,
      storage: 10,
      users: 5,
      scanFrequency: 'Every 6 hours'
    },
    isActive: true,
    subscribersCount: 128,
    revenue: 38272
  },
  {
    id: '3',
    name: 'Enterprise',
    price: 999,
    currency: 'ILS',
    interval: 'monthly',
    features: ['5,000 שיחות/חודש', '50GB אחסון', 'ניתוח מלא', 'תמיכה 24/7', 'API מלא', 'אינטגרציות מותאמות'],
    limits: {
      calls: 5000,
      storage: 50,
      users: 25,
      scanFrequency: 'Real-time'
    },
    isActive: true,
    subscribersCount: 23,
    revenue: 22977
  }
];

const mockStats: SubscriptionStats = {
  totalRevenue: 65704,
  monthlyRevenue: 65704,
  totalSubscribers: 196,
  activeSubscribers: 189,
  churnRate: 3.6,
  averageRevenuePerUser: 335
};

export const SubscriptionManagement: React.FC = () => {
  const [plans, setPlans] = useState<SubscriptionPlan[]>(mockPlans);
  const [stats] = useState<SubscriptionStats>(mockStats);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newPlan, setNewPlan] = useState({
    name: '',
    price: 0,
    interval: 'monthly' as 'monthly' | 'yearly',
    features: [] as string[],
    limits: {
      calls: 0,
      storage: 0,
      users: 0,
      scanFrequency: 'Daily'
    }
  });

  const handleAddPlan = () => {
    const plan: SubscriptionPlan = {
      id: Date.now().toString(),
      name: newPlan.name,
      price: newPlan.price,
      currency: 'ILS',
      interval: newPlan.interval,
      features: newPlan.features,
      limits: newPlan.limits,
      isActive: true,
      subscribersCount: 0,
      revenue: 0
    };
    
    setPlans(prev => [...prev, plan]);
    setNewPlan({
      name: '',
      price: 0,
      interval: 'monthly',
      features: [],
      limits: { calls: 0, storage: 0, users: 0, scanFrequency: 'Daily' }
    });
    setIsAddDialogOpen(false);
  };

  const handleDeletePlan = (planId: string) => {
    setPlans(prev => prev.filter(plan => plan.id !== planId));
  };

  const togglePlanStatus = (planId: string) => {
    setPlans(prev => prev.map(plan => 
      plan.id === planId ? { ...plan, isActive: !plan.isActive } : plan
    ));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            ניהול מנויים ותוכניות
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            נהל תוכניות מנוי, מחירים וסטטיסטיקות הכנסות
          </p>
        </div>
        
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="dark-glow">
              <Plus className="h-4 w-4 mr-2" />
              הוסף תוכנית
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>הוסף תוכנית מנוי חדשה</DialogTitle>
              <DialogDescription>
                צור תוכנית מנוי חדשה עם מחיר ותכונות
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">שם התוכנית</label>
                  <Input
                    placeholder="Basic, Pro, Enterprise..."
                    value={newPlan.name}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">מחיר (₪)</label>
                  <Input
                    type="number"
                    placeholder="99"
                    value={newPlan.price || ''}
                    onChange={(e) => setNewPlan(prev => ({ ...prev, price: parseInt(e.target.value) || 0 }))}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">מגבלות</label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="שיחות"
                    value={newPlan.limits.calls || ''}
                    onChange={(e) => setNewPlan(prev => ({ 
                      ...prev, 
                      limits: { ...prev.limits, calls: parseInt(e.target.value) || 0 }
                    }))}
                  />
                  <Input
                    type="number"
                    placeholder="אחסון (GB)"
                    value={newPlan.limits.storage || ''}
                    onChange={(e) => setNewPlan(prev => ({ 
                      ...prev, 
                      limits: { ...prev.limits, storage: parseInt(e.target.value) || 0 }
                    }))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder="משתמשים"
                    value={newPlan.limits.users || ''}
                    onChange={(e) => setNewPlan(prev => ({ 
                      ...prev, 
                      limits: { ...prev.limits, users: parseInt(e.target.value) || 0 }
                    }))}
                  />
                  <Input
                    placeholder="תדירות סריקה"
                    value={newPlan.limits.scanFrequency || ''}
                    onChange={(e) => setNewPlan(prev => ({ 
                      ...prev, 
                      limits: { ...prev.limits, scanFrequency: e.target.value }
                    }))}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                ביטול
              </Button>
              <Button onClick={handleAddPlan} disabled={!newPlan.name || !newPlan.price}>
                הוסף תוכנית
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="dark-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  הכנסות חודשיות
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  ₪{stats.monthlyRevenue.toLocaleString()}
                </p>
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/30 rounded-full">
                <DollarSign className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-green-600">+12.5%</span>
              <span className="text-gray-600 dark:text-gray-400 mr-1">מהחודש הקודם</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dark-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  מנויים פעילים
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.activeSubscribers}
                </p>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                <Users className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-green-600">+8.2%</span>
              <span className="text-gray-600 dark:text-gray-400 mr-1">מהחודש הקודם</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dark-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  ARPU ממוצע
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  ₪{stats.averageRevenuePerUser}
                </p>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-full">
                <BarChart3 className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm">
              <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
              <span className="text-green-600">+5.1%</span>
              <span className="text-gray-600 dark:text-gray-400 mr-1">מהחודש הקודם</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dark-glow">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  שיעור עזיבה
                </p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {stats.churnRate}%
                </p>
              </div>
              <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full">
                <TrendingDown className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
            <div className="flex items-center mt-2 text-sm">
              <TrendingDown className="h-4 w-4 text-red-600 mr-1" />
              <span className="text-red-600">+0.8%</span>
              <span className="text-gray-600 dark:text-gray-400 mr-1">מהחודש הקודם</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subscription Plans */}
      <div className="grid gap-4">
        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
          תוכניות מנוי
        </h3>
        
        {plans.map((plan) => (
          <Card key={plan.id} className="dark-glow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 rtl:space-x-reverse">
                  <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <CreditCard className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">{plan.name}</CardTitle>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      ₪{plan.price}
                      <span className="text-sm font-normal text-gray-600 dark:text-gray-400">
                        /{plan.interval === 'monthly' ? 'חודש' : 'שנה'}
                      </span>
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Badge className={plan.isActive ? 
                    'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' : 
                    'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                  }>
                    {plan.isActive ? 'פעיל' : 'לא פעיל'}
                  </Badge>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => togglePlanStatus(plan.id)}
                  >
                    {plan.isActive ? 'השבת' : 'הפעל'}
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditingPlan(plan)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeletePlan(plan.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Features */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-2">תכונות</h4>
                  <ul className="space-y-1">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
                        <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mr-2"></div>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
                
                {/* Limits */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-2">מגבלות</h4>
                  <div className="space-y-2">
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">שיחות: </span>
                      <span className="font-medium">{plan.limits.calls.toLocaleString()}/חודש</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">אחסון: </span>
                      <span className="font-medium">{plan.limits.storage}GB</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">משתמשים: </span>
                      <span className="font-medium">{plan.limits.users}</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">תדירות סריקה: </span>
                      <span className="font-medium">{plan.limits.scanFrequency}</span>
                    </div>
                  </div>
                </div>
                
                {/* Stats */}
                <div>
                  <h4 className="font-medium text-gray-900 dark:text-white mb-2">סטטיסטיקות</h4>
                  <div className="space-y-2">
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">מנויים: </span>
                      <span className="font-medium">{plan.subscribersCount}</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">הכנסות: </span>
                      <span className="font-medium text-green-600">₪{plan.revenue.toLocaleString()}</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">חלק מההכנסות: </span>
                      <span className="font-medium">
                        {((plan.revenue / stats.totalRevenue) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};