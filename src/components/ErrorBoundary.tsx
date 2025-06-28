
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.group('🔥 REACT ERROR BOUNDARY CAUGHT ERROR');
    console.error('Error:', error);
    console.error('Error Info:', errorInfo);
    console.error('Component Stack:', errorInfo.componentStack);
    console.error('Error Stack:', error.stack);
    console.groupEnd();
    
    this.setState({
      error,
      errorInfo,
      hasError: true
    });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gradient-to-br from-red-900 via-purple-900 to-slate-900 flex items-center justify-center p-4">
          <Card className="w-full max-w-4xl bg-slate-800/50 border-red-500/30">
            <CardHeader className="text-center">
              <div className="flex items-center justify-center mb-4">
                <AlertTriangle className="w-12 h-12 text-red-400" />
              </div>
              <CardTitle className="text-white text-2xl">Application Error</CardTitle>
              <p className="text-gray-300">Something went wrong and the app crashed</p>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Error Message */}
              <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-4">
                <h3 className="text-red-400 font-semibold mb-2">Error Message:</h3>
                <pre className="text-red-300 text-sm overflow-auto max-h-32">
                  {this.state.error?.message || 'Unknown error'}
                </pre>
              </div>

              {/* Error Stack */}
              {this.state.error?.stack && (
                <div className="bg-gray-900/50 border border-gray-500/30 rounded-lg p-4">
                  <h3 className="text-gray-400 font-semibold mb-2">Error Stack:</h3>
                  <pre className="text-gray-300 text-xs overflow-auto max-h-48">
                    {this.state.error.stack}
                  </pre>
                </div>
              )}

              {/* Component Stack */}
              {this.state.errorInfo?.componentStack && (
                <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-4">
                  <h3 className="text-blue-400 font-semibold mb-2">Component Stack:</h3>
                  <pre className="text-blue-300 text-xs overflow-auto max-h-48">
                    {this.state.errorInfo.componentStack}
                  </pre>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4 justify-center">
                <Button
                  onClick={this.handleReset}
                  variant="outline"
                  className="bg-blue-600 hover:bg-blue-700 text-white border-blue-500"
                >
                  Try Again
                </Button>
                <Button
                  onClick={this.handleReload}
                  variant="outline"
                  className="bg-gray-600 hover:bg-gray-700 text-white border-gray-500"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Reload Page
                </Button>
              </div>

              {/* Debug Info */}
              <div className="text-center text-gray-400 text-sm">
                <p>Check the browser console for more detailed error information</p>
                <p className="mt-1">Timestamp: {new Date().toISOString()}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
