
import { useState } from 'react';
import { X, List, DollarSign, User, HelpCircle, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SupportModal } from '@/components/support/SupportModal';

interface SidebarProps {
  onNewSubscription: () => void;
}

export const Sidebar = ({ onNewSubscription }: SidebarProps) => {
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: X, isActive: false, onClick: () => {} },
    { id: 'tasks', label: 'Task Manager', icon: List, isActive: false, onClick: () => {} },
    { id: 'billing', label: 'Billing', icon: DollarSign, isActive: true, onClick: () => {} },
    { id: 'profile', label: 'My Profile', icon: User, isActive: false, onClick: () => {} },
    { id: 'help', label: 'Need Help?', icon: HelpCircle, isActive: false, onClick: () => setIsSupportModalOpen(true) },
  ];

  return (
    <>
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
        {/* Navigation Menu */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              return (
                <li key={item.id}>
                  <button
                    onClick={item.onClick}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors",
                      item.isActive
                        ? "bg-purple-100 text-purple-700 font-medium"
                        : "text-gray-600 hover:bg-gray-100"
                    )}
                  >
                    <IconComponent className="h-5 w-5" />
                    {item.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Illustrated Box */}
        <div className="p-4 mx-4 mb-4 bg-gradient-to-br from-purple-50 to-blue-50 rounded-lg">
          <div className="text-center mb-4">
            {/* Simple illustration placeholder */}
            <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-purple-400 to-blue-500 rounded-full flex items-center justify-center">
              <Star className="h-12 w-12 text-white" />
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Upgrade your plan to unlock premium features
            </p>
          </div>
          
          <Button 
            onClick={onNewSubscription}
            className="w-full bg-purple-600 hover:bg-purple-700"
          >
            New Subscription
          </Button>
        </div>
      </aside>

      <SupportModal 
        isOpen={isSupportModalOpen}
        onClose={() => setIsSupportModalOpen(false)}
      />
    </>
  );
};
