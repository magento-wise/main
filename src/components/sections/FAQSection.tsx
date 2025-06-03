
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { HelpCircle } from 'lucide-react';

const FAQSection = () => {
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
    }
  ];

  return (
    <section className="py-20 bg-black/20">
      <div className="container mx-auto px-6">
        <h2 className="text-4xl md:text-5xl font-bold text-center text-white mb-6">
          Frequently Asked <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Questions</span>
        </h2>
        
        <p className="text-xl text-gray-300 text-center mb-16 max-w-3xl mx-auto">
          Everything you need to know about our AI-powered content system
        </p>
        
        <div className="max-w-4xl mx-auto">
          <Card className="bg-white/5 backdrop-blur-md border-white/10">
            <CardContent className="p-6">
              <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq) => (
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
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
