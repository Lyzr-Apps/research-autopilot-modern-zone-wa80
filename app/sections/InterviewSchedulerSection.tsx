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
import { Switch } from '@/components/ui/switch'
import { HiOutlineEnvelope, HiOutlinePaperAirplane, HiOutlineCheckCircle, HiOutlineXCircle } from 'react-icons/hi2'
import { FiLoader, FiAlertCircle, FiChevronDown, FiChevronUp, FiEdit3 } from 'react-icons/fi'

const AGENT_ID = '69a41196e44b8874d1582862'

interface EmailDraft {
  recipient_name: string
  recipient_email: string
  subject: string
  body: string
  status: string
  approved?: boolean
}

interface Candidate {
  respondent_id: string
  name: string
  email: string
  reason: string
  score: string
}

interface InterviewSchedulerSectionProps {
  drafts: EmailDraft[]
  onDraftsGenerated: (drafts: EmailDraft[]) => void
  candidates: Candidate[]
  selectedCandidateIds: string[]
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

function SkeletonDrafts() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3].map(i => (
        <div key={i} className="h-24 bg-muted rounded-xl" />
      ))}
    </div>
  )
}

export default function InterviewSchedulerSection({
  drafts, onDraftsGenerated, candidates, selectedCandidateIds, onSetActiveAgent,
}: InterviewSchedulerSectionProps) {
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sendResult, setSendResult] = useState<string | null>(null)
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null)
  const [editIdx, setEditIdx] = useState<number | null>(null)
  const [editSubject, setEditSubject] = useState('')
  const [editBody, setEditBody] = useState('')

  const [manualEmail, setManualEmail] = useState('')
  const [manualName, setManualName] = useState('')

  const selectedCandidates = Array.isArray(candidates)
    ? candidates.filter(c => selectedCandidateIds.includes(c?.respondent_id ?? ''))
    : []

  const handleDraftInvites = async () => {
    const recipientList = selectedCandidates.length > 0
      ? selectedCandidates.map(c => `${c?.name ?? 'User'} (${c?.email ?? 'no-email'})`).join(', ')
      : manualEmail
        ? `${manualName || 'User'} (${manualEmail})`
        : ''

    if (!recipientList) {
      setError('Please select candidates from Analysis or add a recipient manually')
      return
    }

    setLoading(true)
    setError(null)
    setSendResult(null)
    onSetActiveAgent(AGENT_ID)
    try {
      const message = `Draft user research interview invitation emails for the following candidates: ${recipientList}. Create personalized email drafts with subject lines and professional body text inviting them to a 30-minute user research interview.`
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        const parsed = parseAgentResponse(result)
        const rawDrafts = Array.isArray(parsed?.drafts) ? parsed.drafts : []
        onDraftsGenerated(rawDrafts.map((d: any) => ({
          recipient_name: d?.recipient_name ?? '',
          recipient_email: d?.recipient_email ?? '',
          subject: d?.subject ?? '',
          body: d?.body ?? '',
          status: d?.status ?? 'draft',
          approved: false,
        })))
      } else {
        setError(result?.error ?? 'Failed to generate drafts.')
      }
    } catch {
      setError('An unexpected error occurred.')
    } finally {
      setLoading(false)
      onSetActiveAgent(null)
    }
  }

  const handleSendApproved = async () => {
    const approved = drafts.filter(d => d.approved)
    if (approved.length === 0) {
      setError('Please approve at least one email draft before sending')
      return
    }
    setSending(true)
    setError(null)
    setSendResult(null)
    onSetActiveAgent(AGENT_ID)
    try {
      const emailDetails = approved.map(d =>
        `Send email to ${d.recipient_email} with subject "${d.subject}" and body: ${d.body}`
      ).join('\n\n')
      const message = `Please send the following approved interview invitation emails via Gmail:\n\n${emailDetails}`
      const result = await callAIAgent(message, AGENT_ID)
      if (result.success) {
        setSendResult(`Successfully sent ${approved.length} interview invitation(s)!`)
        const updated = drafts.map(d => d.approved ? { ...d, status: 'sent' } : d)
        onDraftsGenerated(updated)
      } else {
        setError(result?.error ?? 'Failed to send emails.')
      }
    } catch {
      setError('An unexpected error occurred while sending.')
    } finally {
      setSending(false)
      onSetActiveAgent(null)
    }
  }

  const toggleApproval = (idx: number) => {
    const updated = [...drafts]
    updated[idx] = { ...updated[idx], approved: !updated[idx].approved }
    onDraftsGenerated(updated)
  }

  const saveEdit = (idx: number) => {
    const updated = [...drafts]
    updated[idx] = { ...updated[idx], subject: editSubject, body: editBody }
    onDraftsGenerated(updated)
    setEditIdx(null)
  }

  const approvedCount = drafts.filter(d => d.approved).length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Interview Scheduler</h1>
          <p className="text-sm text-muted-foreground mt-1">Draft and send interview invitations via Gmail</p>
        </div>
        {drafts.length > 0 && approvedCount > 0 && (
          <Button onClick={handleSendApproved} disabled={sending} className="bg-primary text-primary-foreground hover:bg-primary/90">
            {sending ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Sending...</> : <><HiOutlinePaperAirplane className="w-4 h-4 mr-2" /> Send Approved ({approvedCount})</>}
          </Button>
        )}
      </div>

      {drafts.length === 0 && (
        <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <HiOutlineEnvelope className="w-4 h-4 text-primary" />
              Generate Interview Invitations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedCandidates.length > 0 ? (
              <div>
                <Label className="text-sm font-medium">Selected Candidates ({selectedCandidates.length})</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedCandidates.map((c, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs">{c?.name ?? 'Unknown'} - {c?.email ?? ''}</Badge>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">No candidates selected. Add a recipient manually or select candidates from Analysis.</p>
                <div>
                  <Label className="text-sm font-medium">Recipient Name</Label>
                  <Input value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder="Jane Doe" className="mt-1 bg-white/50" />
                </div>
                <div>
                  <Label className="text-sm font-medium">Recipient Email *</Label>
                  <Input type="email" value={manualEmail} onChange={(e) => setManualEmail(e.target.value)} placeholder="jane@example.com" className="mt-1 bg-white/50" />
                </div>
              </div>
            )}
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{error}</span>
              </div>
            )}
            <Button onClick={handleDraftInvites} disabled={loading} className="w-full bg-primary text-primary-foreground hover:bg-primary/90">
              {loading ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Drafting...</> : <><HiOutlineEnvelope className="w-4 h-4 mr-2" /> Draft Invites</>}
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && <SkeletonDrafts />}

      {sendResult && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-primary/10 text-primary text-sm font-medium">
          <HiOutlineCheckCircle className="w-5 h-5" /><span>{sendResult}</span>
        </div>
      )}
      {error && drafts.length > 0 && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
          <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /><span>{error}</span>
        </div>
      )}

      {drafts.length > 0 && !loading && (
        <ScrollArea className="h-[calc(100vh-280px)]">
          <div className="space-y-3 pr-2">
            {drafts.map((draft, idx) => (
              <Card key={idx} className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0" onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)} role="button" tabIndex={0}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold truncate">{draft.recipient_name || 'Unknown'}</span>
                        <Badge variant={draft.status === 'sent' ? 'default' : 'secondary'} className="text-[10px]">{draft.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">{draft.recipient_email}</p>
                      <p className="text-xs text-foreground mt-1 font-medium truncate">{draft.subject}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {draft.status !== 'sent' && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-muted-foreground">{draft.approved ? 'Approved' : 'Pending'}</span>
                          <Switch checked={draft.approved ?? false} onCheckedChange={() => toggleApproval(idx)} />
                        </div>
                      )}
                      <button onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)} className="p-1 rounded-md hover:bg-secondary/60">
                        {expandedIdx === idx ? <FiChevronUp className="w-4 h-4" /> : <FiChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  {expandedIdx === idx && (
                    <div className="mt-3 pt-3 border-t border-border/50">
                      {editIdx === idx ? (
                        <div className="space-y-3">
                          <div>
                            <Label className="text-xs">Subject</Label>
                            <Input value={editSubject} onChange={(e) => setEditSubject(e.target.value)} className="mt-1 text-sm bg-white/50" />
                          </div>
                          <div>
                            <Label className="text-xs">Body</Label>
                            <Textarea value={editBody} onChange={(e) => setEditBody(e.target.value)} rows={6} className="mt-1 text-sm bg-white/50" />
                          </div>
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => saveEdit(idx)}>Save</Button>
                            <Button size="sm" variant="outline" onClick={() => setEditIdx(null)}>Cancel</Button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm text-foreground whitespace-pre-wrap">{draft.body}</p>
                          {draft.status !== 'sent' && (
                            <Button size="sm" variant="outline" className="mt-3" onClick={() => { setEditIdx(idx); setEditSubject(draft.subject); setEditBody(draft.body) }}>
                              <FiEdit3 className="w-3.5 h-3.5 mr-1" /> Edit
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
