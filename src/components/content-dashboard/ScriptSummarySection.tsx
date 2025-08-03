import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';

interface ScriptSummarySectionProps {
  summary?: string;
}

export const ScriptSummarySection: React.FC<ScriptSummarySectionProps> = ({ summary }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Debug logging
  console.log('🔍 ScriptSummarySection rendered with summary:', summary ? `"${summary.slice(0, 50)}..."` : 'NO SUMMARY');

  // Don't render if no summary available
  if (!summary) return null;

  // Determine if summary needs truncation (more than 150 characters as rough guide)
  const needsTruncation = summary.length > 150;
  const truncatedSummary = needsTruncation ? summary.slice(0, 150) + '...' : summary;

  const toggleExpansion = () => setIsExpanded(!isExpanded);

  return (
    <div className="bg-white/5 border border-white/10 rounded-lg p-3 mb-3">
      <div className="flex items-center gap-2 mb-2">
        <FileText className="w-4 h-4 text-blue-400" />
        <span className="text-sm font-medium text-blue-400">Script Summary</span>
      </div>
      
      <div className="text-sm text-gray-300 leading-relaxed">
        {isExpanded ? summary : truncatedSummary}
      </div>
      
      {needsTruncation && (
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleExpansion}
          className="mt-2 h-auto p-0 text-blue-400 hover:text-blue-300 hover:bg-transparent"
        >
          <span className="flex items-center gap-1 text-xs">
            {isExpanded ? (
              <>
                Read Less
                <ChevronUp className="w-3 h-3" />
              </>
            ) : (
              <>
                Read More
                <ChevronDown className="w-3 h-3" />
              </>
            )}
          </span>
        </Button>
      )}
    </div>
  );
};