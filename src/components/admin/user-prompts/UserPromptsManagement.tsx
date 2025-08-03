import React, { useState } from 'react';
import { useUserPrompts } from './hooks/useUserPrompts';
import UserPromptsOverview from './UserPromptsOverview';
import UserPromptsTable from './UserPromptsTable';
import PromptEditorModal from './PromptEditorModal';
import BulkActionsToolbar from './BulkActionsToolbar';
import { Card, CardContent } from '@/components/ui/card';

interface UserPromptData {
  user_id: string;
  email: string;
  full_name: string;
  company: string | null;
  custom_prompt: string | null;
  updated_at: string;
  strategy_settings: any;
  prompt_length: number;
}

const UserPromptsManagement = () => {
  const { users, stats, isLoading, updatePrompt, resetPrompt, bulkReset } = useUserPrompts();
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [modalUser, setModalUser] = useState<UserPromptData | null>(null);
  const [modalMode, setModalMode] = useState<'view' | 'edit'>('view');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleUserSelect = (userId: string, selected: boolean) => {
    setSelectedUsers(prev => 
      selected 
        ? [...prev, userId]
        : prev.filter(id => id !== userId)
    );
  };

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedUsers(users.map(u => u.user_id));
    } else {
      setSelectedUsers([]);
    }
  };

  const handleViewPrompt = (user: UserPromptData) => {
    setModalUser(user);
    setModalMode('view');
    setIsModalOpen(true);
  };

  const handleEditPrompt = (user: UserPromptData) => {
    setModalUser(user);
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleResetPrompt = async (user: UserPromptData) => {
    await resetPrompt(user.user_id);
  };

  const handleBulkReset = async () => {
    await bulkReset(selectedUsers);
    setSelectedUsers([]);
  };

  const handleBulkExport = async () => {
    const selectedUserData = users.filter(u => selectedUsers.includes(u.user_id));
    const exportData = selectedUserData.map(u => ({
      email: u.email,
      full_name: u.full_name,
      company: u.company,
      custom_prompt: u.custom_prompt
    }));
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user-prompts-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleBulkImport = async (file: File) => {
    // Implementation for bulk import would go here
    console.log('Bulk import not implemented yet:', file.name);
  };

  if (isLoading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-white">Loading user prompts...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <UserPromptsOverview stats={stats} />
      
      <BulkActionsToolbar
        selectedUsers={selectedUsers}
        totalUsers={users.length}
        onBulkReset={handleBulkReset}
        onBulkExport={handleBulkExport}
        onBulkImport={handleBulkImport}
        onClearSelection={() => setSelectedUsers([])}
      />

      <UserPromptsTable
        users={users}
        selectedUsers={selectedUsers}
        onUserSelect={handleUserSelect}
        onSelectAll={handleSelectAll}
        onViewPrompt={handleViewPrompt}
        onEditPrompt={handleEditPrompt}
        onResetPrompt={handleResetPrompt}
        isLoading={isLoading}
      />

      <PromptEditorModal
        user={modalUser}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setModalUser(null);
        }}
        onSave={async (userId: string, prompt: string) => {
          await updatePrompt({ userId, prompt });
        }}
        onReset={async (userId: string) => {
          await resetPrompt(userId);
        }}
        mode={modalMode}
      />
    </div>
  );
};

export default UserPromptsManagement;