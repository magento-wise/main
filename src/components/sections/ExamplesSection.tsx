
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const ExamplesSection = () => {
  const examples = [
    {
      name: "Social Ninja Blog",
      url: "social-ninja.co",
      description: "Our blog runs itself 🙂",
      category: "Multi-industry"
    },
    {
      name: "NASDAQ Stock Magazine",
      url: "tradetrend.club",
      description: "Financial authority portal",
      category: "Finance"
    },
    {
      name: "AI & Automation Hub",
      url: "aibiz.tech",
      description: "Industry knowledge base",
      category: "Technology"
    }
  ];

  return (
    <section className="py-20">
      <div className="container mx-auto px-6">
        <h2 className="text-4xl md:text-5xl font-bold text-center text-white mb-16">
          Live Examples in <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">Action</span>
        </h2>
        
        <div className="grid md:grid-cols-3 gap-8">
          {examples.map((example, index) => (
            <Card key={index} className="bg-white/5 backdrop-blur-md border-white/10 hover:bg-white/10 transition-all duration-300 hover:scale-105">
              <CardHeader>
                <CardTitle className="text-white text-xl">{example.name}</CardTitle>
                <CardDescription className="text-blue-400 font-medium">{example.url}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-gray-300 mb-2">{example.description}</p>
                <Badge variant="outline" className="text-purple-400 border-purple-400/30">{example.category}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ExamplesSection;
