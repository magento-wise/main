
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Star } from 'lucide-react';

const TestimonialsSection = () => {
  const testimonials = [
    {
      name: "Yigal Sport",
      text: "Organic search rankings improved dramatically. We rank #2 for main keywords and increased organic traffic after just a few months.",
      stars: 5
    },
    {
      name: "Business Owner",
      text: "Saved over 60 hours monthly and grew our mailing list by 400%. Established ourselves as industry thought leaders.",
      stars: 5
    }
  ];

  return (
    <section className="py-24 bg-black/20">
      <div className="container mx-auto px-6">
        <h2 className="text-4xl md:text-6xl font-bold text-center text-white mb-20">
          What Our <span className="bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">Clients Say</span>
        </h2>
        
        <div className="grid md:grid-cols-2 gap-12 max-w-6xl mx-auto">
          {testimonials.map((testimonial, index) => (
            <Card key={index} className="glass-card glass-card-hover p-8 rounded-2xl">
              <CardHeader className="pb-6">
                <div className="flex items-center space-x-1 mb-4">
                  {[...Array(testimonial.stars)].map((_, i) => (
                    <Star key={i} className="w-6 h-6 text-yellow-400 fill-current" />
                  ))}
                </div>
                <CardTitle className="text-white text-2xl font-bold">{testimonial.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 text-lg leading-relaxed italic">"{testimonial.text}"</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
