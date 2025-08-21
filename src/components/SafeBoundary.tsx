import React from "react";
import { AlertTriangle } from "lucide-react";

export class SafeBoundary extends React.Component<{children: React.ReactNode}, {hasError:boolean}> {
  state = { hasError: false };
  
  static getDerivedStateFromError() { 
    return { hasError: true }; 
  }
  
  componentDidCatch(err:any) { 
    console.error("Cron table crashed:", err); 
  }
  
  render() { 
    return this.state.hasError ? 
      <div className="text-white/70 p-4 bg-white/5 rounded-lg border border-white/10">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="w-4 h-4 text-yellow-400" />
          <span>Failed to render table. Please refresh the page.</span>
        </div>
      </div> : 
      this.props.children; 
  }
}
