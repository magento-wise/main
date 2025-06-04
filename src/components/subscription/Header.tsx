
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export const Header = () => {
  const navigate = useNavigate();

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
      {/* Left: Logo */}
      <div className="flex items-center">
        <h1 className="text-2xl font-bold text-purple-600">Social-Ninja</h1>
      </div>

      {/* Center: Breadcrumb */}
      <nav className="hidden md:flex items-center text-sm text-gray-600">
        <span>Dashboard</span>
        <span className="mx-2">/</span>
        <span>Billing</span>
        <span className="mx-2">/</span>
        <span className="text-gray-900 font-medium">New Subscription</span>
      </nav>

      {/* Right: Back Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={() => navigate('/dashboard')}
        className="flex items-center gap-2"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Button>
    </header>
  );
};
