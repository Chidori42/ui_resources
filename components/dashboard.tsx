'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, Check, ChevronRight, CircleHelp, Clock3, Command, LogOut, Menu, Search, ShieldCheck, Sparkles, Target, Trophy } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { saveScoreTarget } from '@/app/actions/practice'
import type { publicQuestions } from '@/lib/questions'
import { PracticeSession } from '@/components/practice-session'
import { MockScoreTrendChart, TopicAccuracyChart, WeeklyAccuracyChart } from '@/components/progress-charts'

type Question = (typeof publicQuestions)[number]
type Progress = {
  attempts: number
  correct: number
  accuracy: number
  weekly: { day: string; accuracy: number; attempts: number }[]
  topics: { technology: string; accuracy: number; attempted: number }[]
  lastQuestionId: number | null
  recent: { questionId: number; technology: string; question: string; isCorrect: boolean; date: string }[]
}
type MockHistoryItem = {
  id: number
  topic: string
  level: string
  plannedSeconds: number
  elapsedSeconds: number
  questionCount: number
  answeredCount: number
  correctCount: number
  score: number
  endedByTimeout: boolean
  createdAt: string
  date: string
}
type Section = 'overview' | 'practice' | 'library'

const sections: { id: Section; label: string; icon: typeof Target }[] = [
  { id: 'overview', label: 'Scorecard', icon: Target },
  { id: 'practice', label: 'Practice room', icon: Sparkles },
  { id: 'library', label: 'Question library', icon: BookOpen },
]

export function Dashboard({ displayName, questions, progress, mockHistory, scoreTarget }: { displayName: string; questions: Question[]; progress: Progress; mockHistory: MockHistoryItem[]; scoreTarget: number }) {
  const router = useRouter()
  const [section, setSection] = useState<Section>('overview')
  const [search, setSearch] = useState('')
  const [topic, setTopic] = useState('All topics')
  const [practiceTopic, setPracticeTopic] = useState('All topics')
  const [practiceQuestionId, setPracticeQuestionId] = useState<number | undefined>()
  const topics = useMemo(() => [...new Set(questions.map((question) => question.technology))].sort(), [questions])
  const filteredQuestions = questions.filter((question) => {
    const matchesTopic = topic === 'All topics' || question.technology === topic
    return matchesTopic && question.question.toLowerCase().includes(search.toLowerCase())
  })

  async function signOut() {
    await authClient.signOut()
    router.replace('/sign-in')
    router.refresh()
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#scorecard" onClick={(event) => { event.preventDefault(); setSection('overview') }}>
          <span className="brand-mark"><span /></span><span>Interview Atelier</span>
        </a>
        <div className="sidebar-label">YOUR WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {sections.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${section === id ? 'nav-item-active' : ''}`} onClick={() => setSection(id)} aria-current={section === id ? 'page' : undefined}>
              <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{id === 'library' && <span className="nav-count">{questions.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip"><span className="tip-icon"><CircleHelp size={15} /></span><p><strong>Small reps, real recall.</strong><br />A few questions each day beats a cram session.</p></div>
          <div className="sidebar-user"><span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span><span className="user-copy"><strong>{displayName}</strong><small>Personal scorecard</small></span><button className="icon-button signout-button" onClick={signOut} aria-label="Sign out"><LogOut size={16} /></button></div>
        </div>
      </aside>

      <main className="main-shell">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark"><span /></span><span>Interview Atelier</span></div>
          <div className="breadcrumb"><span>Practice desk</span><ChevronRight size={13} /><strong>{sections.find((item) => item.id === section)?.label}</strong></div>
          <div className="topbar-right"><span className="privacy-chip"><ShieldCheck size={14} /> Private scorecard</span><span className="topbar-date">{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span><button className="icon-button mobile-signout" onClick={signOut} aria-label="Sign out"><LogOut size={16} /></button></div>
        </header>

        {section === 'overview' && <Overview displayName={displayName} progress={progress} mockHistory={mockHistory} scoreTarget={scoreTarget} questionCount={questions.length} topicCount={topics.length} onPractice={() => { setPracticeTopic('All topics'); setPracticeQuestionId(undefined); setSection('practice') }} onTopic={(value) => { setPracticeTopic(value); setPracticeQuestionId(undefined); setSection('practice') }} />}
        {section === 'practice' && <PracticeSession questions={questions} topics={topics} initialTopic={practiceTopic} focusQuestionId={practiceQuestionId} progress={progress} onExit={() => setSection('overview')} />}
        {section === 'library' && (
          <section className="page-content library-page">
            <div className="page-heading"><div><div className="eyebrow">THE QUESTION BANK <span className="eyebrow-dot" /></div><h1>Build your recall.</h1><p>Every prompt has a clear answer and a reason worth remembering.</p></div><button className="button button-primary" onClick={() => setSection('practice')}>Start a set <ArrowRight size={16} /></button></div>
            <div className="library-toolbar"><label className="search-field"><Search size={17} /><span className="sr-only">Search questions</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search questions or concepts" /></label><label className="select-wrap"><span className="sr-only">Filter by topic</span><select value={topic} onChange={(event) => setTopic(event.target.value)}><option>All topics</option>{topics.map((item) => <option key={item}>{item}</option>)}</select></label><span className="result-count">{filteredQuestions.length} prompts</span></div>
            <div className="library-list">{filteredQuestions.map((question, index) => <article className="library-row" key={question.id}><span className="library-index">{String(index + 1).padStart(2, '0')}</span><div className="library-question"><p>{question.question}</p><div className="library-tags"><span>{question.technology}</span><span>{question.level}</span></div></div><button className="row-practice" onClick={() => { setPracticeTopic(question.technology); setPracticeQuestionId(question.id); setSection('practice') }} aria-label={`Practice ${question.question}`}><ArrowRight size={17} /></button></article>)}</div>
            {filteredQuestions.length === 0 && <div className="empty-state"><Search size={20} /><p>No questions match this search.</p><button className="text-button" onClick={() => { setSearch(''); setTopic('All topics') }}>Clear filters</button></div>}
          </section>
        )}
      </main>
    </div>
  )
}

function Overview({ displayName, progress, mockHistory, scoreTarget, questionCount, topicCount, onPractice, onTopic }: { displayName: string; progress: Progress; mockHistory: MockHistoryItem[]; scoreTarget: number; questionCount: number; topicCount: number; onPractice: () => void; onTopic: (topic: string) => void }) {
  const [mockRange, setMockRange] = useState('all')
  const [customFrom, setCustomFrom] = useState('')
  const [customTo, setCustomTo] = useState('')
  const now = Date.now()
  const dayMs = 24 * 60 * 60 * 1000
  const customRangeInvalid = mockRange === 'custom' && Boolean(customFrom && customTo && customFrom > customTo)
  const customRangeIncomplete = mockRange === 'custom' && (!customFrom || !customTo)
  const selectedRange = (() => {
    if (mockRange === 'all' || customRangeInvalid || customRangeIncomplete) return null
    if (mockRange === 'custom') {
      const start = new Date(`${customFrom}T00:00:00`).getTime()
      const end = new Date(`${customTo}T00:00:00`).getTime() + dayMs
      return { start, end, duration: end - start, label: 'Custom range', previousLabel: 'Matching previous period' }
    }
    const days = Number(mockRange)
    const duration = days * dayMs
    return { start: now - duration, end: now, duration, label: `Last ${days} days`, previousLabel: `Previous ${days} days` }
  })()
  const filteredMockHistory = mockHistory.filter((item) => {
    if (mockRange === 'all') return true
    if (!selectedRange) return false
    const createdAt = new Date(item.createdAt).getTime()
    return createdAt >= selectedRange.start && createdAt < selectedRange.end
  })
  const previousPeriodHistory = selectedRange
    ? mockHistory.filter((item) => {
        const createdAt = new Date(item.createdAt).getTime()
        return createdAt >= selectedRange.start - selectedRange.duration && createdAt < selectedRange.start
      })
    : []
  const currentAverageScore = averageMockScore(filteredMockHistory)
  const previousAverageScore = averageMockScore(previousPeriodHistory)
  const periodScoreDelta = currentAverageScore !== null && previousAverageScore !== null ? currentAverageScore - previousAverageScore : null
  const chartMockHistory = filteredMockHistory.slice(0, 20)
  const visibleMockHistory = filteredMockHistory.slice(0, 8)
  const latestScoreDelta = filteredMockHistory.length > 1 ? filteredMockHistory[0].score - filteredMockHistory[1].score : null
  const weakest = progress.topics[0]
  const scoreLabel = progress.attempts === 0 ? 'Ready when you are' : progress.accuracy >= 80 ? 'Strong recall' : progress.accuracy >= 55 ? 'Building momentum' : 'Room to sharpen'

  return (
    <section className="page-content overview-page">
      <div className="page-heading overview-heading"><div><div className="eyebrow">YOUR INTERVIEW SCORECARD <span className="eyebrow-dot" /></div><h1>Good to see you, {displayName.split(' ')[0]}.</h1><p>Your next interview is earned one thoughtful answer at a time.</p></div><button className="button button-primary" onClick={onPractice}><Sparkles size={16} /> Begin practice <ArrowRight size={16} /></button></div>

      <div className="score-band">
        <div className="score-main"><div className="score-copy"><span className="score-label">OVERALL ACCURACY</span><div className="score-number">{progress.accuracy}<span>%</span></div><div className="score-status"><span className="status-dot" />{scoreLabel}</div><span className="score-caption">Across {progress.attempts} answered {progress.attempts === 1 ? 'question' : 'questions'}</span></div><div className="score-ring" style={{ '--score': `${progress.accuracy}%` } as React.CSSProperties}><div className="ring-inner"><Trophy size={22} /><span>{progress.accuracy}%</span><small>score</small></div></div></div>
        <div className="score-note"><span className="note-kicker">THE NEXT REP</span><p>{weakest ? <>Put a little time into <strong>{weakest.technology}</strong> — it&apos;s your clearest opportunity to lift the score.</> : <>Pick a topic, take a first set, and your personal scorecard will start taking shape.</>}</p><button className="text-button" onClick={() => onTopic(weakest?.technology ?? 'All topics')}>{weakest ? 'Practice this topic' : 'Choose a topic'} <ArrowRight size={14} /></button></div>
      </div>

      <div className="metric-grid">
        <Metric icon={<BookOpen size={16} />} label="Questions answered" value={progress.attempts.toString()} detail={`${questionCount} in your library`} />
        <Metric icon={<Check size={16} />} label="Correct answers" value={progress.correct.toString()} detail={progress.attempts ? `${Math.round((progress.correct / progress.attempts) * 100)}% accuracy` : 'Your first point is waiting'} />
        <Metric icon={<Target size={16} />} label="Topics practiced" value={progress.topics.length.toString()} detail={`From ${topicCount} topics in your library`} />
        <Metric icon={<Clock3 size={16} />} label="Suggested daily set" value="10" detail="A focused 5-minute round" />
      </div>

      <ScoreTargetPanel currentAccuracy={progress.accuracy} targetScore={scoreTarget} attempts={progress.attempts} />

      <div className="analytics-grid">
        <section className="panel analytics-panel"><div className="panel-heading"><div><span className="panel-kicker">LAST 7 DAYS</span><h2>Accuracy over time</h2></div><span className="chart-unit">score / day</span></div><WeeklyAccuracyChart data={progress.weekly} /></section>
        <section className="panel analytics-panel"><div className="panel-heading"><div><span className="panel-kicker">BY SUBJECT</span><h2>Where it stands</h2></div><span className="chart-unit">% correct</span></div><TopicAccuracyChart data={progress.topics} /></section>
      </div>

      <div className="bottom-grid">
        <section className="panel recent-panel"><div className="panel-heading"><div><span className="panel-kicker">RECENT REPS</span><h2>Recent answers</h2></div><span className="recent-total">{progress.attempts} total</span></div>{progress.recent.length ? <div className="recent-list">{progress.recent.map((item, index) => <div className="recent-row" key={`${item.questionId}-${item.date}-${index}`}><span className={`answer-mark ${item.isCorrect ? 'answer-mark-correct' : 'answer-mark-missed'}`}>{item.isCorrect ? <Check size={13} /> : <ArrowDownRight size={13} />}</span><div className="recent-copy"><strong>{item.technology}</strong><span>{item.question}</span></div><time>{item.date}</time></div>)}</div> : <div className="recent-empty"><span className="empty-stamp"><Command size={19} /></span><div><strong>Your work shows up here.</strong><p>Finish a practice question to start your history.</p></div></div>}</section>
        <section className="panel library-promo"><div className="promo-topline"><span className="panel-kicker">READY TO REHEARSE?</span><ArrowUpRight size={16} /></div><div className="promo-copy"><span className="promo-rule" /><h2>Practice the answer, not just the question.</h2><p>Choose a focused set, get immediate feedback, and keep the explanation that makes it stick.</p></div><button className="promo-link" onClick={onPractice}>Open practice room <ArrowRight size={15} /></button></section>
      </div>

      <section className="panel mock-history-panel" aria-labelledby="mock-history-title">
        <div className="panel-heading">
          <div><span className="panel-kicker">ROUND LOG</span><h2 id="mock-history-title">Timed mock history</h2></div>
          <div className="mock-history-controls">
            {latestScoreDelta !== null && <span className={`mock-score-delta ${latestScoreDelta > 0 ? 'score-delta-positive' : latestScoreDelta < 0 ? 'score-delta-negative' : 'score-delta-neutral'}`} aria-label={`${Math.abs(latestScoreDelta)} percentage points ${latestScoreDelta > 0 ? 'up' : latestScoreDelta < 0 ? 'down' : 'unchanged'} versus the previous round`}>{latestScoreDelta > 0 ? '+' : ''}{latestScoreDelta} pp vs previous</span>}
            <label className="mock-range-control"><span className="sr-only">Filter mock history by date range</span><select value={mockRange} onChange={(event) => setMockRange(event.target.value)}><option value="all">All time</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="custom">Custom range</option></select></label>
            <span className="recent-total">{filteredMockHistory.length} {filteredMockHistory.length === 1 ? 'round' : 'rounds'}</span>
          </div>
        </div>
        {mockRange === 'custom' && <div className="mock-custom-range"><label className="mock-range-control">From<input id="mock-range-from" aria-label="Start date" type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} /></label><label className="mock-range-control">To<input id="mock-range-to" aria-label="End date" type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} /></label><p role={customRangeInvalid ? 'alert' : 'status'}>{customRangeInvalid ? 'End date must be on or after the start date.' : !customFrom || !customTo ? 'Choose both dates to filter rounds.' : `${filteredMockHistory.length} rounds in this range.`}</p></div>}
        <div className="range-comparison" aria-live="polite">
          <div className="range-comparison-heading"><div><span className="panel-kicker">PERIOD COMPARISON</span><h3>Average mock score</h3></div>{periodScoreDelta !== null && <span className={`range-comparison-delta ${periodScoreDelta > 0 ? 'score-delta-positive' : periodScoreDelta < 0 ? 'score-delta-negative' : 'score-delta-neutral'}`}>{periodScoreDelta > 0 ? '+' : ''}{periodScoreDelta} pp</span>}</div>
          {selectedRange ? <div className="range-comparison-values"><div className="range-comparison-stat"><span>This range</span><strong>{currentAverageScore === null ? '—' : `${currentAverageScore}%`}</strong><small>{selectedRange.label} · {filteredMockHistory.length} {filteredMockHistory.length === 1 ? 'round' : 'rounds'}</small></div><span className="range-comparison-vs">vs</span><div className="range-comparison-stat"><span>Previous range</span><strong>{previousAverageScore === null ? '—' : `${previousAverageScore}%`}</strong><small>{selectedRange.previousLabel} · {previousPeriodHistory.length} {previousPeriodHistory.length === 1 ? 'round' : 'rounds'}</small></div></div> : <p className="range-comparison-empty">{mockRange === 'all' ? 'Choose a date range to compare matching periods.' : customRangeInvalid ? 'Fix the date order to compare periods.' : 'Choose both dates to compare periods.'}</p>}
          {selectedRange && currentAverageScore !== null && previousAverageScore === null && <p className="range-comparison-note">No mock rounds are available in the previous matching period yet.</p>}
        </div>
        {filteredMockHistory.length > 0 && <div className="mock-history-trend"><div className="mock-history-trend-copy"><span className="panel-kicker">SCORE MOVEMENT</span><h3>Compare scores over time</h3><p>Accuracy per answered response, oldest to newest. Showing the latest {Math.min(20, filteredMockHistory.length)} of {filteredMockHistory.length}.</p>{latestScoreDelta !== null && <small className={latestScoreDelta > 0 ? 'score-delta-positive' : latestScoreDelta < 0 ? 'score-delta-negative' : 'score-delta-neutral'}>{latestScoreDelta > 0 ? '+' : ''}{latestScoreDelta} percentage points vs the previous round.</small>}{filteredMockHistory.length === 1 && <small>Complete another mock to see your direction.</small>}</div><MockScoreTrendChart data={chartMockHistory} /></div>}
        {filteredMockHistory.length ? <div className="mock-history-list" role="list">{visibleMockHistory.map((item, index) => {
          const previousRound = filteredMockHistory[index + 1]
          const delta = previousRound ? item.score - previousRound.score : null
          return <div className="mock-history-row" role="listitem" key={item.id}><div className="mock-history-date"><strong>{item.date}</strong><small>{formatMockTime(item.elapsedSeconds)} elapsed</small></div><div className="mock-history-topic"><strong>{item.topic}</strong><small>{item.level} · {item.answeredCount}/{item.questionCount} answered</small></div><div className="mock-history-score"><strong>{item.score}%</strong><small>{item.correctCount} correct</small>{delta !== null && <span className={`mock-row-delta ${delta > 0 ? 'score-delta-positive' : delta < 0 ? 'score-delta-negative' : 'score-delta-neutral'}`} aria-label={`${Math.abs(delta)} percentage points ${delta > 0 ? 'up' : delta < 0 ? 'down' : 'unchanged'} versus the preceding round`}>{delta > 0 ? '+' : ''}{delta} pp</span>}</div><span className={`mock-history-status ${item.endedByTimeout ? 'history-status-timeout' : ''}`}>{item.endedByTimeout ? 'Timed out' : 'Finished early'}</span></div>
        })}</div> : <div className="mock-history-empty"><span className="empty-stamp"><Clock3 size={18} /></span><div><strong>{mockHistory.length ? customRangeInvalid ? 'Check the date order.' : mockRange === 'custom' && (!customFrom || !customTo) ? 'Choose both dates.' : 'No rounds in this date range.' : 'Your first mock goes here.'}</strong><p>{mockHistory.length ? customRangeInvalid ? 'The end date must be on or after the start date.' : mockRange === 'custom' && (!customFrom || !customTo) ? 'Set a start and end date to filter mock rounds.' : 'Try a wider range to see earlier scores.' : 'Finish a timed round to keep its score, topic, and time here.'}</p></div></div>}
        {filteredMockHistory.length > visibleMockHistory.length && <p className="mock-history-more">Showing the latest {visibleMockHistory.length} of {filteredMockHistory.length} rounds.</p>}
      </section>
    </section>
  )
}

function ScoreTargetPanel({ currentAccuracy, targetScore, attempts }: { currentAccuracy: number; targetScore: number; attempts: number }) {
  const router = useRouter()
  const [draftTarget, setDraftTarget] = useState(targetScore)
  const [savedTarget, setSavedTarget] = useState(targetScore)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const progress = Math.min(100, Math.round((currentAccuracy / draftTarget) * 100))
  const pointsToTarget = Math.max(0, draftTarget - currentAccuracy)
  const milestones = [...[60, 70, 80, 90].filter((milestone) => milestone < draftTarget), draftTarget]
  const nextMilestone = milestones.find((milestone) => currentAccuracy < milestone)

  async function saveTarget() {
    if (draftTarget === savedTarget || saveState === 'saving') return
    setSaveState('saving')

    try {
      const result = await saveScoreTarget(draftTarget)
      setSavedTarget(result.targetScore)
      setDraftTarget(result.targetScore)
      setSaveState('saved')
      router.refresh()
    } catch {
      setSaveState('error')
    }
  }

  return (
    <section className="panel score-target-panel" aria-labelledby="score-target-heading">
      <div className="score-target-intro"><span className="panel-kicker">YOUR PERSONAL BENCHMARK</span><h2 id="score-target-heading">Set a score target</h2><p>Choose a goal and see how close your current score is.</p></div>
      <div className="score-target-progress">
        <div className="score-target-progress-heading"><span>{attempts === 0 ? 'Ready for your first round' : pointsToTarget === 0 ? 'Target reached' : `${pointsToTarget} points to your goal`}</span><strong>{currentAccuracy}%</strong></div>
        <div className="score-target-track" role="progressbar" aria-label={`Progress toward ${draftTarget}% score target`} aria-valuemin={0} aria-valuemax={draftTarget} aria-valuenow={Math.min(currentAccuracy, draftTarget)}><span style={{ width: `${progress}%` }} /></div>
        <div className="score-target-milestone-block"><div className="score-target-milestone-heading"><span>MILESTONES</span><small>{nextMilestone ? `Next: ${nextMilestone}%` : 'All reached'}</small></div><div className="score-target-milestones" role="list">{milestones.map((milestone) => { const reached = currentAccuracy >= milestone; const isTarget = milestone === draftTarget; return <span className={`score-target-milestone ${reached ? 'milestone-reached' : ''} ${isTarget ? 'milestone-goal' : ''}`} role="listitem" aria-label={`${milestone}% ${isTarget ? 'target' : 'milestone'}, ${reached ? 'reached' : 'upcoming'}`} key={milestone}>{reached && <Check size={10} />}<span>{milestone}%{isTarget ? ' goal' : ''}</span></span> })}</div></div>
        <p>Current accuracy · goal {draftTarget}%</p>
      </div>
      <div className="score-target-control">
        <label className="score-target-slider" htmlFor="score-target-range"><span>Target score</span><output htmlFor="score-target-range">{draftTarget}%</output><input id="score-target-range" type="range" min={50} max={100} step={5} value={draftTarget} onChange={(event) => { setDraftTarget(Number(event.target.value)); setSaveState('idle') }} /></label>
        <button className="button button-secondary score-target-save" onClick={saveTarget} disabled={draftTarget === savedTarget || saveState === 'saving'}>{saveState === 'saving' ? 'Saving…' : 'Save target'}</button>
        <p className="score-target-message" role="status">{saveState === 'saved' ? 'Target saved to your account.' : saveState === 'error' ? 'Could not save your target. Try again.' : draftTarget === savedTarget ? 'Saved to your personal scorecard.' : 'Save to keep this target for next time.'}</p>
      </div>
    </section>
  )
}

function averageMockScore(rounds: MockHistoryItem[]) {
  return rounds.length ? Math.round(rounds.reduce((total, round) => total + round.score, 0) / rounds.length) : null
}

function formatMockTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return remainingSeconds ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`
}

function Metric({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return <div className="metric-card"><div className="metric-top"><span className="metric-icon">{icon}</span><span className="metric-label">{label}</span></div><div className="metric-value">{value}</div><div className="metric-detail">{detail}</div></div>
}
