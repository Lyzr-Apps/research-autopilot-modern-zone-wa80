'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { HiOutlineCodeBracketSquare, HiOutlineCheckCircle, HiOutlineArrowUpTray, HiOutlineTag } from 'react-icons/hi2'
import { FiLoader, FiAlertCircle, FiEdit3, FiCheck, FiGitPullRequest, FiExternalLink } from 'react-icons/fi'

const AGENT_ID = '69a41197996facda7ae1a889'

interface BacklogIssue {
  title: string
  description: string
  labels: string[]
  priority: string
  source_insight: string
  status: string
}

interface InsightData {
  pain_points: { cluster_name: string; description: string; frequency: string; severity: string; sample_quotes: string[] }[]
  recommendations: { title: string; description: string; priority: string; category: string }[]
}

interface BacklogSyncSectionProps {
  issues: BacklogIssue[]
  onIssuesGenerated: (issues: BacklogIssue[]) => void
  insightData: InsightData | null
  onSetActiveAgent: (id: string | null) => void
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

function PriorityBadge({ priority }: { priority: string }) {
  const p = (priority ?? '').toLowerCase()
  const colors = p.includes('high') || p.includes('critical')
    ? 'bg-red-100 text-red-700 border-red-200'
    : p.includes('medium')
    ? 'bg-amber-100 text-amber-700 border-amber-200'
    : 'bg-green-100 text-green-700 border-green-200'
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium border ${colors}`}>{priority}</span>
}

export default function BacklogSyncSection({ issues, onIssuesGenerated, insightData, onSetActiveAgent }: BacklogSyncSectionProps) {
  const [repoName, setRepoName] = useState('')
  const [loading, setLoading] = useState(false)
  const [pushing, setPushing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pushResult, setPushResult] = useState<string | null>(null)
  const [editIdx, setEditIdx] = useState<number | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editLabels, setEditLabels] = useState('')
  const [editDesc, setEditDesc] = useState('')

  const painPoints = Array.isArray(insightData?.pain_points) ? insightData.pain_points : []
  const recommendations = Array.isArray(insightData?.recommendations) ? insightData.recommendations : []

  const handleGenerateIssues = async () => {
    if (painPoints.length === 0 && recommendations.length === 0) {
      setError('No insights available. Please run Analysis first.')
      return
    }
    setLoading(true)
    setError(null)
    setPushResult(null)
    onSetActiveAgent(AGENT_ID)
    try {
      const insightSummary = [
        ...painPoints.map(pp => `Pain Point: ${pp?.cluster_name ?? ''} - ${pp?.description ?? ''} (Severity: ${pp?.severity ?? 'N/A'})`),
        ...recommendations.map(r => `Recommendation: ${r?.title ?? ''} - ${r?.description ?? ''} (Priority: ${r?.priority ?? 'N/A'}, Category: ${r?.category ?? ''})`)
      ].join('\n')
      const message = `Based on the following user research insights, generate GitHub issues for product backlog:\n\n${insightSummary}\n\nFor each issue, provide a clear title, description, appropriate labels, priority level, and the source insight it came from.`
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResponse(result)
        const rawIssues = Array.isArray(parsed?.issues) ? parsed.issues : []
        onIssuesGenerated(rawIssues.map((iss: any) => ({
          title: iss?.title ?? '',
          description: iss?.description ?? '',
          labels: Array.isArray(iss?.labels) ? iss.labels : [],
          priority: iss?.priority ?? 'Medium',
          source_insight: iss?.source_insight ?? '',
          status: iss?.status ?? 'draft',
        })))
      } else {
        setError(result?.error ?? 'Failed to generate issues.')
      }
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      onSetActiveAgent(null)
    }
  }

  const handlePushToGitHub = async () => {
    if (!repoName.trim()) {
      setError('Please enter a repository name (owner/repo format)')
      return
    }
    if (issues.length === 0) {
      setError('No issues to push. Generate issues first.')
      return
    }
    setPushing(true)
    setError(null)
    setPushResult(null)
    onSetActiveAgent(AGENT_ID)
    try {
      const issueDetails = issues.map(iss =>
        `Create issue titled "${iss.title}" with description: "${iss.description}" and labels: ${Array.isArray(iss.labels) ? iss.labels.join(', ') : ''}`
      ).join('\n\n')
      const message = `Push the following issues to GitHub repository "${repoName}":\n\n${issueDetails}`
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        setPushResult(`Successfully pushed ${issues.length} issue(s) to ${repoName}!`)
        const updated = issues.map(iss => ({ ...iss, status: 'pushed' }))
        onIssuesGenerated(updated)
      } else {
        setError(result?.error ?? 'Failed to push issues to GitHub.')
      }
    } catch {
      setError('An unexpected error occurred while pushing.')
    } finally {
      setPushing(false)
      onSetActiveAgent(null)
    }
  }

  const saveEdit = (idx: number) => {
    const updated = [...issues]
    updated[idx] = {
      ...updated[idx],
      title: editTitle,
      description: editDesc,
      labels: editLabels.split(',').map(l => l.trim()).filter(Boolean),
    }
    onIssuesGenerated(updated)
    setEditIdx(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Backlog Sync</h1>
          <p className="text-sm text-muted-foreground mt-1">Convert research insights into GitHub issues</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <HiOutlineCodeBracketSquare className="w-4 h-4 text-primary" />
                Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Repository *</Label>
                <Input value={repoName} onChange={(e) => setRepoName(e.target.value)} placeholder="owner/repo" className="mt-1.5 bg-white/50" />
                <p className="text-xs text-muted-foreground mt-1">Format: owner/repository-name</p>
              </div>
              <div className="p-3 rounded-lg bg-secondary/40 border border-border/50">
                <p className="text-xs font-medium">Available Insights</p>
                <p className="text-xs text-muted-foreground mt-0.5">{painPoints.length} pain points, {recommendations.length} recommendations</p>
              </div>
              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{error}</span>
                </div>
              )}
              <Button onClick={handleGenerateIssues} disabled={loading || (painPoints.length === 0 && recommendations.length === 0)} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                {loading ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Generating...</> : <><FiGitPullRequest className="w-4 h-4 mr-2" /> Generate Issues</>}
              </Button>
              {issues.length > 0 && (
                <Button onClick={handlePushToGitHub} disabled={pushing || !repoName.trim()} variant="outline" className="w-full">
                  {pushing ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Pushing...</> : <><HiOutlineArrowUpTray className="w-4 h-4 mr-2" /> Push to GitHub ({issues.length})</>}
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {pushResult && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10 text-primary text-sm font-medium mb-4">
              <HiOutlineCheckCircle className="w-5 h-5" /><span>{pushResult}</span>
            </div>
          )}

          {loading && (
            <div className="space-y-3 animate-pulse">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="h-28 bg-muted rounded-xl" />
              ))}
            </div>
          )}

          {issues.length === 0 && !loading ? (
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
              <CardContent className="py-16 text-center">
                <FiGitPullRequest className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground font-medium">No issues generated yet</p>
                <p className="text-sm text-muted-foreground mt-1">Run Analysis first, then generate GitHub issues from insights</p>
              </CardContent>
            </Card>
          ) : !loading && (
            <ScrollArea className="h-[calc(100vh-220px)]">
              <div className="space-y-3 pr-2">
                {issues.map((issue, idx) => (
                  <Card key={idx} className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
                    <CardContent className="p-4">
                      {editIdx === idx ? (
                        <div className="space-y-3">
                          <div>
                            <Label className="text-xs">Title</Label>
                            <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="mt-1 text-sm bg-white/50" />
                          </div>
                          <div>
                            <Label className="text-xs">Description</Label>
                            <Textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={3} className="mt-1 text-sm bg-white/50" />
                          </div>
                          <div>
                            <Label className="text-xs">Labels (comma-separated)</Label>
                            <Input value={editLabels} onChange={(e) => setEditLabels(e.target.value)} className="mt-1 text-sm bg-white/50" placeholder="bug, ux, high-priority" />
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => saveEdit(idx)}><FiCheck className="w-3.5 h-3.5 mr-1" /> Save</Button>
                            <Button size="sm" variant="outline" onClick={() => setEditIdx(null)}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className="text-sm font-semibold">{issue.title || 'Untitled Issue'}</h3>
                                <PriorityBadge priority={issue.priority} />
                                {issue.status === 'pushed' && (
                                  <Badge className="text-[10px] bg-primary/10 text-primary border-primary/20">Pushed</Badge>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground line-clamp-2">{issue.description}</p>
                              <div className="flex flex-wrap gap-1.5 mt-2">
                                {Array.isArray(issue.labels) && issue.labels.map((label, li) => (
                                  <Badge key={li} variant="outline" className="text-[10px]">
                                    <HiOutlineTag className="w-2.5 h-2.5 mr-0.5" />{label}
                                  </Badge>
                                ))}
                              </div>
                              {issue.source_insight && (
                                <p className="text-xs text-muted-foreground mt-2 italic">Source: {issue.source_insight}</p>
                              )}
                            </div>
                            {issue.status !== 'pushed' && (
                              <button onClick={() => { setEditIdx(idx); setEditTitle(issue.title); setEditDesc(issue.description); setEditLabels(Array.isArray(issue.labels) ? issue.labels.join(', ') : '') }} className="p-1.5 rounded-md hover:bg-secondary/60 text-muted-foreground hover:text-foreground transition-colors shrink-0">
                                <FiEdit3 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </div>
    </div>
  )
}
