
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, Trash2 } from 'lucide-react';
import { DeveloperAccount } from '../hooks/useDeveloperData';
import CustomAlert from '@/components/ui/custom-alert';

interface DevelopersListProps {
  developers: DeveloperAccount[];
  onRemoveDeveloper: (developerId: string) => void;
  isRemoving: boolean;
}

const DevelopersList: React.FC<DevelopersListProps> = ({ 
  developers, 
  onRemoveDeveloper, 
  isRemoving 
}) => {
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    title: '',
    message: '',
    type: 'info' as const,
    developerId: ''
  });

  const showAlert = (title: string, message: string, type: 'info' | 'warning' | 'error' | 'success' = 'info', developerId?: string) => {
    setAlertConfig({ title, message, type, developerId: developerId || '' });
    setAlertOpen(true);
  };

  const handleRemoveDeveloper = (developerId: string) => {
    showAlert('Remove Developer', 'Are you sure you want to remove this developer? This action cannot be undone.', 'warning', developerId);
  };

  const confirmRemoveDeveloper = () => {
    if (alertConfig.developerId) {
      onRemoveDeveloper(alertConfig.developerId);
    }
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Shield className="w-5 h-5 mr-2" />
          Current Developers ({developers?.length || 0})
        </CardTitle>
        <CardDescription className="text-gray-300">
          Users with developer access to the system
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        {developers && developers.length > 0 ? (
          <div className="space-y-3">
            {developers.map((developer) => (
              <div
                key={developer.id}
                className="flex items-center justify-between p-4 bg-white/5 rounded-lg border border-white/10"
              >
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                    <Shield className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{developer.email}</p>
                    <p className="text-gray-400 text-sm">
                      Added on {new Date(developer.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                    Developer
                  </Badge>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleRemoveDeveloper(developer.id)}
                    disabled={isRemoving}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-400">No additional developers have been added yet.</p>
          </div>
        )}
      </CardContent>
    </Card>

    {/* Custom Alert */}
    <CustomAlert
      open={alertOpen}
      onOpenChange={setAlertOpen}
      title={alertConfig.title}
      message={alertConfig.message}
      type={alertConfig.type}
      confirmText="Remove"
      cancelText="Cancel"
      onConfirm={confirmRemoveDeveloper}
    />
  );
};

export default DevelopersList;
