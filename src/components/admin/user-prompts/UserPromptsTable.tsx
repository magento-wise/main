import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  Search, 
  Eye, 
  Edit, 
  RotateCcw, 
  Filter,
  Calendar,
  Building,
  User,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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
  onUserSelect: (userId: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onViewPrompt: (user: UserPromptData) => void;
  onEditPrompt: (user: UserPromptData) => void;
  onResetPrompt: (user: UserPromptData) => void;
  isLoading?: boolean;
}

const UserPromptsTable: React.FC<UserPromptsTableProps> = ({
  users,
  selectedUsers,
  onUserSelect,
  onSelectAll,
  onViewPrompt,
  onEditPrompt,
  onResetPrompt,
  isLoading = false
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBy, setFilterBy] = useState('all');
  const [sortBy, setSortBy] = useState('updated_at');

  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.company && user.company.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.custom_prompt && user.custom_prompt.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesFilter = 
      filterBy === 'all' ||
      (filterBy === 'custom' && user.custom_prompt) ||
      (filterBy === 'default' && !user.custom_prompt);

    return matchesSearch && matchesFilter;
  });

  const sortedUsers = filteredUsers.sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.full_name.localeCompare(b.full_name);
      case 'email':
        return a.email.localeCompare(b.email);
      case 'company':
        return (a.company || '').localeCompare(b.company || '');
      case 'updated_at':
      default:
        return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    }
  });

  const allFilteredSelected = filteredUsers.length > 0 && 
    filteredUsers.every(user => selectedUsers.includes(user.user_id));

  const handleSelectAll = () => {
    onSelectAll(!allFilteredSelected);
  };

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-white">User Prompts Management</CardTitle>
          <Badge variant="outline" className="text-blue-400 border-blue-400/50">
            {filteredUsers.length} users
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters and Search */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search users, emails, companies, or prompt content..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-gray-400"
            />
          </div>
          
          <Select value={filterBy} onValueChange={setFilterBy}>
            <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-gray-900 border-white/20">
              <SelectItem value="all">All Users</SelectItem>
              <SelectItem value="custom">Custom Prompts Only</SelectItem>
              <SelectItem value="default">Default Prompts Only</SelectItem>
            </SelectContent>
          </Select>

          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-48 bg-white/10 border-white/20 text-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-gray-900 border-white/20">
              <SelectItem value="updated_at">Last Modified</SelectItem>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="email">Email</SelectItem>
              <SelectItem value="company">Company</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="rounded-md border border-white/10 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-white/10">
                <TableHead className="w-12">
                  <Checkbox
                    checked={allFilteredSelected}
                    onCheckedChange={handleSelectAll}
                    className="border-white/20"
                  />
                </TableHead>
                <TableHead className="text-gray-300">User Info</TableHead>
                <TableHead className="text-gray-300">Company</TableHead>
                <TableHead className="text-gray-300">Prompt Status</TableHead>
                <TableHead className="text-gray-300">Last Modified</TableHead>
                <TableHead className="text-gray-300">Length</TableHead>
                <TableHead className="text-gray-300 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-400">
                    Loading users...
                  </TableCell>
                </TableRow>
              ) : sortedUsers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-gray-400">
                    No users found matching your criteria
                  </TableCell>
                </TableRow>
              ) : (
                sortedUsers.map((user) => (
                  <TableRow key={user.user_id} className="border-white/10">
                    <TableCell>
                      <Checkbox
                        checked={selectedUsers.includes(user.user_id)}
                        onCheckedChange={(checked) => 
                          onUserSelect(user.user_id, checked as boolean)
                        }
                        className="border-white/20"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-blue-400" />
                          <span className="font-medium text-white">{user.full_name}</span>
                        </div>
                        <div className="text-sm text-gray-400">{user.email}</div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Building className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-300">{user.company || 'No company'}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {user.custom_prompt ? (
                        <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                          Custom
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-gray-400 border-gray-400/50">
                          Default
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-gray-300">
                        <Calendar className="w-4 h-4" />
                        <span className="text-sm">
                          {new Date(user.updated_at).toLocaleDateString()}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-300">{user.prompt_length} chars</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onViewPrompt(user)}
                          className="text-blue-400 hover:text-blue-300 hover:bg-blue-400/10"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onEditPrompt(user)}
                          className="text-orange-400 hover:text-orange-300 hover:bg-orange-400/10"
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        {user.custom_prompt && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onResetPrompt(user)}
                            className="text-red-400 hover:text-red-300 hover:bg-red-400/10"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default UserPromptsTable;