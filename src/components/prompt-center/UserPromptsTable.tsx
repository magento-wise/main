import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Eye,
  Edit,
  RotateCcw,
  FileText
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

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

interface UserPromptsTableProps {
  users: UserPromptData[];
  selectedUsers: string[];
  onSelect: (userId: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onViewPrompt: (user: UserPromptData) => void;
  onEditPrompt: (user: UserPromptData) => void;
  onResetPrompt: (user: UserPromptData) => void;
  isLoading?: boolean;
}

const UserPromptsTable: React.FC<UserPromptsTableProps> = ({
  users,
  selectedUsers,
  onSelect,
  onSelectAll,
  onViewPrompt,
  onEditPrompt,
  onResetPrompt,
  isLoading = false
}) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredUsers = users.filter(user => {
    const matchesSearch =
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.company && user.company.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.custom_prompt && user.custom_prompt.toLowerCase().includes(searchTerm.toLowerCase()));
    return matchesSearch;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Input
          type="text"
          placeholder="Search by name, email, or company..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-96"
        />
        <div>
          <Checkbox
            checked={selectedUsers.length === users.length}
            onCheckedChange={(checked) => onSelectAll(Boolean(checked))}
          />
          <span className="ml-2 text-sm text-muted-foreground">Select All</span>
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead></TableHead>
            <TableHead>User</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Company</TableHead>
            <TableHead>Prompt Length</TableHead>
            <TableHead>Last Updated</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredUsers.map((user) => (
            <TableRow key={user.user_id}>
              <TableCell>
                <Checkbox
                  checked={selectedUsers.includes(user.user_id)}
                  onCheckedChange={(checked) => onSelect(user.user_id, Boolean(checked))}
                />
              </TableCell>
              <TableCell>{user.full_name}</TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>{user.company}</TableCell>
              <TableCell>
                <Badge variant="outline">
                  {user.prompt_length || 0} chars
                </Badge>
              </TableCell>
              <TableCell>
                {new Date(user.updated_at).toLocaleString()}
              </TableCell>
              <TableCell className="space-x-1">
                <Button size="sm" variant="ghost" onClick={() => onViewPrompt(user)}>
                  <Eye className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onEditPrompt(user)}>
                  <Edit className="w-4 h-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onResetPrompt(user)}>
                  <RotateCcw className="w-4 h-4" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default UserPromptsTable;