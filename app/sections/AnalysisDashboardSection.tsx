'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { HiOutlineChartBar, HiOutlineExclamationTriangle, HiOutlineFaceSmile, HiOutlineUserGroup, HiOutlineLightBulb, HiOutlineBuildingOffice } from 'react-icons/hi2'
import { FiLoader, FiAlertCircle, FiTrendingUp, FiTrendingDown, FiMinus } from 'react-icons/fi'

const AGENT_ID = '69a4117a38cb68dd8f2cce45'

interface PainPoint {
  cluster_name: string
  description: string
  frequency: string
  severity: string
  sample_quotes: string[]
}

interface CompetitiveGap {
  competitor: string
  gap_description: string
  opportunity: string
}

interface Candidate {
  respondent_id: string
  name: string
  email: string
  reason: string
  score: string
}

interface Recommendation {
  title: string
  description: string
  priority: string
  category: string
}

interface InsightData {
  summary: { total_responses: string; avg_sentiment_score: string; top_pain_point: string }
  pain_points: PainPoint[]
  sentiment_breakdown: { positive: string; negative: string; neutral: string }
  competitive_gaps: CompetitiveGap[]
  high_value_candidates: Candidate[]
  recommendations: Recommendation[]
}

interface AnalysisDashboardSectionProps {
  insightData: InsightData | null
  onInsightGenerated: (data: InsightData) => void
  selectedCandidates: string[]
  onSelectCandidates: (ids: string[]) => void
  onNavigate: (screen: string) => void
  onSetActiveAgent: (id: string | null) => void
  surveyContext: string
}

const parseAgentResponse = (result: any): any => {
  try {
    const responseData = result?.response?.result
    if (!responseData) return null
    if (typeof responseData === 'string') {
      try { return JSON.parse(responseData) } catch { return null }
    }
    return responseData
  } catch { return null }
}

function SkeletonCards() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-muted rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-48 bg-muted rounded-xl" />
        ))}
      </div>
    </div>
  )
}

function PriorityBadge({ priority }: { priority: string }) {
  const p = (priority ?? '').toLowerCase()
  const colors = p.includes('high') || p.includes('critical')
    ? 'bg-red-100 text-red-700 border-red-200'
    : p.includes('medium')
    ? 'bg-amber-100 text-amber-700 border-amber-200'
    : 'bg-green-100 text-green-700 border-green-200'
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${colors}`}>{priority}</span>
}

export default function AnalysisDashboardSection({
  insightData, onInsightGenerated, selectedCandidates, onSelectCandidates,
  onNavigate, onSetActiveAgent, surveyContext,
}: AnalysisDashboardSectionProps) {
  const [feedbackText, setFeedbackText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleAnalyze = async () => {
    const input = feedbackText.trim() || surveyContext
    if (!input) {
      setError('Please provide feedback data or generate a survey first')
      return
    }
    setLoading(true)
    setError(null)
    onSetActiveAgent(AGENT_ID)
    try {
      const message = `Analyze the following user research feedback and survey responses. Provide a comprehensive insight analysis with pain points, sentiment breakdown, competitive gaps, high-value interview candidates, and recommendations:\n\n${input}`
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResponse(result)
        if (parsed) {
          onInsightGenerated({
            summary: parsed?.summary ?? { total_responses: '0', avg_sentiment_score: '0', top_pain_point: 'N/A' },
            pain_points: Array.isArray(parsed?.pain_points) ? parsed.pain_points : [],
            sentiment_breakdown: parsed?.sentiment_breakdown ?? { positive: '0', negative: '0', neutral: '0' },
            competitive_gaps: Array.isArray(parsed?.competitive_gaps) ? parsed.competitive_gaps : [],
            high_value_candidates: Array.isArray(parsed?.high_value_candidates) ? parsed.high_value_candidates : [],
            recommendations: Array.isArray(parsed?.recommendations) ? parsed.recommendations : [],
          })
        } else {
          setError('Could not parse analysis response. Please try again.')
        }
      } else {
        setError(result?.error ?? 'Analysis failed. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      onSetActiveAgent(null)
    }
  }

  const toggleCandidate = (id: string) => {
    if (selectedCandidates.includes(id)) {
      onSelectCandidates(selectedCandidates.filter(c => c !== id))
    } else {
      onSelectCandidates([...selectedCandidates, id])
    }
  }

  const painPoints = Array.isArray(insightData?.pain_points) ? insightData.pain_points : []
  const gaps = Array.isArray(insightData?.competitive_gaps) ? insightData.competitive_gaps : []
  const candidates = Array.isArray(insightData?.high_value_candidates) ? insightData.high_value_candidates : []
  const recommendations = Array.isArray(insightData?.recommendations) ? insightData.recommendations : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analysis Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">AI-powered insights from your research data</p>
        </div>
        <div className="flex gap-2">
          {candidates.length > 0 && selectedCandidates.length > 0 && (
            <Button variant="outline" onClick={() => onNavigate('interviews')}>
              Draft Invites ({selectedCandidates.length})
            </Button>
          )}
          {(painPoints.length > 0 || recommendations.length > 0) && (
            <Button variant="outline" onClick={() => onNavigate('backlog')}>
              Push to Backlog
            </Button>
          )}
        </div>
      </div>

      {!insightData && (
        <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <HiOutlineChartBar className="w-4 h-4 text-primary" />
              Analyze Research Data
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium">Paste feedback data or survey responses</Label>
              <Textarea value={feedbackText} onChange={(e) => setFeedbackText(e.target.value)} placeholder="Paste user feedback, survey responses, or interview notes here..." rows={5} className="mt-1.5 bg-white/50" />
              {surveyContext && <p className="text-xs text-muted-foreground mt-1">Survey context will be included automatically</p>}
            </div>
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
            <Button onClick={handleAnalyze} disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
              {loading ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</> : <><HiOutlineChartBar className="w-4 h-4 mr-2" /> Analyze Responses</>}
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && <SkeletonCards />}

      {insightData && !loading && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
              <CardContent className="pt-5 pb-4 px-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Responses</p>
                    <p className="text-2xl font-bold mt-1">{insightData.summary?.total_responses ?? '0'}</p>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <HiOutlineUserGroup className="w-5 h-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
              <CardContent className="pt-5 pb-4 px-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Avg Sentiment</p>
                    <p className="text-2xl font-bold mt-1">{insightData.summary?.avg_sentiment_score ?? 'N/A'}</p>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <HiOutlineFaceSmile className="w-5 h-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
              <CardContent className="pt-5 pb-4 px-5">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Top Pain Point</p>
                    <p className="text-sm font-semibold mt-1 line-clamp-2">{insightData.summary?.top_pain_point ?? 'N/A'}</p>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                    <HiOutlineExclamationTriangle className="w-5 h-5 text-destructive" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <HiOutlineExclamationTriangle className="w-4 h-4 text-destructive" />
                  Pain Point Clusters ({painPoints.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[260px] pr-2">
                  <div className="space-y-3">
                    {painPoints.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No pain points found</p>
                    ) : painPoints.map((pp, idx) => (
                      <div key={idx} className="p-3 rounded-lg bg-secondary/40 border border-border/50">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm font-semibold">{pp?.cluster_name ?? 'Unknown'}</span>
                          <PriorityBadge priority={pp?.severity ?? 'Low'} />
                        </div>
                        <p className="text-xs text-muted-foreground">{pp?.description ?? ''}</p>
                        <p className="text-xs text-muted-foreground mt-1">Frequency: {pp?.frequency ?? 'N/A'}</p>
                        {Array.isArray(pp?.sample_quotes) && pp.sample_quotes.length > 0 && (
                          <p className="text-xs italic text-muted-foreground mt-1.5 pl-2 border-l-2 border-primary/30">"{pp.sample_quotes[0]}"</p>
                        )}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <HiOutlineFaceSmile className="w-4 h-4 text-primary" />
                  Sentiment Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 mt-2">
                  {[
                    { label: 'Positive', value: insightData.sentiment_breakdown?.positive ?? '0', icon: FiTrendingUp, color: 'bg-emerald-500' },
                    { label: 'Neutral', value: insightData.sentiment_breakdown?.neutral ?? '0', icon: FiMinus, color: 'bg-amber-400' },
                    { label: 'Negative', value: insightData.sentiment_breakdown?.negative ?? '0', icon: FiTrendingDown, color: 'bg-red-500' },
                  ].map(item => {
                    const numVal = parseFloat(String(item.value).replace('%', '')) || 0
                    return (
                      <div key={item.label}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-medium flex items-center gap-1.5">
                            <item.icon className="w-3.5 h-3.5" />
                            {item.label}
                          </span>
                          <span className="text-sm font-semibold">{item.value}{!String(item.value).includes('%') && '%'}</span>
                        </div>
                        <div className="h-2.5 bg-muted rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${item.color} transition-all duration-700`} style={{ width: `${Math.min(numVal, 100)}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-6 space-y-3">
                  <h4 className="text-sm font-semibold flex items-center gap-2">
                    <HiOutlineBuildingOffice className="w-4 h-4" />
                    Competitive Gaps ({gaps.length})
                  </h4>
                  {gaps.length === 0 ? (
                    <p className="text-xs text-muted-foreground">No competitive gaps identified</p>
                  ) : gaps.map((gap, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-secondary/40 border border-border/50">
                      <p className="text-xs font-semibold">{gap?.competitor ?? 'N/A'}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{gap?.gap_description ?? ''}</p>
                      <p className="text-xs text-primary mt-0.5">{gap?.opportunity ?? ''}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="space-y-4">
              <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <HiOutlineUserGroup className="w-4 h-4 text-primary" />
                    High-Value Candidates ({candidates.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[160px] pr-2">
                    {candidates.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No candidates identified</p>
                    ) : (
                      <div className="space-y-2">
                        {candidates.map((c, idx) => (
                          <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-secondary/40 border border-border/50">
                            <Checkbox checked={selectedCandidates.includes(c?.respondent_id ?? String(idx))} onCheckedChange={() => toggleCandidate(c?.respondent_id ?? String(idx))} className="mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{c?.name ?? 'Unknown'}</p>
                              <p className="text-xs text-muted-foreground truncate">{c?.email ?? ''}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">{c?.reason ?? ''}</p>
                            </div>
                            <Badge variant="secondary" className="text-[10px] shrink-0">{c?.score ?? '0'}</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>

              <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <HiOutlineLightBulb className="w-4 h-4 text-accent" />
                    Recommendations ({recommendations.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[140px] pr-2">
                    {recommendations.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">No recommendations yet</p>
                    ) : (
                      <div className="space-y-2">
                        {recommendations.map((rec, idx) => (
                          <div key={idx} className="p-2.5 rounded-lg bg-secondary/40 border border-border/50">
                            <div className="flex items-center justify-between mb-0.5">
                              <span className="text-xs font-semibold">{rec?.title ?? ''}</span>
                              <PriorityBadge priority={rec?.priority ?? 'Low'} />
                            </div>
                            <p className="text-xs text-muted-foreground">{rec?.description ?? ''}</p>
                            {rec?.category && <Badge variant="outline" className="text-[10px] mt-1">{rec.category}</Badge>}
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="flex justify-center">
            <Button variant="outline" onClick={handleAnalyze} disabled={loading}>
              {loading ? <FiLoader className="w-4 h-4 mr-2 animate-spin" /> : <HiOutlineChartBar className="w-4 h-4 mr-2" />}
              Re-Analyze
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
