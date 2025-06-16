
import { ScrapedData } from './types.ts';

// Create basic analysis when website can't be scraped
export async function createBasicAnalysisFromUrl(url: string): Promise<ScrapedData> {
  const domain = new URL(url).hostname;
  const domainParts = domain.split('.');
  const companyName = domainParts[domainParts.length - 2] || domain;

  return {
    title: `${companyName.charAt(0).toUpperCase() + companyName.slice(1)} - Business Website`,
    metaDescription: `Professional business website for ${companyName}`,
    metaKeywords: `${companyName}, business, services, professional`,
    headings: {
      h1: [`Welcome to ${companyName}`, 'Our Services', 'About Us'],
      h2: ['Why Choose Us', 'Our Solutions', 'Contact Information'],
      h3: ['Experience', 'Quality', 'Results']
    },
    paragraphs: [
      `${companyName} is a professional business focused on delivering quality services to our clients.`,
      'We specialize in providing innovative solutions that meet the unique needs of each customer.',
      'Our team is dedicated to excellence and committed to helping businesses achieve their goals.'
    ],
    ctaButtons: ['Contact Us', 'Learn More', 'Get Started', 'Request Quote'],
    domain: domain,
    wordCount: 150,
    isBasicAnalysis: true,
    logoUrls: [],
    cssColors: [],
    brandElements: []
  };
}
