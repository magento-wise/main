
import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { HelpCircle, Search, MessageCircle, Mail } from 'lucide-react';

const FAQSection = () => {
  const [searchTerm, setSearchTerm] = useState('');

  const faqs = [
    {
      id: "ai-detection",
      question: "Will people (or AI detectors) know it's written by AI?",
      answer: (
        <div className="space-y-4 text-gray-300">
          <p className="font-semibold text-white">Absolutely not.</p>
          
          <p>Our system doesn't just generate content — it <strong>refines and humanizes it.</strong></p>
          
          <p>Every piece goes through a specialized layer designed to remove AI "tells" and replace them with:</p>
          
          <ul className="list-disc pl-6 space-y-1">
            <li>Natural sentence flow</li>
            <li>Emotionally aware phrasing</li>
            <li>Industry-specific vocabulary</li>
            <li>Brand-aligned tone</li>
          </ul>
          
          <p>Whether it's a casual post, a professional article, or an expert-level guide — your content will <strong>feel human</strong>, because it's built to <strong>mirror human expression</strong>.</p>
          
          <div className="bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10 mt-4">
            <p className="text-blue-400">💡 <em>Most AI detectors rely on patterns that our system breaks intentionally.</em></p>
            <p className="text-green-400 mt-2">So unless you tell someone — they won't know.</p>
          </div>
        </div>
      )
    },
    {
      id: "no-writing",
      question: "Do I need to write or upload anything?",
      answer: (
        <div className="space-y-4 text-gray-300">
          <p className="font-semibold text-white">No writing required.</p>
          
          <p>You simply choose the YouTube channels or creators you trust, and our system does the rest.</p>
          
          <p>From idea discovery to full article generation — it's <strong>100% hands-free.</strong></p>
          
          <div className="bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10 mt-4">
            <p className="text-green-400">✨ <em>Set it once, benefit forever.</em></p>
          </div>
        </div>
      )
    },
    {
      id: "edit-content",
      question: "Can I edit the articles before they go live?",
      answer: (
        <div className="space-y-4 text-gray-300">
          <p className="font-semibold text-white">Yes. You have full control.</p>
          
          <p>Review, tweak, and approve each post before publishing — or let the system auto-publish for you while you sleep.</p>
          
          <div className="bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10 mt-4">
            <p className="text-blue-400">🎯 <em>Your choice: hands-on editing or complete automation.</em></p>
          </div>
        </div>
      )
    },
    {
      id: "google-ranking",
      question: "Will the content rank on Google?",
      answer: (
        <div className="space-y-4 text-gray-300">
          <p className="font-semibold text-white">Absolutely.</p>
          
          <p>Each article is built with SEO best practices in mind — including:</p>
          
          <ul className="list-disc pl-6 space-y-1">
            <li>Keyword relevance</li>
            <li>Structured data</li>
            <li>Authority cues</li>
          </ul>
          
          <p>Giving you the best shot at ranking on the first page.</p>
          
          <div className="bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10 mt-4">
            <p className="text-green-400">📈 <em>Built for search engines, written for humans.</em></p>
          </div>
        </div>
      )
    },
    {
      id: "video-disappears",
      question: "What happens if my source videos disappear?",
      answer: (
        <div className="space-y-4 text-gray-300">
          <p className="font-semibold text-white">Your content remains safe.</p>
          
          <p>Once an article is created, it's yours — independent of the video source.</p>
          
          <p>The value and SEO power stay on your site.</p>
          
          <div className="bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10 mt-4">
            <p className="text-blue-400">🔒 <em>Your content library is permanently yours.</em></p>
          </div>
        </div>
      )
    },
    {
      id: "content-ownership",
      question: "Who owns the content?",
      answer: (
        <div className="space-y-4 text-gray-300">
          <p className="font-semibold text-white">You do.</p>
          
          <p>Every article generated through your account is yours to keep, edit, republish, or reuse however you like.</p>
          
          <div className="bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10 mt-4">
            <p className="text-green-400">✅ <em>100% ownership, zero restrictions.</em></p>
          </div>
        </div>
      )
    },
    {
      id: "speed",
      question: "How fast does it work?",
      answer: (
        <div className="space-y-4 text-gray-300">
          <p className="font-semibold text-white">From trending video to published article in under 10 minutes.</p>
          
          <p>Your blog stays ahead of the curve while competitors are still watching the videos.</p>
          
          <div className="bg-white/5 backdrop-blur-md rounded-lg p-4 border border-white/10 mt-4">
            <p className="text-green-400">⚡ <em>Speed is your competitive advantage.</em></p>
          </div>
        </div>
      )
    }
  ];

  const filteredFaqs = faqs.filter(faq =>
    faq.question.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (typeof faq.answer === 'object' && 
     faq.answer.props.children.some((child: any) => 
       typeof child === 'string' && child.toLowerCase().includes(searchTerm.toLowerCase())
     ))
  );

  return (
    <section className="py-20 bg-black/20">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-6">
            Frequently Asked <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Questions</span>
          </h2>
          
          <p className="text-xl text-gray-300 mb-8 max-w-3xl mx-auto">
            Everything you need to know about our AI-powered content system
          </p>

          {/* Search Bar */}
          <div className="max-w-md mx-auto mb-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                type="text"
                placeholder="Search FAQ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-400 focus:border-blue-400"
              />
            </div>
          </div>
        </div>
        
        <div className="max-w-4xl mx-auto">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-6">
              <Accordion type="single" collapsible className="w-full">
                {filteredFaqs.map((faq) => (
                  <AccordionItem key={faq.id} value={faq.id} className="border-white/10">
                    <AccordionTrigger className="text-left text-white hover:text-blue-400 transition-colors">
                      <div className="flex items-center space-x-3">
                        <HelpCircle className="w-5 h-5 flex-shrink-0" />
                        <span className="text-lg font-medium">{faq.question}</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pt-4 pb-2">
                      {faq.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              
              {filteredFaqs.length === 0 && (
                <div className="text-center py-12">
                  <HelpCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-400 text-lg">No FAQs match your search.</p>
                  <p className="text-gray-500">Try a different search term or browse all questions.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Contact CTA */}
          <div className="mt-12 text-center">
            <div className="bg-white/5 backdrop-blur-md rounded-lg p-8 border border-white/10">
              <h3 className="text-2xl font-bold text-white mb-4">
                Still have questions?
              </h3>
              <p className="text-gray-300 mb-6 max-w-2xl mx-auto">
                Can't find the answer you're looking for? Our support team is here to help you get started with confidence.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button className="bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Contact Support
                </Button>
                <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
                  <Mail className="w-4 h-4 mr-2" />
                  Email Us
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
