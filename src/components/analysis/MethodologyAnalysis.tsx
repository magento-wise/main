import React, { useState } from 'react'
import { cn } from '@/lib/utils'
import {
  BookOpen,
  Brain,
  Target,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Star,
  Award,
  Users,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Play
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import { CircularScore } from './ScoreDisplay'

interface SalesMethodology {
  name: string
  framework: string
  adherence_score: number
  stages_identified: string[]
  missing_stages: string[]
  effectiveness_rating: number
  specific_techniques: MethodologyTechnique[]
  psychological_principles: PsychologyPrinciple[]
}

interface MethodologyTechnique {
  technique: string
  timestamp: number
  context: string
  effectiveness: number
  mentor_reference: string
}

interface PsychologyPrinciple {
  principle: string
  application: string
  timestamp: number
  effectiveness: number
  psychological_impact: string
}

interface MethodologyAnalysisProps {
  methodologies: SalesMethodology[]
  dominantMethodology: string
  psychologyPrinciples: PsychologyPrinciple[]
  overallEffectiveness: number
  className?: string
}

const methodologyColors = {
  'SPIN Selling': 'bg-blue-100 text-blue-800 border-blue-200',
  'Challenger Sale': 'bg-purple-100 text-purple-800 border-purple-200',
  'Sandler System': 'bg-green-100 text-green-800 border-green-200',
  'CLOSER Framework': 'bg-orange-100 text-orange-800 border-orange-200',
  'Straight Line Persuasion': 'bg-red-100 text-red-800 border-red-200',
  'MEDDIC': 'bg-indigo-100 text-indigo-800 border-indigo-200'
}

const mentorInfo = {
  'Neil Rackham': { expertise: 'SPIN Selling', background: 'Research-based selling methodology' },
  'Matthew Dixon & Brent Adamson': { expertise: 'Challenger Sale', background: 'Teaching, tailoring, taking control' },
  'David Sandler': { expertise: 'Sandler System', background: 'Pain-focused selling system' },
  'Alex Hormozi': { expertise: 'CLOSER Framework', background: 'High-conversion sales methodology' },
  'Jordan Belfort': { expertise: 'Straight Line Persuasion', background: 'Direct persuasion techniques' },
  'Jack Napoli': { expertise: 'MEDDIC', background: 'Enterprise sales qualification' }
}

export function MethodologyAnalysis({
  methodologies,
  dominantMethodology,
  psychologyPrinciples,
  overallEffectiveness,
  className
}: MethodologyAnalysisProps) {
  const [expandedMethodology, setExpandedMethodology] = useState<string | null>(dominantMethodology)
  const [expandedPsychology, setExpandedPsychology] = useState(false)

  const formatTimestamp = (seconds: number) => {
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = Math.floor(seconds % 60)
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`
  }

  const getEffectivenessColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600'
    if (score >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getEffectivenessLabel = (score: number) => {
    if (score >= 0.8) return 'Excellent'
    if (score >= 0.6) return 'Good'
    if (score >= 0.4) return 'Average'
    return 'Needs Improvement'
  }

  const topMethodologies = methodologies
    .sort((a, b) => b.adherence_score - a.adherence_score)
    .slice(0, 3)

  const topPsychologyPrinciples = psychologyPrinciples
    .sort((a, b) => b.effectiveness - a.effectiveness)
    .slice(0, 5)

  return (
    <div className={cn("space-y-6", className)}>
      {/* Overview Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Brain className="w-5 h-5 text-blue-600" />
            <span>Sales Methodology Intelligence</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Overall Effectiveness */}
            <div className="text-center">
              <CircularScore
                score={overallEffectiveness * 10}
                maxScore={10}
                label="Overall Effectiveness"
                size={100}
              />
            </div>

            {/* Dominant Methodology */}
            <div className="text-center">
              <div className="mb-3">
                <Award className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <h3 className="font-semibold text-gray-900">Dominant Method</h3>
              </div>
              <Badge className={methodologyColors[dominantMethodology as keyof typeof methodologyColors] || 'bg-gray-100 text-gray-800'}>
                {dominantMethodology}
              </Badge>
              <p className="text-sm text-gray-600 mt-2">
                {mentorInfo[methodologies.find(m => m.name === dominantMethodology)?.framework as keyof typeof mentorInfo]?.background}
              </p>
            </div>

            {/* Psychology Principles Used */}
            <div className="text-center">
              <div className="mb-3">
                <Lightbulb className="w-8 h-8 text-purple-500 mx-auto mb-2" />
                <h3 className="font-semibold text-gray-900">Psychology Principles</h3>
              </div>
              <div className="text-2xl font-bold text-purple-600 mb-1">
                {psychologyPrinciples.length}
              </div>
              <p className="text-sm text-gray-600">Principles Applied</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top Methodologies */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Target className="w-5 h-5 text-green-600" />
            <span>Methodology Breakdown</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {topMethodologies.map((methodology) => (
              <Collapsible
                key={methodology.name}
                open={expandedMethodology === methodology.name}
                onOpenChange={() => setExpandedMethodology(
                  expandedMethodology === methodology.name ? null : methodology.name
                )}
              >
                <CollapsibleTrigger asChild>
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-colors">
                    <div className="flex items-center space-x-4">
                      <BookOpen className="w-5 h-5 text-blue-600" />
                      <div>
                        <h3 className="font-semibold text-gray-900">{methodology.name}</h3>
                        <p className="text-sm text-gray-600">by {methodology.framework}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className={cn("text-lg font-bold", getEffectivenessColor(methodology.adherence_score))}>
                          {(methodology.adherence_score * 100).toFixed(0)}%
                        </div>
                        <div className="text-sm text-gray-500">
                          {getEffectivenessLabel(methodology.adherence_score)}
                        </div>
                      </div>
                      
                      <Progress 
                        value={methodology.adherence_score * 100} 
                        className="w-24"
                      />
                      
                      {expandedMethodology === methodology.name ? (
                        <ChevronUp className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="mt-4 p-4 border border-gray-200 rounded-lg">
                    {/* Stages Analysis */}
                    <div className="mb-6">
                      <h4 className="font-medium text-gray-900 mb-3">Framework Stages</h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <h5 className="text-sm font-medium text-green-700 mb-2 flex items-center">
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Identified Stages
                          </h5>
                          <div className="space-y-1">
                            {methodology.stages_identified.map((stage, index) => (
                              <Badge key={index} variant="outline" className="mr-1 mb-1 text-green-700 border-green-300">
                                {stage}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        
                        <div>
                          <h5 className="text-sm font-medium text-red-700 mb-2 flex items-center">
                            <AlertCircle className="w-4 h-4 mr-1" />
                            Missing Stages
                          </h5>
                          <div className="space-y-1">
                            {methodology.missing_stages.map((stage, index) => (
                              <Badge key={index} variant="outline" className="mr-1 mb-1 text-red-700 border-red-300">
                                {stage}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Specific Techniques */}
                    {methodology.specific_techniques.length > 0 && (
                      <div>
                        <h4 className="font-medium text-gray-900 mb-3">Techniques Used</h4>
                        <div className="space-y-3">
                          {methodology.specific_techniques.slice(0, 3).map((technique, index) => (
                            <div key={index} className="bg-white p-3 rounded border">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium text-sm text-gray-900">
                                  {technique.technique}
                                </span>
                                <div className="flex items-center space-x-2">
                                  <Badge variant="outline" className="text-xs">
                                    {formatTimestamp(technique.timestamp)}
                                  </Badge>
                                  <Button variant="ghost" size="sm">
                                    <Play className="w-3 h-3" />
                                  </Button>
                                </div>
                              </div>
                              
                              <p className="text-sm text-gray-600 italic mb-2">
                                "{technique.context}"
                              </p>
                              
                              <div className="flex items-center justify-between">
                                <span className="text-xs text-gray-500">
                                  {technique.mentor_reference}
                                </span>
                                <div className="flex items-center space-x-1">
                                  {Array.from({ length: 5 }, (_, i) => (
                                    <Star
                                      key={i}
                                      className={cn(
                                        "w-3 h-3",
                                        i < Math.round(technique.effectiveness * 5)
                                          ? "text-yellow-400 fill-current"
                                          : "text-gray-300"
                                      )}
                                    />
                                  ))}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Psychology Principles */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="w-5 h-5 text-purple-600" />
            <span>Consumer Psychology & Persuasion</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Collapsible open={expandedPsychology} onOpenChange={setExpandedPsychology}>
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg cursor-pointer hover:bg-purple-100 transition-colors">
                <div className="flex items-center space-x-3">
                  <Brain className="w-5 h-5 text-purple-600" />
                  <div>
                    <h3 className="font-semibold text-gray-900">Psychological Principles Applied</h3>
                    <p className="text-sm text-gray-600">
                      {topPsychologyPrinciples.length} principles detected from leading experts
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Badge className="bg-purple-100 text-purple-800">
                    {topPsychologyPrinciples.length} Active
                  </Badge>
                  {expandedPsychology ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </div>
              </div>
            </CollapsibleTrigger>

            <CollapsibleContent>
              <div className="mt-4 space-y-4">
                {topPsychologyPrinciples.map((principle, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Lightbulb className="w-4 h-4 text-purple-600" />
                        <span className="font-medium text-gray-900">
                          {principle.principle}
                        </span>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Badge variant="outline" className="text-xs">
                          {formatTimestamp(principle.timestamp)}
                        </Badge>
                        <div className={cn("text-sm font-medium", getEffectivenessColor(principle.effectiveness))}>
                          {(principle.effectiveness * 100).toFixed(0)}%
                        </div>
                      </div>
                    </div>
                    
                    <div className="mb-3">
                      <span className="text-sm font-medium text-gray-700">Application: </span>
                      <span className="text-sm text-gray-600 italic">"{principle.application}"</span>
                    </div>
                    
                    <div className="bg-blue-50 p-3 rounded text-sm">
                      <span className="font-medium text-blue-900">Psychological Impact: </span>
                      <span className="text-blue-800">{principle.psychological_impact}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            <span>Expert Recommendations</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h4 className="font-medium text-green-900 mb-2">
                Leverage Your Strengths
              </h4>
              <p className="text-sm text-green-800">
                You're showing strong adherence to {dominantMethodology}. 
                Continue building on this foundation while addressing the missing stages.
              </p>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-medium text-yellow-900 mb-2">
                Psychology Integration Opportunity
              </h4>
              <p className="text-sm text-yellow-800">
                Consider incorporating more Cialdini principles like Social Proof and Scarcity 
                to enhance your persuasive impact.
              </p>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">
                Methodology Optimization
              </h4>
              <p className="text-sm text-blue-800">
                Focus on the missing stages in your dominant methodology to achieve 
                higher consistency and better results.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}