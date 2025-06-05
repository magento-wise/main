
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export const Header = () => {
  const navigate = useNavigate();

  return (
    <header className="bg-gradient-to-r from-purple-600 to-blue-600 border-b border-purple-500/20 px-6 py-4 flex items-center justify-between">
      {/* Left: Logo */}
      <div className="flex items-center">
        <img 
          src="/lovable-uploads/df43c877-3532-4e1b-81f9-2eebc5c02847.png" 
          alt="AuthorityRank" 
          className="h-8 w-auto mr-3"
        />
        <h1 className="text-2xl font-bold text-white">AuthorityRank</h1>
      </div>

      {/* Center: Breadcrumb */}
      <nav className="hidden md:flex items-center text-sm text-purple-100">
        <span>Dashboard</span>
        <span className="mx-2">/</span>
        <span>Billing</span>
        <span className="mx-2">/</span>
        <span className="text-white font-medium">New Subscription</span>
      </nav>

      {/* Right: Back Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2 border-white/20 text-white hover:bg-white/10"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Button>
    </header>
  );
};
