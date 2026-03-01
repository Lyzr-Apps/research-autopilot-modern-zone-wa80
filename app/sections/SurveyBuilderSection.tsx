'use client'

import React, { useState } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { HiOutlinePencilSquare, HiOutlineSparkles, HiOutlineDocumentText, HiOutlineClock, HiOutlineUserGroup } from 'react-icons/hi2'
import { FiLoader, FiCheck, FiEdit3, FiTrash2, FiAlertCircle } from 'react-icons/fi'

const AGENT_ID = '69a41179e81551a70aafadc4'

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

interface SurveyBuilderSectionProps {
  surveyData: SurveyData | null
  onSurveyGenerated: (data: SurveyData) => void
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

function SkeletonLoader() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-6 bg-muted rounded-lg w-3/4" />
      <div className="h-4 bg-muted rounded-lg w-full" />
      <div className="space-y-3 mt-6">
        {[1, 2, 3, 4, 5].map(i => (
          <div key={i} className="p-4 rounded-xl bg-muted/60">
            <div className="h-4 bg-muted rounded w-5/6 mb-2" />
            <div className="h-3 bg-muted rounded w-1/3" />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function SurveyBuilderSection({ surveyData, onSurveyGenerated, onSetActiveAgent }: SurveyBuilderSectionProps) {
  const [researchGoal, setResearchGoal] = useState('')
  const [targetPersona, setTargetPersona] = useState('')
  const [topicTags, setTopicTags] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [editingIdx, setEditingIdx] = useState<number | null>(null)
  const [editText, setEditText] = useState('')

  const handleGenerate = async () => {
    if (!researchGoal.trim()) {
      setError('Please enter a research goal')
      return
    }
    setLoading(true)
    setError(null)
    onSetActiveAgent(AGENT_ID)
    try {
      const message = `Create a user research survey with the following details:
Research Goal: ${researchGoal}
Target Persona: ${targetPersona || 'General users'}
Topics: ${topicTags || 'General'}
Please generate a comprehensive survey with 6-8 questions.`
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResponse(result)
        if (parsed) {
          onSurveyGenerated({
            survey_title: parsed?.survey_title ?? 'Untitled Survey',
            research_goal: parsed?.research_goal ?? researchGoal,
            target_persona: parsed?.target_persona ?? targetPersona,
            questions: Array.isArray(parsed?.questions) ? parsed.questions : [],
            suggested_intro: parsed?.suggested_intro ?? '',
            estimated_duration: parsed?.estimated_duration ?? '',
          })
        } else {
          setError('Could not parse survey response. Please try again.')
        }
      } else {
        setError(result?.error ?? 'Failed to generate survey. Please try again.')
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setLoading(false)
      onSetActiveAgent(null)
    }
  }

  const handleEditQuestion = (idx: number) => {
    if (!surveyData) return
    const questions = [...surveyData.questions]
    questions[idx] = { ...questions[idx], question_text: editText }
    onSurveyGenerated({ ...surveyData, questions })
    setEditingIdx(null)
    setEditText('')
  }

  const handleDeleteQuestion = (idx: number) => {
    if (!surveyData) return
    const questions = surveyData.questions.filter((_, i) => i !== idx)
    onSurveyGenerated({ ...surveyData, questions })
  }

  const questions = Array.isArray(surveyData?.questions) ? surveyData.questions : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Survey Builder</h1>
        <p className="text-sm text-muted-foreground mt-1">Define your research goals and let AI generate targeted questions</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <HiOutlinePencilSquare className="w-4 h-4 text-primary" />
                Research Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="goal" className="text-sm font-medium">Research Goal *</Label>
                <Textarea id="goal" placeholder="e.g., Understand why users abandon the checkout flow on mobile" value={researchGoal} onChange={(e) => setResearchGoal(e.target.value)} rows={3} className="mt-1.5 bg-white/50" />
              </div>
              <div>
                <Label htmlFor="persona" className="text-sm font-medium">Target Persona</Label>
                <Input id="persona" placeholder="e.g., Mobile-first shoppers, age 25-40" value={targetPersona} onChange={(e) => setTargetPersona(e.target.value)} className="mt-1.5 bg-white/50" />
              </div>
              <div>
                <Label htmlFor="tags" className="text-sm font-medium">Topic Tags</Label>
                <Input id="tags" placeholder="e.g., UX, checkout, mobile, payment" value={topicTags} onChange={(e) => setTopicTags(e.target.value)} className="mt-1.5 bg-white/50" />
              </div>
              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <Button onClick={handleGenerate} disabled={loading || !researchGoal.trim()} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
                {loading ? (
                  <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Generating Survey...</>
                ) : (
                  <><HiOutlineSparkles className="w-4 h-4 mr-2" /> Generate Survey</>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <HiOutlineDocumentText className="w-4 h-4 text-primary" />
                Survey Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? (
                <SkeletonLoader />
              ) : !surveyData ? (
                <div className="py-12 text-center">
                  <HiOutlineDocumentText className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                  <p className="text-muted-foreground font-medium">No survey generated yet</p>
                  <p className="text-sm text-muted-foreground mt-1">Fill in your research goals and click Generate</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg">{surveyData.survey_title}</h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {surveyData.target_persona && (
                        <Badge variant="secondary" className="text-xs">
                          <HiOutlineUserGroup className="w-3 h-3 mr-1" />
                          {surveyData.target_persona}
                        </Badge>
                      )}
                      {surveyData.estimated_duration && (
                        <Badge variant="secondary" className="text-xs">
                          <HiOutlineClock className="w-3 h-3 mr-1" />
                          {surveyData.estimated_duration}
                        </Badge>
                      )}
                    </div>
                  </div>
                  {surveyData.suggested_intro && (
                    <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                      <p className="text-sm text-muted-foreground italic">{surveyData.suggested_intro}</p>
                    </div>
                  )}
                  <div className="space-y-3">
                    {questions.map((q, idx) => (
                      <div key={q?.id ?? idx} className="p-3.5 rounded-xl bg-secondary/40 border border-border/50 group">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-xs font-bold text-primary">Q{idx + 1}</span>
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0">{q?.question_type ?? 'text'}</Badge>
                              {q?.category && <Badge variant="outline" className="text-[10px] px-1.5 py-0">{q.category}</Badge>}
                            </div>
                            {editingIdx === idx ? (
                              <div className="flex gap-2 mt-1">
                                <Input value={editText} onChange={(e) => setEditText(e.target.value)} className="text-sm bg-white/80" />
                                <Button size="sm" onClick={() => handleEditQuestion(idx)}><FiCheck className="w-3.5 h-3.5" /></Button>
                              </div>
                            ) : (
                              <p className="text-sm text-foreground">{q?.question_text ?? ''}</p>
                            )}
                          </div>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setEditingIdx(idx); setEditText(q?.question_text ?? '') }} className="p-1.5 rounded-md hover:bg-white/60 text-muted-foreground hover:text-foreground transition-colors">
                              <FiEdit3 className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => handleDeleteQuestion(idx)} className="p-1.5 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors">
                              <FiTrash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground text-center">{questions.length} questions generated</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
