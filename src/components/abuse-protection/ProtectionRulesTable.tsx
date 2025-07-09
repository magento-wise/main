import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Shield, Edit, AlertCircle, CheckCircle, Eye } from 'lucide-react';

interface ProtectionRule {
  id: string;
  rule_name: string;
  description: string;
  status: string;
  enforcement: string;
  priority: string;
  parameters: any;
  updated_at: string;
}

const ProtectionRulesTable = () => {
  const [rules, setRules] = useState<ProtectionRule[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchProtectionRules();
  }, []);

  const fetchProtectionRules = async () => {
    try {
      const { data, error } = await supabase
        .from('protection_rules')
        .select('*')
        .order('priority', { ascending: false });

      if (error) throw error;
      setRules(data || []);
    } catch (error) {
      console.error('Error fetching protection rules:', error);
      toast({
        title: "Error",
        description: "Failed to load protection rules",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleRuleStatus = async (ruleId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'active' ? 'disabled' : 'active';
    
    try {
      const { error } = await supabase
        .from('protection_rules')
        .update({ status: newStatus })
        .eq('id', ruleId);

      if (error) throw error;

      setRules(rules.map(rule => 
        rule.id === ruleId ? { ...rule, status: newStatus } : rule
      ));

      toast({
        title: "Rule Updated",
        description: `Protection rule ${newStatus === 'active' ? 'enabled' : 'disabled'}`,
      });
    } catch (error) {
      console.error('Error updating rule:', error);
      toast({
        title: "Error",
        description: "Failed to update protection rule",
        variant: "destructive",
      });
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      case 'low': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle className="w-4 h-4 text-green-400" />;
      case 'monitoring': return <Eye className="w-4 h-4 text-yellow-400" />;
      case 'disabled': return <AlertCircle className="w-4 h-4 text-red-400" />;
      default: return <AlertCircle className="w-4 h-4 text-gray-400" />;
    }
  };

  if (loading) {
    return (
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Shield className="w-5 h-5 mr-2" />
            Protection Rules
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-gray-400">Loading protection rules...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/5 backdrop-blur-md border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center">
          <Shield className="w-5 h-5 mr-2" />
          Active Protection Rules
        </CardTitle>
        <CardDescription className="text-gray-300">
          Monitor and manage system protection rules and enforcement policies
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="border-white/10">
              <TableHead className="text-gray-300">Status</TableHead>
              <TableHead className="text-gray-300">Rule</TableHead>
              <TableHead className="text-gray-300">Priority</TableHead>
              <TableHead className="text-gray-300">Enforcement</TableHead>
              <TableHead className="text-gray-300">Last Updated</TableHead>
              <TableHead className="text-gray-300">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rules.map((rule) => (
              <TableRow key={rule.id} className="border-white/10">
                <TableCell className="flex items-center gap-2">
                  {getStatusIcon(rule.status)}
                  <Badge 
                    variant={rule.status === 'active' ? 'default' : 'secondary'}
                    className={rule.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}
                  >
                    {rule.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div>
                    <div className="text-white font-medium">{rule.rule_name}</div>
                    <div className="text-gray-400 text-sm">{rule.description}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge className={`${getPriorityColor(rule.priority)} text-white`}>
                    {rule.priority}
                  </Badge>
                </TableCell>
                <TableCell className="text-gray-300 text-sm max-w-xs">
                  {rule.enforcement}
                </TableCell>
                <TableCell className="text-gray-400 text-sm">
                  {new Date(rule.updated_at).toLocaleDateString()}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={rule.status === 'active'}
                      onCheckedChange={() => toggleRuleStatus(rule.id, rule.status)}
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-gray-400 hover:text-white"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export default ProtectionRulesTable;