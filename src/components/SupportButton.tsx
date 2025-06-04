
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { SupportModal } from '@/components/support/SupportModal';
import { MessageCircle } from 'lucide-react';

const SupportButton = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <Button
        onClick={() => setIsModalOpen(true)}
        variant="outline"
        className="bg-white/10 border-white/20 text-white hover:bg-white/20"
      >
        <MessageCircle className="h-4 w-4 mr-2" />
        Open Support Ticket
      </Button>
      
      <SupportModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />
    </>
  );
};

export default SupportButton;
