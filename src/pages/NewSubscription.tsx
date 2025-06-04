
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Header } from '@/components/subscription/Header';
import { Sidebar } from '@/components/subscription/Sidebar';
import { SubscriptionContent } from '@/components/subscription/SubscriptionContent';
import { NewSubscriptionModal } from '@/components/subscription/NewSubscriptionModal';

const NewSubscription = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('subscriptions');

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600 text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    navigate('/auth');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <Sidebar onNewSubscription={() => setIsModalOpen(true)} />
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <Header />
        
        {/* Content Area */}
        <main className="flex-1 p-6">
          <SubscriptionContent 
            activeTab={activeTab} 
            onTabChange={setActiveTab}
          />
        </main>
      </div>

      {/* Modal */}
      <NewSubscriptionModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </div>
  );
};

export default NewSubscription;
