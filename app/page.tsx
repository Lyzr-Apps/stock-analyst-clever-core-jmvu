'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { getScheduleLogs, cronToHuman, useScheduler, triggerScheduleNow, pauseSchedule, resumeSchedule } from '@/lib/scheduler'
import type { ExecutionLog } from '@/lib/scheduler'
import parseLLMJson from '@/lib/jsonParser'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { FiTrendingUp, FiTrendingDown, FiAlertTriangle, FiCalendar, FiMail, FiClock, FiPlay, FiPause, FiRefreshCw, FiActivity, FiBarChart2, FiShield, FiZap, FiCheck, FiX, FiInfo, FiSearch, FiChevronDown, FiChevronUp } from 'react-icons/fi'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AGENT_ID = '699acee4818a4b0c3ee82a11'
const SCHEDULE_ID = '699aceeb399dfadeac382d2b'

const THEME_VARS = {
  '--background': '222 47% 6%',
  '--foreground': '210 40% 96%',
  '--card': '222 47% 10%',
  '--card-foreground': '210 40% 96%',
  '--primary': '160 84% 39%',
  '--primary-foreground': '222 47% 6%',
  '--secondary': '217 33% 17%',
  '--secondary-foreground': '210 40% 96%',
  '--muted': '217 33% 17%',
  '--muted-foreground': '215 20% 55%',
  '--accent': '217 33% 17%',
  '--accent-foreground': '210 40% 96%',
  '--destructive': '0 63% 31%',
  '--destructive-foreground': '210 40% 96%',
  '--border': '217 33% 20%',
  '--input': '217 33% 20%',
  '--ring': '160 84% 39%',
} as React.CSSProperties

// ---------------------------------------------------------------------------
// TypeScript Interfaces
// ---------------------------------------------------------------------------

interface PortfolioSummary {
  total_stocks?: string
  overall_trend?: string
  report_date?: string
  market_status?: string
}

interface StockAnalysis {
  ticker?: string
  company_name?: string
  current_price?: string
  daily_change?: string
  volume?: string
  key_news?: string
  outlook?: string
  recommendation?: string
}

interface MarketOverview {
  sp500_trend?: string
  nasdaq_trend?: string
  dow_trend?: string
  sector_highlights?: string
  macro_factors?: string
}

interface RiskAlert {
  ticker?: string
  alert_type?: string
  description?: string
  severity?: string
}

interface UpcomingEvent {
  ticker?: string
  event?: string
  date?: string
  impact?: string
}

interface AnalysisResult {
  portfolio_summary?: PortfolioSummary
  stock_analyses?: StockAnalysis[]
  market_overview?: MarketOverview
  risk_alerts?: RiskAlert[]
  upcoming_events?: UpcomingEvent[]
  actionable_insights?: string
  email_status?: string
  disclaimer?: string
}

interface StatusMessage {
  type: 'success' | 'error' | 'info'
  text: string
}

// ---------------------------------------------------------------------------
// Sample Data
// ---------------------------------------------------------------------------

const SAMPLE_DATA: AnalysisResult = {
  portfolio_summary: {
    total_stocks: '5',
    overall_trend: 'Mixed - 3 gainers, 2 losers. Portfolio up 0.8% overall.',
    report_date: '2026-02-22',
    market_status: 'Market Open',
  },
  stock_analyses: [
    {
      ticker: 'AAPL',
      company_name: 'Apple Inc.',
      current_price: '$198.45',
      daily_change: '+1.2%',
      volume: '52.3M',
      key_news: 'Strong iPhone 17 pre-order numbers reported. Services revenue continues to grow.',
      outlook: 'Bullish short-term with upcoming earnings catalyst.',
      recommendation: 'Hold',
    },
    {
      ticker: 'MSFT',
      company_name: 'Microsoft Corp.',
      current_price: '$425.30',
      daily_change: '+0.8%',
      volume: '28.1M',
      key_news: 'Azure cloud revenue beats estimates. AI integration driving enterprise adoption.',
      outlook: 'Strong fundamentals support continued upward momentum.',
      recommendation: 'Buy',
    },
    {
      ticker: 'GOOGL',
      company_name: 'Alphabet Inc.',
      current_price: '$178.90',
      daily_change: '-0.3%',
      volume: '31.5M',
      key_news: 'Gemini AI search updates rolling out. Advertising revenue slightly below expectations.',
      outlook: 'Neutral near-term, watching ad revenue trends closely.',
      recommendation: 'Hold',
    },
    {
      ticker: 'TSLA',
      company_name: 'Tesla Inc.',
      current_price: '$342.15',
      daily_change: '+2.5%',
      volume: '89.2M',
      key_news: 'Cybertruck deliveries ramping up. New Gigafactory expansion announced in Mexico.',
      outlook: 'Volatile but upward bias on production expansion news.',
      recommendation: 'Watch',
    },
    {
      ticker: 'NVDA',
      company_name: 'NVIDIA Corp.',
      current_price: '$892.40',
      daily_change: '-0.7%',
      volume: '45.6M',
      key_news: 'Next-gen B300 GPU sampling to major cloud providers. Data center demand remains robust.',
      outlook: 'Slight pullback after recent rally; long-term thesis intact.',
      recommendation: 'Buy',
    },
  ],
  market_overview: {
    sp500_trend: 'Up 0.3% - tech sector leading gains',
    nasdaq_trend: 'Up 0.5% - AI stocks continue momentum',
    dow_trend: 'Flat - industrials offsetting financial gains',
    sector_highlights: 'Technology +0.8%, Healthcare -0.3%, Energy +0.2%, Financials +0.1%',
    macro_factors: 'Fed holding rates steady. CPI data in line with expectations. Consumer confidence improving.',
  },
  risk_alerts: [
    {
      ticker: 'TSLA',
      alert_type: 'Volatility',
      description: 'RSI above 70 indicating overbought conditions. Volume declining on recent gains.',
      severity: 'medium',
    },
    {
      ticker: 'NVDA',
      alert_type: 'Concentration Risk',
      description: 'Position exceeds 25% of portfolio value. Consider rebalancing to reduce single-stock risk.',
      severity: 'high',
    },
    {
      ticker: 'GOOGL',
      alert_type: 'Trend Reversal',
      description: 'MACD crossover detected, potential downward momentum shift.',
      severity: 'low',
    },
  ],
  upcoming_events: [
    {
      ticker: 'AAPL',
      event: 'Q1 2026 Earnings Report',
      date: '2026-02-28',
      impact: 'High',
    },
    {
      ticker: 'MSFT',
      event: 'Azure Developer Conference Keynote',
      date: '2026-03-05',
      impact: 'Medium',
    },
    {
      ticker: 'NVDA',
      event: 'GTC 2026 Conference',
      date: '2026-03-15',
      impact: 'High',
    },
    {
      ticker: 'TSLA',
      event: 'Robotaxi Service Launch Update',
      date: '2026-03-10',
      impact: 'High',
    },
  ],
  actionable_insights: 'Consider taking partial profits on TSLA given overbought signals. AAPL earnings approaching - hold current position and watch for post-earnings entry. MSFT showing strong support at $420 level - potential buying opportunity on any dip. NVDA position is large relative to portfolio - consider trimming 5-10% to manage concentration risk.',
  email_status: 'Report successfully sent to investor@example.com',
  disclaimer: 'This analysis is generated by AI and is for informational purposes only. It does not constitute financial advice. Always consult with a qualified financial advisor before making investment decisions.',
}

// ---------------------------------------------------------------------------
// Markdown Renderer
// ---------------------------------------------------------------------------

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-white">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-gray-100">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-gray-100">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-white">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-gray-300">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-gray-300">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-gray-300">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helper: Determine color classes
// ---------------------------------------------------------------------------

function getTrendColor(text?: string): string {
  if (!text) return 'text-gray-400'
  const lower = text.toLowerCase()
  if (lower.includes('up') || lower.includes('bullish') || lower.includes('gain') || lower.includes('+')) return 'text-emerald-400'
  if (lower.includes('down') || lower.includes('bearish') || lower.includes('loss') || lower.includes('-')) return 'text-red-400'
  return 'text-amber-400'
}

function getChangeColor(change?: string): string {
  if (!change) return 'text-gray-400'
  if (change.startsWith('+')) return 'text-emerald-400'
  if (change.startsWith('-')) return 'text-red-400'
  return 'text-gray-400'
}

function getRecommendationStyle(rec?: string): { bg: string; text: string } {
  if (!rec) return { bg: 'bg-gray-700', text: 'text-gray-300' }
  const lower = rec.toLowerCase()
  if (lower.includes('buy')) return { bg: 'bg-emerald-900/60', text: 'text-emerald-300' }
  if (lower.includes('sell')) return { bg: 'bg-red-900/60', text: 'text-red-300' }
  if (lower.includes('hold')) return { bg: 'bg-amber-900/60', text: 'text-amber-300' }
  if (lower.includes('watch')) return { bg: 'bg-blue-900/60', text: 'text-blue-300' }
  return { bg: 'bg-gray-700', text: 'text-gray-300' }
}

function getSeverityStyle(severity?: string): { bg: string; text: string; border: string; icon: string } {
  if (!severity) return { bg: 'bg-gray-800', text: 'text-gray-300', border: 'border-gray-600', icon: 'text-gray-400' }
  const lower = severity.toLowerCase()
  if (lower === 'high') return { bg: 'bg-red-950/40', text: 'text-red-300', border: 'border-red-800/60', icon: 'text-red-400' }
  if (lower === 'medium') return { bg: 'bg-amber-950/40', text: 'text-amber-300', border: 'border-amber-800/60', icon: 'text-amber-400' }
  return { bg: 'bg-emerald-950/40', text: 'text-emerald-300', border: 'border-emerald-800/60', icon: 'text-emerald-400' }
}

function getImpactStyle(impact?: string): { bg: string; text: string } {
  if (!impact) return { bg: 'bg-gray-700', text: 'text-gray-300' }
  const lower = impact.toLowerCase()
  if (lower === 'high') return { bg: 'bg-red-900/50', text: 'text-red-300' }
  if (lower === 'medium') return { bg: 'bg-amber-900/50', text: 'text-amber-300' }
  return { bg: 'bg-emerald-900/50', text: 'text-emerald-300' }
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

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
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-gray-200">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-gray-400 mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-emerald-600 text-white rounded-md text-sm hover:bg-emerald-700 transition-colors"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Sub-components (inline, not exported)
// ---------------------------------------------------------------------------

function StatusBanner({ message, onDismiss }: { message: StatusMessage | null; onDismiss: () => void }) {
  if (!message) return null
  const colors = {
    success: 'bg-emerald-900/60 border-emerald-700/60 text-emerald-200',
    error: 'bg-red-900/60 border-red-700/60 text-red-200',
    info: 'bg-blue-900/60 border-blue-700/60 text-blue-200',
  }
  const icons = {
    success: <FiCheck className="w-4 h-4 flex-shrink-0" />,
    error: <FiX className="w-4 h-4 flex-shrink-0" />,
    info: <FiInfo className="w-4 h-4 flex-shrink-0" />,
  }
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${colors[message.type]} transition-all`}>
      {icons[message.type]}
      <span className="text-sm flex-1">{message.text}</span>
      <button onClick={onDismiss} className="text-current opacity-60 hover:opacity-100 transition-opacity">
        <FiX className="w-4 h-4" />
      </button>
    </div>
  )
}

function PortfolioSummaryCard({ summary }: { summary?: PortfolioSummary }) {
  if (!summary) return null
  const trendColor = getTrendColor(summary.overall_trend)
  return (
    <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FiBarChart2 className="w-5 h-5 text-emerald-400" />
            <CardTitle className="text-lg text-white">Portfolio Summary</CardTitle>
          </div>
          {summary.market_status && (
            <Badge className="bg-emerald-900/60 text-emerald-300 border-emerald-700/60 text-xs">{summary.market_status}</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Stocks Tracked</p>
            <p className="text-2xl font-bold text-white mt-1">{summary.total_stocks ?? '--'}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wide">Report Date</p>
            <p className="text-sm text-gray-300 mt-1">{summary.report_date ?? '--'}</p>
          </div>
        </div>
        <div className="pt-2 border-t border-slate-700/40">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Overall Trend</p>
          <p className={`text-sm font-medium ${trendColor}`}>{summary.overall_trend ?? 'No trend data'}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function StockCard({ stock }: { stock: StockAnalysis }) {
  const changeColor = getChangeColor(stock.daily_change)
  const recStyle = getRecommendationStyle(stock.recommendation)
  const isPositive = stock.daily_change?.startsWith('+')

  return (
    <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg hover:border-slate-600/80 transition-all duration-200">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl text-white font-bold tracking-wide">{stock.ticker ?? 'N/A'}</CardTitle>
            <CardDescription className="text-gray-400 text-xs mt-0.5">{stock.company_name ?? ''}</CardDescription>
          </div>
          <Badge className={`${recStyle.bg} ${recStyle.text} border-0 text-xs font-semibold`}>
            {stock.recommendation ?? 'N/A'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-2xl font-bold text-white">{stock.current_price ?? '--'}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {isPositive ? <FiTrendingUp className={`w-4 h-4 ${changeColor}`} /> : <FiTrendingDown className={`w-4 h-4 ${changeColor}`} />}
            <span className={`text-sm font-semibold ${changeColor}`}>{stock.daily_change ?? '--'}</span>
          </div>
        </div>
        <div className="text-xs text-gray-500">
          Volume: <span className="text-gray-300">{stock.volume ?? '--'}</span>
        </div>
        <div className="border-t border-slate-700/40 pt-2">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Key News</p>
          <p className="text-xs text-gray-300 leading-relaxed">{stock.key_news ?? 'No news available'}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Outlook</p>
          <p className="text-xs text-gray-300 leading-relaxed">{stock.outlook ?? 'No outlook available'}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function MarketOverviewCard({ overview }: { overview?: MarketOverview }) {
  if (!overview) return null
  const indices = [
    { name: 'S&P 500', value: overview.sp500_trend, icon: FiBarChart2 },
    { name: 'NASDAQ', value: overview.nasdaq_trend, icon: FiActivity },
    { name: 'DOW', value: overview.dow_trend, icon: FiTrendingUp },
  ]
  return (
    <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <FiActivity className="w-5 h-5 text-blue-400" />
          <CardTitle className="text-lg text-white">Market Overview</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {indices.map((idx) => {
            const IconComp = idx.icon
            const color = getTrendColor(idx.value)
            return (
              <div key={idx.name} className="bg-slate-900/60 rounded-lg p-3 border border-slate-700/40">
                <div className="flex items-center gap-2 mb-1">
                  <IconComp className={`w-4 h-4 ${color}`} />
                  <span className="text-xs text-gray-400 font-medium">{idx.name}</span>
                </div>
                <p className={`text-sm font-medium ${color}`}>{idx.value ?? 'N/A'}</p>
              </div>
            )
          })}
        </div>
        <div className="border-t border-slate-700/40 pt-3">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1.5">Sector Highlights</p>
          <p className="text-sm text-gray-300">{overview.sector_highlights ?? 'No data'}</p>
        </div>
        <div className="border-t border-slate-700/40 pt-3">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1.5">Macro Factors</p>
          <p className="text-sm text-gray-300">{overview.macro_factors ?? 'No data'}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function RiskAlertsSection({ alerts }: { alerts: RiskAlert[] }) {
  if (!alerts.length) return null
  return (
    <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <FiAlertTriangle className="w-5 h-5 text-amber-400" />
          <CardTitle className="text-lg text-white">Risk Alerts</CardTitle>
          <Badge className="bg-amber-900/50 text-amber-300 border-0 text-xs ml-auto">{alerts.length}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {alerts.map((alert, i) => {
          const style = getSeverityStyle(alert.severity)
          return (
            <div key={i} className={`${style.bg} border ${style.border} rounded-lg p-3`}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <FiAlertTriangle className={`w-4 h-4 ${style.icon}`} />
                  <span className="text-sm font-semibold text-white">{alert.ticker ?? 'N/A'}</span>
                  <span className="text-xs text-gray-400">{alert.alert_type ?? ''}</span>
                </div>
                <Badge className={`${style.bg} ${style.text} border-0 text-xs capitalize`}>{alert.severity ?? 'unknown'}</Badge>
              </div>
              <p className="text-xs text-gray-300 leading-relaxed">{alert.description ?? 'No description'}</p>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

function UpcomingEventsSection({ events }: { events: UpcomingEvent[] }) {
  if (!events.length) return null
  return (
    <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <FiCalendar className="w-5 h-5 text-purple-400" />
          <CardTitle className="text-lg text-white">Upcoming Events</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-0">
          {events.map((evt, i) => {
            const impactStyle = getImpactStyle(evt.impact)
            return (
              <div key={i} className={`flex items-start gap-3 py-3 ${i < events.length - 1 ? 'border-b border-slate-700/40' : ''}`}>
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-slate-900/80 border border-slate-700/40 flex items-center justify-center">
                  <FiCalendar className="w-4 h-4 text-purple-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className="text-sm font-semibold text-white">{evt.ticker ?? 'N/A'}</span>
                    <Badge className={`${impactStyle.bg} ${impactStyle.text} border-0 text-xs`}>{evt.impact ?? 'N/A'} Impact</Badge>
                  </div>
                  <p className="text-sm text-gray-300">{evt.event ?? 'No event details'}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{evt.date ?? 'TBD'}</p>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function SchedulePanel({
  scheduleLoading,
  executionLogs,
  logsLoading,
  schedulerHook,
  onTrigger,
  onToggle,
  onLoadLogs,
  scheduleStatus,
}: {
  scheduleLoading: boolean
  executionLogs: ExecutionLog[]
  logsLoading: boolean
  schedulerHook: ReturnType<typeof useScheduler>
  onTrigger: () => void
  onToggle: () => void
  onLoadLogs: () => void
  scheduleStatus: StatusMessage | null
}) {
  const { schedules, loading: hookLoading } = schedulerHook
  const schedule = schedules.find((s) => s.id === SCHEDULE_ID) ?? null
  const isActive = schedule?.is_active ?? false
  const cronExpr = schedule?.cron_expression ?? '0 8 * * 1-5'
  const nextRun = schedule?.next_run_time ?? null
  const lastRun = schedule?.last_run_at ?? null

  const [showLogs, setShowLogs] = useState(false)

  return (
    <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FiClock className="w-5 h-5 text-cyan-400" />
            <CardTitle className="text-lg text-white">Schedule Manager</CardTitle>
          </div>
          <Badge className={isActive ? 'bg-emerald-900/60 text-emerald-300 border-0 text-xs' : 'bg-red-900/60 text-red-300 border-0 text-xs'}>
            {isActive ? 'Active' : 'Paused'}
          </Badge>
        </div>
        <CardDescription className="text-gray-400 text-sm">
          Automated daily stock analysis delivery
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {scheduleStatus && (
          <div className={`text-xs px-3 py-2 rounded-md ${scheduleStatus.type === 'success' ? 'bg-emerald-900/40 text-emerald-300' : scheduleStatus.type === 'error' ? 'bg-red-900/40 text-red-300' : 'bg-blue-900/40 text-blue-300'}`}>
            {scheduleStatus.text}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-slate-900/60 rounded-lg p-3 border border-slate-700/40">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Schedule</p>
            <p className="text-sm text-white font-medium">{cronToHuman(cronExpr)}</p>
            <p className="text-xs text-gray-500 mt-0.5 font-mono">{cronExpr}</p>
          </div>
          <div className="bg-slate-900/60 rounded-lg p-3 border border-slate-700/40">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Timezone</p>
            <p className="text-sm text-white font-medium">{schedule?.timezone ?? 'America/New_York'}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="bg-slate-900/60 rounded-lg p-3 border border-slate-700/40">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Next Run</p>
            <p className="text-sm text-gray-300">{nextRun ? new Date(nextRun).toLocaleString() : 'N/A'}</p>
          </div>
          <div className="bg-slate-900/60 rounded-lg p-3 border border-slate-700/40">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Last Run</p>
            <p className="text-sm text-gray-300">{lastRun ? new Date(lastRun).toLocaleString() : 'Never'}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={onToggle}
            disabled={scheduleLoading || hookLoading}
            className={isActive ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}
          >
            {scheduleLoading ? <FiRefreshCw className="w-4 h-4 animate-spin mr-1.5" /> : isActive ? <FiPause className="w-4 h-4 mr-1.5" /> : <FiPlay className="w-4 h-4 mr-1.5" />}
            {isActive ? 'Pause Schedule' : 'Resume Schedule'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onTrigger}
            disabled={scheduleLoading || hookLoading}
            className="border-slate-600 text-gray-300 hover:bg-slate-700 hover:text-white"
          >
            <FiZap className="w-4 h-4 mr-1.5" />
            Run Now
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => { setShowLogs(!showLogs); if (!showLogs) onLoadLogs(); }}
            className="border-slate-600 text-gray-300 hover:bg-slate-700 hover:text-white"
          >
            {showLogs ? <FiChevronUp className="w-4 h-4 mr-1.5" /> : <FiChevronDown className="w-4 h-4 mr-1.5" />}
            Execution History
          </Button>
        </div>
        {showLogs && (
          <div className="border-t border-slate-700/40 pt-3">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Recent Executions</p>
            {logsLoading ? (
              <div className="flex items-center gap-2 py-3">
                <FiRefreshCw className="w-4 h-4 animate-spin text-gray-400" />
                <span className="text-sm text-gray-400">Loading logs...</span>
              </div>
            ) : executionLogs.length === 0 ? (
              <p className="text-sm text-gray-500 py-2">No execution logs found.</p>
            ) : (
              <ScrollArea className="h-48">
                <div className="space-y-2 pr-3">
                  {executionLogs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between bg-slate-900/60 rounded-md p-2.5 border border-slate-700/30 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        {log.success ? <FiCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" /> : <FiX className="w-3.5 h-3.5 text-red-400 flex-shrink-0" />}
                        <span className="text-gray-300 truncate">{log.executed_at ? new Date(log.executed_at).toLocaleString() : 'Unknown'}</span>
                      </div>
                      <Badge className={log.success ? 'bg-emerald-900/50 text-emerald-300 border-0 text-xs' : 'bg-red-900/50 text-red-300 border-0 text-xs'}>
                        {log.success ? 'Success' : 'Failed'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function AgentInfoSection({ activeAgentId, loading }: { activeAgentId: string | null; loading: boolean }) {
  const isActive = activeAgentId === AGENT_ID && loading
  return (
    <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2">
          <FiShield className="w-5 h-5 text-indigo-400" />
          <CardTitle className="text-sm text-white">Powered By</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${isActive ? 'bg-emerald-400 animate-pulse' : 'bg-gray-500'}`} />
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">StockPulse Analyst</p>
            <p className="text-xs text-gray-500 truncate">AI stock analyst with web search & Gmail delivery</p>
          </div>
          {isActive && (
            <Badge className="bg-emerald-900/60 text-emerald-300 border-0 text-xs ml-auto flex-shrink-0">Processing</Badge>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------

export default function Page() {
  // Form state
  const [tickers, setTickers] = useState('AAPL, MSFT, GOOGL, TSLA, NVDA')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Results state
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [statusMessage, setStatusMessage] = useState<StatusMessage | null>(null)

  // Sample data toggle
  const [showSample, setShowSample] = useState(false)

  // Schedule state
  const [showSchedulePanel, setShowSchedulePanel] = useState(false)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [scheduleStatus, setScheduleStatus] = useState<StatusMessage | null>(null)

  // Scheduler hook
  const schedulerHook = useScheduler()

  // Current date/time - hydration safe
  const [currentTime, setCurrentTime] = useState('')
  useEffect(() => {
    setCurrentTime(new Date().toLocaleString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }))
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' }))
    }, 60000)
    return () => clearInterval(interval)
  }, [])

  // Load schedules on mount
  useEffect(() => {
    schedulerHook.fetchSchedules()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Determine which data to display
  const displayData: AnalysisResult | null = showSample ? SAMPLE_DATA : analysisResult

  const stockAnalyses = Array.isArray(displayData?.stock_analyses) ? displayData.stock_analyses : []
  const riskAlerts = Array.isArray(displayData?.risk_alerts) ? displayData.risk_alerts : []
  const upcomingEvents = Array.isArray(displayData?.upcoming_events) ? displayData.upcoming_events : []

  // Analyze portfolio handler
  const handleAnalyze = useCallback(async () => {
    if (!tickers.trim()) {
      setStatusMessage({ type: 'error', text: 'Please enter at least one stock ticker.' })
      return
    }
    setLoading(true)
    setActiveAgentId(AGENT_ID)
    setStatusMessage({ type: 'info', text: 'Analyzing your portfolio... This may take a minute.' })
    setAnalysisResult(null)

    try {
      const message = email.trim()
        ? `Analyze the following stocks and send the report to ${email.trim()}: ${tickers.trim()}`
        : `Analyze the following stocks: ${tickers.trim()}`

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const rawResult = result?.response?.result
        let parsed = rawResult

        if (typeof rawResult === 'string') {
          parsed = parseLLMJson(rawResult)
        }

        if (parsed && typeof parsed === 'object' && 'result' in parsed) {
          parsed = (parsed as Record<string, unknown>).result
        }

        if (parsed && typeof parsed === 'object') {
          setAnalysisResult(parsed as AnalysisResult)
          setStatusMessage({ type: 'success', text: 'Analysis complete! Review your portfolio insights below.' })
        } else {
          setStatusMessage({ type: 'error', text: 'Received an unexpected response format. Please try again.' })
        }
      } else {
        setStatusMessage({ type: 'error', text: result.error ?? 'Analysis failed. Please try again.' })
      }
    } catch (err) {
      setStatusMessage({ type: 'error', text: err instanceof Error ? err.message : 'An unexpected error occurred.' })
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [tickers, email])

  // Schedule handlers
  const handleToggleSchedule = useCallback(async () => {
    const schedule = schedulerHook.schedules.find((s) => s.id === SCHEDULE_ID)
    if (!schedule) {
      setScheduleStatus({ type: 'error', text: 'Schedule not found. Please refresh.' })
      return
    }
    setScheduleLoading(true)
    setScheduleStatus(null)
    try {
      if (schedule.is_active) {
        await pauseSchedule(SCHEDULE_ID)
      } else {
        await resumeSchedule(SCHEDULE_ID)
      }
      await schedulerHook.fetchSchedules()
      setScheduleStatus({ type: 'success', text: schedule.is_active ? 'Schedule paused successfully.' : 'Schedule resumed successfully.' })
    } catch {
      setScheduleStatus({ type: 'error', text: 'Failed to toggle schedule.' })
    } finally {
      setScheduleLoading(false)
    }
  }, [schedulerHook])

  const handleTriggerNow = useCallback(async () => {
    setScheduleLoading(true)
    setScheduleStatus(null)
    try {
      const result = await triggerScheduleNow(SCHEDULE_ID)
      if (result.success) {
        setScheduleStatus({ type: 'success', text: 'Schedule triggered! The agent will run shortly.' })
      } else {
        setScheduleStatus({ type: 'error', text: result.error ?? 'Failed to trigger schedule.' })
      }
    } catch {
      setScheduleStatus({ type: 'error', text: 'Failed to trigger schedule.' })
    } finally {
      setScheduleLoading(false)
    }
  }, [])

  const handleLoadLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const result = await getScheduleLogs(SCHEDULE_ID, { limit: 10 })
      if (result.success) {
        setExecutionLogs(Array.isArray(result.executions) ? result.executions : [])
      }
    } catch {
      // Silently handle
    } finally {
      setLogsLoading(false)
    }
  }, [])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-gray-100">
        {/* Header */}
        <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <FiTrendingUp className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">StockPulse</h1>
                  <p className="text-xs text-gray-500">AI-Powered Daily Stock Analysis</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <p className="text-xs text-gray-500 hidden sm:block">{currentTime}</p>
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-gray-400 cursor-pointer">Sample Data</Label>
                  <Switch
                    id="sample-toggle"
                    checked={showSample}
                    onCheckedChange={(checked) => setShowSample(checked)}
                    className="data-[state=checked]:bg-emerald-600"
                  />
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Status Banner */}
          {statusMessage && !showSample && (
            <StatusBanner message={statusMessage} onDismiss={() => setStatusMessage(null)} />
          )}

          {/* Input Section */}
          <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <FiSearch className="w-5 h-5 text-emerald-400" />
                <CardTitle className="text-lg text-white">Portfolio Analysis</CardTitle>
              </div>
              <CardDescription className="text-gray-400 text-sm">
                Enter your stock tickers to receive AI-powered analysis, risk alerts, and actionable insights.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="tickers" className="text-gray-300 text-sm">Stock Tickers (comma-separated)</Label>
                  <Input
                    id="tickers"
                    type="text"
                    placeholder="AAPL, MSFT, GOOGL, TSLA, NVDA"
                    value={tickers}
                    onChange={(e) => setTickers(e.target.value)}
                    disabled={loading}
                    className="bg-slate-900/80 border-slate-700 text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-emerald-500/20"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-300 text-sm">Email for daily report (optional)</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    className="bg-slate-900/80 border-slate-700 text-white placeholder-gray-500 focus:border-emerald-500 focus:ring-emerald-500/20"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  onClick={handleAnalyze}
                  disabled={loading || !tickers.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-500/15 disabled:opacity-50"
                >
                  {loading ? (
                    <>
                      <FiRefreshCw className="w-4 h-4 animate-spin mr-2" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <FiBarChart2 className="w-4 h-4 mr-2" />
                      Analyze Portfolio
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setShowSchedulePanel(!showSchedulePanel)}
                  className="border-slate-600 text-gray-300 hover:bg-slate-700 hover:text-white"
                >
                  <FiClock className="w-4 h-4 mr-2" />
                  {showSchedulePanel ? 'Hide' : 'Show'} Schedule
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Loading Animation */}
          {loading && !showSample && (
            <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
              <CardContent className="py-12">
                <div className="flex flex-col items-center gap-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-4 border-slate-700 border-t-emerald-500 animate-spin" />
                    <FiBarChart2 className="w-6 h-6 text-emerald-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center">
                    <p className="text-white font-medium">Analyzing your portfolio...</p>
                    <p className="text-sm text-gray-500 mt-1">Researching stocks, scanning news, and generating insights</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Schedule Panel */}
          {showSchedulePanel && (
            <SchedulePanel
              scheduleLoading={scheduleLoading}
              executionLogs={executionLogs}
              logsLoading={logsLoading}
              schedulerHook={schedulerHook}
              onTrigger={handleTriggerNow}
              onToggle={handleToggleSchedule}
              onLoadLogs={handleLoadLogs}
              scheduleStatus={scheduleStatus}
            />
          )}

          {/* Analysis Results */}
          {displayData && (
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="bg-slate-800/80 border border-slate-700/60 p-1 w-full flex flex-wrap h-auto gap-1">
                <TabsTrigger value="overview" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-gray-400 text-xs sm:text-sm flex-1 min-w-[80px]">Overview</TabsTrigger>
                <TabsTrigger value="stocks" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-gray-400 text-xs sm:text-sm flex-1 min-w-[80px]">Stocks ({stockAnalyses.length})</TabsTrigger>
                <TabsTrigger value="market" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-gray-400 text-xs sm:text-sm flex-1 min-w-[80px]">Market</TabsTrigger>
                <TabsTrigger value="risks" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-gray-400 text-xs sm:text-sm flex-1 min-w-[80px]">Risks ({riskAlerts.length})</TabsTrigger>
                <TabsTrigger value="events" className="data-[state=active]:bg-emerald-600 data-[state=active]:text-white text-gray-400 text-xs sm:text-sm flex-1 min-w-[80px]">Events ({upcomingEvents.length})</TabsTrigger>
              </TabsList>

              {/* Overview Tab */}
              <TabsContent value="overview" className="mt-4 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <PortfolioSummaryCard summary={displayData?.portfolio_summary} />
                  <MarketOverviewCard overview={displayData?.market_overview} />
                </div>

                {/* Actionable Insights */}
                {displayData?.actionable_insights && (
                  <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-2">
                        <FiZap className="w-5 h-5 text-yellow-400" />
                        <CardTitle className="text-lg text-white">Actionable Insights</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {renderMarkdown(displayData.actionable_insights)}
                    </CardContent>
                  </Card>
                )}

                {/* Email Status */}
                {displayData?.email_status && (
                  <div className="flex items-center gap-3 bg-slate-800/60 border border-slate-700/40 rounded-lg px-4 py-3">
                    <FiMail className="w-5 h-5 text-blue-400 flex-shrink-0" />
                    <span className="text-sm text-gray-300">{displayData.email_status}</span>
                  </div>
                )}

                {/* Quick Risk Alerts preview */}
                {riskAlerts.length > 0 && (
                  <RiskAlertsSection alerts={riskAlerts} />
                )}
              </TabsContent>

              {/* Stocks Tab */}
              <TabsContent value="stocks" className="mt-4">
                {stockAnalyses.length === 0 ? (
                  <Card className="bg-slate-800/80 border-slate-700/60">
                    <CardContent className="py-8 text-center">
                      <FiBarChart2 className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400">No stock analyses available.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {stockAnalyses.map((stock, i) => (
                      <StockCard key={stock.ticker ?? i} stock={stock} />
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* Market Tab */}
              <TabsContent value="market" className="mt-4 space-y-6">
                <MarketOverviewCard overview={displayData?.market_overview} />
                {displayData?.actionable_insights && (
                  <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
                    <CardHeader className="pb-3">
                      <div className="flex items-center gap-2">
                        <FiZap className="w-5 h-5 text-yellow-400" />
                        <CardTitle className="text-lg text-white">Actionable Insights</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {renderMarkdown(displayData.actionable_insights)}
                    </CardContent>
                  </Card>
                )}
              </TabsContent>

              {/* Risks Tab */}
              <TabsContent value="risks" className="mt-4">
                {riskAlerts.length === 0 ? (
                  <Card className="bg-slate-800/80 border-slate-700/60">
                    <CardContent className="py-8 text-center">
                      <FiShield className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400">No risk alerts at this time.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <RiskAlertsSection alerts={riskAlerts} />
                )}
              </TabsContent>

              {/* Events Tab */}
              <TabsContent value="events" className="mt-4">
                {upcomingEvents.length === 0 ? (
                  <Card className="bg-slate-800/80 border-slate-700/60">
                    <CardContent className="py-8 text-center">
                      <FiCalendar className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                      <p className="text-gray-400">No upcoming events tracked.</p>
                    </CardContent>
                  </Card>
                ) : (
                  <UpcomingEventsSection events={upcomingEvents} />
                )}
              </TabsContent>
            </Tabs>
          )}

          {/* Empty State (no data, no sample, not loading) */}
          {!displayData && !loading && (
            <Card className="bg-slate-800/80 border-slate-700/60 shadow-lg">
              <CardContent className="py-16">
                <div className="flex flex-col items-center gap-4 text-center">
                  <div className="w-16 h-16 rounded-full bg-slate-700/50 flex items-center justify-center">
                    <FiTrendingUp className="w-8 h-8 text-gray-500" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-1">Ready to Analyze</h3>
                    <p className="text-sm text-gray-400 max-w-sm">
                      Enter your stock tickers above and click Analyze Portfolio to get comprehensive AI-driven insights, or toggle Sample Data to preview the dashboard.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Disclaimer */}
          {displayData?.disclaimer && (
            <div className="text-center px-4">
              <p className="text-xs text-gray-600 leading-relaxed max-w-3xl mx-auto">{displayData.disclaimer}</p>
            </div>
          )}

          {/* Agent Info */}
          <AgentInfoSection activeAgentId={activeAgentId} loading={loading} />
        </main>
      </div>
    </ErrorBoundary>
  )
}
