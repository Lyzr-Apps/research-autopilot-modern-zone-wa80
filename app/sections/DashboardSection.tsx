'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { HiOutlineClipboardDocumentList, HiOutlineChartBar, HiOutlinePlusCircle, HiOutlineClock, HiOutlineUsers, HiOutlineDocumentText } from 'react-icons/hi2'
import { FiActivity, FiTrendingUp } from 'react-icons/fi'

interface Project {
  id: string
  name: string
  status: 'Active' | 'Analyzing' | 'Complete'
  responses: number
  created: string
  goal: string
}

interface DashboardSectionProps {
  onNavigate: (screen: string) => void
  showSample: boolean
  onToggleSample: (val: boolean) => void
}

const SAMPLE_PROJECTS: Project[] = [
  { id: 'p1', name: 'Mobile Checkout UX Study', status: 'Active', responses: 47, created: '2026-02-24', goal: 'Understand friction in mobile checkout flow' },
  { id: 'p2', name: 'Feature Priority Survey Q1', status: 'Analyzing', responses: 132, created: '2026-02-15', goal: 'Identify top 5 features users want next quarter' },
  { id: 'p3', name: 'Onboarding Drop-off Research', status: 'Complete', responses: 89, created: '2026-01-28', goal: 'Reduce onboarding abandonment from 35% to 20%' },
]

const SAMPLE_ACTIVITY = [
  { id: 'a1', text: 'Survey "Mobile Checkout UX Study" received 12 new responses', time: '2 hours ago', icon: 'survey' },
  { id: 'a2', text: 'Insight analysis completed for "Feature Priority Survey Q1"', time: '5 hours ago', icon: 'analysis' },
  { id: 'a3', text: '3 interview invites sent for "Onboarding Drop-off Research"', time: '1 day ago', icon: 'interview' },
  { id: 'a4', text: '5 issues pushed to GitHub backlog from latest insights', time: '2 days ago', icon: 'backlog' },
]

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    Active: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    Analyzing: 'bg-amber-100 text-amber-700 border-amber-200',
    Complete: 'bg-blue-100 text-blue-700 border-blue-200',
  }
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${colors[status] ?? 'bg-gray-100 text-gray-700 border-gray-200'}`}>
      {status}
    </span>
  )
}

export default function DashboardSection({ onNavigate, showSample, onToggleSample }: DashboardSectionProps) {
  const projects = showSample ? SAMPLE_PROJECTS : []
  const activity = showSample ? SAMPLE_ACTIVITY : []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Overview of your research projects</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium">Sample Data</span>
            <Switch checked={showSample} onCheckedChange={onToggleSample} />
          </div>
          <Button onClick={() => onNavigate('survey')} className="bg-primary text-primary-foreground hover:bg-primary/90">
            <HiOutlinePlusCircle className="w-4 h-4 mr-2" />
            New Research
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Projects</p>
                <p className="text-2xl font-bold mt-1">{projects.length}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <HiOutlineClipboardDocumentList className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Responses</p>
                <p className="text-2xl font-bold mt-1">{projects.reduce((s, p) => s + p.responses, 0)}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <HiOutlineUsers className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm">
          <CardContent className="pt-5 pb-4 px-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Active Surveys</p>
                <p className="text-2xl font-bold mt-1">{projects.filter(p => p.status === 'Active').length}</p>
              </div>
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FiTrendingUp className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-semibold">Research Projects</h2>
          {projects.length === 0 ? (
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
              <CardContent className="py-12 text-center">
                <HiOutlineDocumentText className="w-12 h-12 mx-auto text-muted-foreground/40 mb-3" />
                <p className="text-muted-foreground font-medium">No research projects yet</p>
                <p className="text-sm text-muted-foreground mt-1">Click "New Research" to create your first survey</p>
                <Button onClick={() => onNavigate('survey')} variant="outline" className="mt-4">
                  <HiOutlinePlusCircle className="w-4 h-4 mr-2" />
                  Create Survey
                </Button>
              </CardContent>
            </Card>
          ) : (
            projects.map(project => (
              <Card key={project.id} className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18] shadow-sm hover:shadow-md transition-all duration-200">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold text-foreground">{project.name}</h3>
                        <StatusBadge status={project.status} />
                      </div>
                      <p className="text-sm text-muted-foreground mt-1.5">{project.goal}</p>
                      <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <HiOutlineUsers className="w-3.5 h-3.5" />
                          {project.responses} responses
                        </span>
                        <span className="flex items-center gap-1">
                          <HiOutlineClock className="w-3.5 h-3.5" />
                          {project.created}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2 ml-4">
                      {project.status === 'Active' && (
                        <Button size="sm" variant="outline" onClick={() => onNavigate('analysis')} className="text-xs">
                          <HiOutlineChartBar className="w-3.5 h-3.5 mr-1" />
                          Analyze
                        </Button>
                      )}
                      {project.status === 'Analyzing' && (
                        <Button size="sm" variant="outline" onClick={() => onNavigate('analysis')} className="text-xs">
                          <FiActivity className="w-3.5 h-3.5 mr-1" />
                          View Insights
                        </Button>
                      )}
                      {project.status === 'Complete' && (
                        <Button size="sm" variant="outline" onClick={() => onNavigate('backlog')} className="text-xs">
                          Push to Backlog
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Recent Activity</h2>
          {activity.length === 0 ? (
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
              <CardContent className="py-8 text-center">
                <FiActivity className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">No activity yet</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-white/75 backdrop-blur-[16px] border border-white/[0.18]">
              <CardContent className="p-4 space-y-3">
                {activity.map(item => (
                  <div key={item.id} className="flex gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors">
                    <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <FiActivity className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm text-foreground leading-snug">{item.text}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.time}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
