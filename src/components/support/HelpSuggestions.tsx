
import React from 'react';
import { Lightbulb } from 'lucide-react';

interface HelpArticle {
  title: string;
  description: string;
  url: string;
}

interface HelpSuggestionsProps {
  subject: string;
}

const helpArticles: Record<string, HelpArticle[]> = {
  technical: [
    { title: "Common Login Issues", description: "Troubleshoot authentication problems", url: "/help/login-issues" },
    { title: "Browser Compatibility", description: "Supported browsers and settings", url: "/help/browser-support" },
    { title: "Connection Problems", description: "Fix network and connectivity issues", url: "/help/connection" }
  ],
  billing: [
    { title: "Subscription Plans", description: "Compare features and pricing", url: "/help/plans" },
    { title: "Payment Methods", description: "Accepted payment options", url: "/help/payments" },
    { title: "Billing Cycles", description: "Understanding your billing schedule", url: "/help/billing-cycle" }
  ],
  feature: [
    { title: "Feature Roadmap", description: "See what's coming next", url: "/help/roadmap" },
    { title: "Submit Ideas", description: "How to suggest new features", url: "/help/feature-requests" },
    { title: "Beta Features", description: "Access experimental features", url: "/help/beta" }
  ],
  integration: [
    { title: "API Documentation", description: "Complete integration guide", url: "/help/api" },
    { title: "Webhook Setup", description: "Configure real-time notifications", url: "/help/webhooks" },
    { title: "Third-party Apps", description: "Connect with other services", url: "/help/integrations" }
  ]
};

export const HelpSuggestions = ({ subject }: HelpSuggestionsProps) => {
  const currentHelpArticles = helpArticles[subject] || [];

  if (currentHelpArticles.length === 0) {
    return null;
  }

  return (
    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
      <div className="flex items-center gap-2 mb-3">
        <Lightbulb className="h-4 w-4 text-blue-600" />
        <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
          Helpful Articles
        </span>
      </div>
      <div className="space-y-2">
        {currentHelpArticles.map((article, index) => (
          <div key={index} className="text-sm">
            <a 
              href={article.url} 
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
              target="_blank"
              rel="noopener noreferrer"
            >
              {article.title}
            </a>
            <p className="text-gray-600 dark:text-gray-400">{article.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
