
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UserPlus } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface AddDeveloperFormProps {
  onAddDeveloper: (email: string) => void;
  isLoading: boolean;
}

const AddDeveloperForm: React.FC<AddDeveloperFormProps> = ({ onAddDeveloper, isLoading }) => {
  const [newDeveloperEmail, setNewDeveloperEmail] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newDeveloperEmail) {
      toast({
        title: "Validation Error",
        description: "Please provide an email address.",
        variant: "destructive"
      });
      return;
    }
    
    onAddDeveloper(newDeveloperEmail);
    setNewDeveloperEmail('');
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <UserPlus className="w-5 h-5 mr-2" />
          Grant Developer Access
        </CardTitle>
        <CardDescription className="text-gray-300">
          Add an existing customer to the developers list. The user must be registered as a customer in the system.
        </CardDescription>
      </CardHeader>
      
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="developerEmail" className="text-white">Customer Email Address</Label>
            <Input
              id="developerEmail"
              type="email"
              placeholder="Enter email of existing customer"
              value={newDeveloperEmail}
              onChange={(e) => setNewDeveloperEmail(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-gray-400"
              required
            />
          </div>
          
          <Button
            type="submit"
            disabled={isLoading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isLoading ? 'Adding...' : 'Grant Developer Access'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default AddDeveloperForm;
