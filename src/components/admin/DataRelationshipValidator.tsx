import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  CheckCircle, 
  AlertTriangle, 
  RefreshCw,
  Database,
  Users,
  Shield,
  Activity
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

interface ValidationResult {
  table_name: string;
  record_count: number;
  orphaned_count: number;
  status: 'valid' | 'warning' | 'error';
}

const DataRelationshipValidator = () => {
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastValidated, setLastValidated] = useState<Date | null>(null);

  const validateRelationships = async () => {
    setIsLoading(true);
    try {
      // Call the validation function
      const { data, error } = await supabase.rpc('validate_user_id_relationships');
      
      if (error) {
        console.error('Validation error:', error);
        return;
      }

      const results: ValidationResult[] = data.map((row: any) => ({
        table_name: row.table_name,
        record_count: parseInt(row.record_count),
        orphaned_count: parseInt(row.orphaned_count),
        status: row.orphaned_count > 0 ? 'error' : 'valid'
      }));

      setValidationResults(results);
      setLastValidated(new Date());
    } catch (error) {
      console.error('Validation failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const cleanupOrphanedRecords = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.rpc('cleanup_orphaned_user_records');
      
      if (error) {
        console.error('Cleanup error:', error);
        return;
      }

      // Re-validate after cleanup
      await validateRelationships();
    } catch (error) {
      console.error('Cleanup failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'valid':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'error':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      default:
        return <Activity className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'valid':
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'error':
        return 'bg-red-500/20 text-red-400 border-red-500/30';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const totalRecords = validationResults.reduce((sum, result) => sum + result.record_count, 0);
  const totalOrphaned = validationResults.reduce((sum, result) => sum + result.orphaned_count, 0);
  const hasIssues = validationResults.some(result => result.status === 'error');

  return (
    <div className="space-y-6">
      <Card className="bg-white/5 backdrop-blur-md border-white/10">
        <CardHeader>
          <CardTitle className="flex items-center text-white">
            <Database className="w-5 h-5 mr-2" />
            Data Relationship Validator
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-blue-400">{totalRecords}</div>
                <div className="text-sm text-gray-400">Total Records</div>
              </div>
              <div className="text-center p-4 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-green-400">
                  {validationResults.filter(r => r.status === 'valid').length}
                </div>
                <div className="text-sm text-gray-400">Valid Tables</div>
              </div>
              <div className="text-center p-4 bg-white/5 rounded-lg">
                <div className="text-2xl font-bold text-red-400">{totalOrphaned}</div>
                <div className="text-sm text-gray-400">Orphaned Records</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-4">
              <Button 
                onClick={validateRelationships} 
                disabled={isLoading}
                className="flex items-center space-x-2"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Validate Relationships</span>
              </Button>
              
              {hasIssues && (
                <Button 
                  onClick={cleanupOrphanedRecords} 
                  disabled={isLoading}
                  variant="destructive"
                  className="flex items-center space-x-2"
                >
                  <Shield className="w-4 h-4" />
                  <span>Cleanup Orphaned Records</span>
                </Button>
              )}
            </div>

            {/* Last Validated */}
            {lastValidated && (
              <div className="text-sm text-gray-400">
                Last validated: {lastValidated.toLocaleString()}
              </div>
            )}

            {/* Validation Results */}
            {validationResults.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-lg font-medium text-white">Validation Results</h3>
                <div className="space-y-2">
                  {validationResults.map((result) => (
                    <div
                      key={result.table_name}
                      className="flex items-center justify-between p-3 rounded border border-white/10 bg-white/5"
                    >
                      <div className="flex items-center space-x-3">
                        {getStatusIcon(result.status)}
                        <div>
                          <div className="font-medium text-white">{result.table_name}</div>
                          <div className="text-sm text-gray-400">
                            {result.record_count} records, {result.orphaned_count} orphaned
                          </div>
                        </div>
                      </div>
                      <Badge 
                        variant="outline" 
                        className={getStatusColor(result.status)}
                      >
                        {result.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Status Alert */}
            {hasIssues && (
              <Alert className="border-red-500/30 bg-red-500/10">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-red-300">
                  Found {totalOrphaned} orphaned records across {validationResults.filter(r => r.orphaned_count > 0).length} tables. 
                  These records have invalid user_id references and should be cleaned up.
                </AlertDescription>
              </Alert>
            )}

            {validationResults.length > 0 && !hasIssues && (
              <Alert className="border-green-500/30 bg-green-500/10">
                <CheckCircle className="h-4 w-4" />
                <AlertDescription className="text-green-300">
                  All data relationships are valid! No orphaned records found.
                </AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DataRelationshipValidator; 