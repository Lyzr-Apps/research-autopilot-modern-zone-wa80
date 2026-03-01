'use client'

import React, { useState, useCallback } from 'react'
import { HiOutlineHome, HiOutlineChartBar, HiOutlineEnvelope, HiOutlineCodeBracketSquare } from 'react-icons/hi2'
import { FiActivity } from 'react-icons/fi'
import { RiSurveyLine } from 'react-icons/ri'

import DashboardSection from './sections/DashboardSection'
import SurveyBuilderSection from './sections/SurveyBuilderSection'
import AnalysisDashboardSection from './sections/AnalysisDashboardSection'
import InterviewSchedulerSection from './sections/InterviewSchedulerSection'
import BacklogSyncSection from './sections/BacklogSyncSection'

// --- Agent IDs ---
const AGENTS = [
  { id: '69a41179e81551a70aafadc4', name: 'Survey Conductor', purpose: 'Generates research survey questions' },
  { id: '69a4117a38cb68dd8f2cce45', name: 'Insight Analyzer', purpose: 'Analyzes feedback for insights' },
  { id: '69a41196e44b8874d1582862', name: 'Interview Scheduler', purpose: 'Drafts and sends email invites' },
  { id: '69a41197996facda7ae1a889', name: 'Backlog Sync', purpose: 'Creates GitHub issues from insights' },
]

// --- Interfaces ---
interface SurveyQuestion {
  id: string
  question_text: string
  question_type: string
  category: string
}

interface SurveyData {
  survey_title: string
  research_goal: string
  target_persona: string
  questions: SurveyQuestion[]
  suggested_intro: string
  estimated_duration: string
}

interface Candidate {
  respondent_id: string
  name: string
  email: string
  reason: string
  score: string
}

interface InsightData {
  summary: { total_responses: string; avg_sentiment_score: string; top_pain_point: string }
  pain_points: { cluster_name: string; description: string; frequency: string; severity: string; sample_quotes: string[] }[]
  sentiment_breakdown: { positive: string; negative: string; neutral: string }
  competitive_gaps: { competitor: string; gap_description: string; opportunity: string }[]
  high_value_candidates: Candidate[]
  recommendations: { title: string; description: string; priority: string; category: string }[]
}

interface EmailDraft {
  recipient_name: string
  recipient_email: string
  subject: string
  body: string
  status: string
  approved?: boolean
}

interface BacklogIssue {
  title: string
  description: string
  labels: string[]
  priority: string
  source_insight: string
  status: string
}

// --- Error Boundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Nav Items ---
const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: HiOutlineHome },
  { key: 'survey', label: 'Survey Builder', icon: RiSurveyLine },
  { key: 'analysis', label: 'Analysis', icon: HiOutlineChartBar },
  { key: 'interviews', label: 'Interviews', icon: HiOutlineEnvelope },
  { key: 'backlog', label: 'Backlog', icon: HiOutlineCodeBracketSquare },
]

// --- Main Page ---
export default function Page() {
  const [activeScreen, setActiveScreen] = useState('dashboard')
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Shared state across sections
  const [surveyData, setSurveyData] = useState<SurveyData | null>(null)
  const [insightData, setInsightData] = useState<InsightData | null>(null)
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([])
  const [emailDrafts, setEmailDrafts] = useState<EmailDraft[]>([])
  const [backlogIssues, setBacklogIssues] = useState<BacklogIssue[]>([])

  const handleNavigate = useCallback((screen: string) => {
    setActiveScreen(screen)
  }, [])

  const handleSetActiveAgent = useCallback((id: string | null) => {
    setActiveAgentId(id)
  }, [])

  const surveyContext = surveyData
    ? `Survey: ${surveyData.survey_title}\nGoal: ${surveyData.research_goal}\nPersona: ${surveyData.target_persona}\nQuestions:\n${Array.isArray(surveyData.questions) ? surveyData.questions.map(q => `- ${q?.question_text ?? ''}`).join('\n') : ''}`
    : ''

  const allCandidates: Candidate[] = Array.isArray(insightData?.high_value_candidates) ? insightData.high_value_candidates : []

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-[hsl(160,40%,94%)] via-[hsl(180,35%,93%)] to-[hsl(140,40%,94%)]">
        <div className="flex h-screen">
          {/* Sidebar */}
          <aside className="w-64 flex-shrink-0 bg-white/75 backdrop-blur-[16px] border-r border-white/[0.18] flex flex-col">
            <div className="p-5 border-b border-border/50">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-primary flex items-center justify-center">
                  <RiSurveyLine className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-foreground tracking-tight">ResearchPilot</h1>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">AI Research Assistant</p>
                </div>
              </div>
            </div>

            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map(item => {
                const isActive = activeScreen === item.key
                return (
                  <button key={item.key} onClick={() => setActiveScreen(item.key)} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground/70 hover:bg-secondary/60 hover:text-foreground'}`}>
                    <item.icon className="w-[18px] h-[18px]" />
                    {item.label}
                  </button>
                )
              })}
            </nav>

            {/* Agent Status Panel */}
            <div className="p-3 border-t border-border/50">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-2 px-2">AI Agents</p>
              <div className="space-y-1.5">
                {AGENTS.map(agent => (
                  <div key={agent.id} className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs">
                    <div className={`h-2 w-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground/80 truncate">{agent.name}</p>
                    </div>
                    {activeAgentId === agent.id && (
                      <FiActivity className="w-3 h-3 text-amber-500 animate-pulse flex-shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto">
            <div className="p-6 max-w-[1200px] mx-auto">
              {activeScreen === 'dashboard' && (
                <DashboardSection onNavigate={handleNavigate} showSample={showSample} onToggleSample={setShowSample} />
              )}
              {activeScreen === 'survey' && (
                <SurveyBuilderSection surveyData={surveyData} onSurveyGenerated={setSurveyData} onSetActiveAgent={handleSetActiveAgent} />
              )}
              {activeScreen === 'analysis' && (
                <AnalysisDashboardSection insightData={insightData} onInsightGenerated={setInsightData} selectedCandidates={selectedCandidates} onSelectCandidates={setSelectedCandidates} onNavigate={handleNavigate} onSetActiveAgent={handleSetActiveAgent} surveyContext={surveyContext} />
              )}
              {activeScreen === 'interviews' && (
                <InterviewSchedulerSection drafts={emailDrafts} onDraftsGenerated={setEmailDrafts} candidates={allCandidates} selectedCandidateIds={selectedCandidates} onSetActiveAgent={handleSetActiveAgent} />
              )}
              {activeScreen === 'backlog' && (
                <BacklogSyncSection issues={backlogIssues} onIssuesGenerated={setBacklogIssues} insightData={insightData ? { pain_points: insightData.pain_points, recommendations: insightData.recommendations } : null} onSetActiveAgent={handleSetActiveAgent} />
              )}
            </div>
          </main>
        </div>
      </div>
    </ErrorBoundary>
  )
}
