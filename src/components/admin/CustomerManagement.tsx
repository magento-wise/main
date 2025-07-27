import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Search, 
  Filter, 
  MoreVertical,
  UserPlus,
  Mail,
  Phone,
  Calendar,
  CreditCard,
  Activity,
  Ban,
  CheckCircle
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  status: 'active' | 'inactive' | 'suspended';
  subscription: {
    plan: string;
    status: 'active' | 'cancelled' | 'expired';
    nextBilling: string;
    amount: number;
  };
  usage: {
    callsThisMonth: number;
    callsLimit: number;
    storageUsed: number;
    storageLimit: number;
  };
  createdAt: string;
  lastLogin: string;
}

const mockCustomers: Customer[] = [
  {
    id: '1',
    name: 'יוסי כהן',
    email: 'yossi@example.com',
    phone: '+972-50-123-4567',
    company: 'חברת ABC',
    status: 'active',
    subscription: {
      plan: 'Pro',
      status: 'active',
      nextBilling: '2024-02-15',
      amount: 299
    },
    usage: {
      callsThisMonth: 450,
      callsLimit: 1000,
      storageUsed: 2.5,
      storageLimit: 10
    },
    createdAt: '2024-01-01T00:00:00Z',
    lastLogin: '2024-01-15T10:30:00Z'
  },
  {
    id: '2',
    name: 'שרה לוי',
    email: 'sarah@company.co.il',
    phone: '+972-50-987-6543',
    company: 'טכנולוגיות XYZ',
    status: 'active',
    subscription: {
      plan: 'Enterprise',
      status: 'active',
      nextBilling: '2024-02-20',
      amount: 999
    },
    usage: {
      callsThisMonth: 1200,
      callsLimit: 5000,
      storageUsed: 8.2,
      storageLimit: 50
    },
    createdAt: '2023-12-15T00:00:00Z',
    lastLogin: '2024-01-15T09:15:00Z'
  },
  {
    id: '3',
    name: 'דוד רוזן',
    email: 'david@startup.com',
    phone: '+972-50-555-1234',
    company: 'סטארט-אפ חדש',
    status: 'suspended',
    subscription: {
      plan: 'Basic',
      status: 'cancelled',
      nextBilling: '2024-01-20',
      amount: 99
    },
    usage: {
      callsThisMonth: 50,
      callsLimit: 100,
      storageUsed: 0.8,
      storageLimit: 2
    },
    createdAt: '2024-01-10T00:00:00Z',
    lastLogin: '2024-01-12T14:20:00Z'
  }
];

export const CustomerManagement: React.FC = () => {
  const [customers, setCustomers] = useState<Customer[]>(mockCustomers);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<string>('all');

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customer.company.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || customer.status === statusFilter;
    const matchesPlan = planFilter === 'all' || customer.subscription.plan === planFilter;
    
    return matchesSearch && matchesStatus && matchesPlan;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'inactive':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
      case 'suspended':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getSubscriptionStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'cancelled':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300';
      case 'expired':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleCustomerAction = (customerId: string, action: string) => {
    // TODO: Implement customer actions
    console.log('Customer action:', customerId, action);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            ניהול לקוחות
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            נהל את כל הלקוחות, המנויים והשימוש שלהם
          </p>
        </div>
        
        <Button className="dark-glow">
          <UserPlus className="h-4 w-4 mr-2" />
          הוסף לקוח
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="חיפוש לקוחות..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-10"
              />
            </div>
            
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="סטטוס" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">כל הסטטוסים</SelectItem>
                <SelectItem value="active">פעיל</SelectItem>
                <SelectItem value="inactive">לא פעיל</SelectItem>
                <SelectItem value="suspended">מושעה</SelectItem>
              </SelectContent>
            </Select>
            
            <Select value={planFilter} onValueChange={setPlanFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="תוכנית" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">כל התוכניות</SelectItem>
                <SelectItem value="Basic">Basic</SelectItem>
                <SelectItem value="Pro">Pro</SelectItem>
                <SelectItem value="Enterprise">Enterprise</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Customers List */}
      <div className="grid gap-4">
        {filteredCustomers.map((customer) => (
          <Card key={customer.id} className="dark-glow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 rtl:space-x-reverse">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 dark:text-blue-400 font-semibold text-lg">
                      {customer.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <CardTitle className="text-lg">{customer.name}</CardTitle>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {customer.company}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Badge className={getStatusColor(customer.status)}>
                    {customer.status === 'active' ? 'פעיל' : 
                     customer.status === 'inactive' ? 'לא פעיל' : 'מושעה'}
                  </Badge>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleCustomerAction(customer.id, 'view')}>
                        צפה בפרטים
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleCustomerAction(customer.id, 'edit')}>
                        ערוך
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleCustomerAction(customer.id, 'suspend')}>
                        השעה
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleCustomerAction(customer.id, 'delete')}
                        className="text-red-600"
                      >
                        מחק
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardHeader>
            
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Contact Info */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-gray-900 dark:text-white">פרטי קשר</h4>
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse text-sm">
                      <Mail className="h-3 w-3 text-gray-400" />
                      <span className="text-gray-600 dark:text-gray-400">{customer.email}</span>
                    </div>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse text-sm">
                      <Phone className="h-3 w-3 text-gray-400" />
                      <span className="text-gray-600 dark:text-gray-400">{customer.phone}</span>
                    </div>
                  </div>
                </div>
                
                {/* Subscription */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-gray-900 dark:text-white">מנוי</h4>
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                      <Badge variant="outline">{customer.subscription.plan}</Badge>
                      <Badge className={getSubscriptionStatusColor(customer.subscription.status)}>
                        {customer.subscription.status === 'active' ? 'פעיל' : 
                         customer.subscription.status === 'cancelled' ? 'בוטל' : 'פג תוקף'}
                      </Badge>
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      ₪{customer.subscription.amount}/חודש
                    </div>
                    <div className="text-xs text-gray-500">
                      חיוב הבא: {new Date(customer.subscription.nextBilling).toLocaleDateString('he-IL')}
                    </div>
                  </div>
                </div>
                
                {/* Usage */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-gray-900 dark:text-white">שימוש החודש</h4>
                  <div className="space-y-1">
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">שיחות: </span>
                      <span className="font-medium">
                        {customer.usage.callsThisMonth}/{customer.usage.callsLimit}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-1">
                      <div 
                        className="bg-blue-600 h-1 rounded-full" 
                        style={{ width: `${(customer.usage.callsThisMonth / customer.usage.callsLimit) * 100}%` }}
                      />
                    </div>
                    <div className="text-sm">
                      <span className="text-gray-600 dark:text-gray-400">אחסון: </span>
                      <span className="font-medium">
                        {customer.usage.storageUsed}GB/{customer.usage.storageLimit}GB
                      </span>
                    </div>
                  </div>
                </div>
                
                {/* Activity */}
                <div className="space-y-2">
                  <h4 className="font-medium text-sm text-gray-900 dark:text-white">פעילות</h4>
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse text-sm">
                      <Activity className="h-3 w-3 text-gray-400" />
                      <span className="text-gray-600 dark:text-gray-400">
                        כניסה אחרונה: {new Date(customer.lastLogin).toLocaleDateString('he-IL')}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse text-sm">
                      <Calendar className="h-3 w-3 text-gray-400" />
                      <span className="text-gray-600 dark:text-gray-400">
                        הצטרף: {new Date(customer.createdAt).toLocaleDateString('he-IL')}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      {filteredCustomers.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              לא נמצאו לקוחות
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              נסה לשנות את קריטריוני החיפוש או הסינון
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};