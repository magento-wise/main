import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, AlertTriangle, Home } from 'lucide-react';

interface MissingPageProps {
  title?: string;
  description?: string;
  showBackButton?: boolean;
}

const MissingPage: React.FC<MissingPageProps> = ({ 
  title = "Page Under Development", 
  description = "This page is currently being developed and will be available soon.",
  showBackButton = true 
}) => {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-6">
      <Card className="w-full max-w-md bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-8 h-8 text-yellow-400" />
          </div>
          <CardTitle className="text-white text-xl">{title}</CardTitle>
          <CardDescription className="text-gray-300">
            {description}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <div className="text-sm text-gray-400">
            <p>Path: <code className="bg-gray-800 px-2 py-1 rounded text-yellow-300">{location.pathname}</code></p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            {showBackButton && (
              <Button
                variant="outline"
                onClick={() => window.history.back()}
                className="border-white/20 text-white hover:bg-white/10"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Go Back
              </Button>
            )}
            <Button asChild>
              <Link to="/dashboard">
                <Home className="w-4 h-4 mr-2" />
                Go to Dashboard
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MissingPage; 