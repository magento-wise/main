
import { User, Settings, Youtube } from 'lucide-react';

export const steps = [
  { 
    number: 1, 
    title: "Personal Info", 
    description: "Tell us about yourself and your business",
    icon: User,
    details: "We'll collect your contact information, company details, and industry to personalize your experience."
  },
  { 
    number: 2, 
    title: "WordPress Setup", 
    description: "Connect your WordPress site for publishing",
    icon: Settings,
    details: "⚠️ ONE-TIME SETUP: Link your WordPress blog where articles will be published. This connection cannot be changed later."
  },
  { 
    number: 3, 
    title: "YouTube Integration", 
    description: "Add YouTube API key to fetch channel data",
    icon: Youtube,
    details: "Connect to YouTube API to get real channel names, subscriber counts, and video information for better content generation."
  }
];
