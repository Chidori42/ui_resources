'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Clock3, RotateCcw, Sparkles, Target } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { saveMockInterview, submitAnswer } from '@/app/actions/practice'
import type { publicQuestions } from '@/lib/questions'

type Question = (typeof publicQuestions)[number]
type Progress = { attempts: number; accuracy: number }
type Grade = { isCorrect: boolean; correctAnswer: string; explanation: string }
type MockHistoryInput = {
  sessionKey: string
  topic: string
  level: string
  plannedSeconds: number
  elapsedSeconds: number
  questionCount: number
  answeredCount: number
  correctCount: number
  endedByTimeout: boolean
}

export function PracticeSession({ questions, topics, initialTopic, focusQuestionId, progress, onExit }: { questions: Question[]; topics: string[]; initialTopic: string; focusQuestionId?: number; progress: Progress; onExit: () => void }) {
  const router = useRouter()
  const [topic, setTopic] = useState(initialTopic)
  const [level, setLevel] = useState('All levels')
  const [mode, setMode] = useState<'practice' | 'mock'>('practice')
  const [durationMinutes, setDurationMinutes] = useState(5)
  const [secondsRemaining, setSecondsRemaining] = useState(0)
  const [timeExpired, setTimeExpired] = useState(false)
  const [queue, setQueue] = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [grade, setGrade] = useState<Grade | null>(null)
  const [sessionResults, setSessionResults] = useState<boolean[]>([])
  const [complete, setComplete] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [historyStatus, setHistoryStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [historyError, setHistoryError] = useState('')
  const startedAt = useRef(0)
  const deadlineAt = useRef(0)
  const mockSessionKey = useRef<string | null>(null)
  const mockStartedAt = useRef(0)
  const mockSaveStarted = useRef(false)
  const mockPayload = useRef<MockHistoryInput | null>(null)
  const finishMockRef = useRef<(endedByTimeout: boolean) => void>(() => {})
  const current = queue[currentIndex]

  async function persistMockHistory(payload: MockHistoryInput) {
    if (mockSaveStarted.current) return
    mockSaveStarted.current = true
    setHistoryStatus('saving')
    setHistoryError('')

    try {
      await saveMockInterview(payload)
      setHistoryStatus('saved')
      router.refresh()
    } catch {
      mockSaveStarted.current = false
      setHistoryStatus('error')
      setHistoryError('This round could not be saved. Retry to keep it in your history.')
    }
  }

  function finishMockInterview(endedByTimeout: boolean) {
    if (mode !== 'mock' || !mockSessionKey.current) {
      setComplete(true)
      return
    }
    if (mockSaveStarted.current) return

    const plannedSeconds = durationMinutes * 60
    const elapsedSeconds = endedByTimeout
      ? plannedSeconds
      : Math.min(plannedSeconds, Math.max(0, Math.floor((Date.now() - mockStartedAt.current) / 1000)))
    const payload: MockHistoryInput = {
      sessionKey: mockSessionKey.current,
      topic,
      level,
      plannedSeconds,
      elapsedSeconds,
      questionCount: queue.length,
      answeredCount: sessionResults.length,
      correctCount: sessionResults.filter(Boolean).length,
      endedByTimeout,
    }

    setTimeExpired(endedByTimeout)
    setComplete(true)
    mockPayload.current = payload
    void persistMockHistory(payload)
  }

  finishMockRef.current = finishMockInterview

  useEffect(() => {
    if (mode !== 'mock' || queue.length === 0 || complete) return
    const intervalId = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((deadlineAt.current - Date.now()) / 1000))
      setSecondsRemaining(remaining)
      if (remaining === 0 && !isSubmitting) finishMockRef.current(true)
    }, 1000)
    return () => window.clearInterval(intervalId)
  }, [mode, queue.length, complete, isSubmitting])

  function beginSession() {
    const available = questions.filter((question) => (focusQuestionId ? question.id === focusQuestionId : topic === 'All topics' || question.technology === topic) && (level === 'All levels' || question.level === level))
    const shuffled = [...available]
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1))
      ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
    }
    shuffled.splice(Math.min(focusQuestionId ? 1 : 10, shuffled.length))
    setQueue(shuffled)
    setCurrentIndex(0)
    setSelected(null)
    setGrade(null)
    setSessionResults([])
    setComplete(false)
    setTimeExpired(false)
    setError('')
    setSecondsRemaining(mode === 'mock' ? durationMinutes * 60 : 0)
    deadlineAt.current = mode === 'mock' ? Date.now() + durationMinutes * 60 * 1000 : 0
    mockSessionKey.current = mode === 'mock' ? crypto.randomUUID() : null
    mockStartedAt.current = mode === 'mock' ? Date.now() : 0
    mockSaveStarted.current = false
    mockPayload.current = null
    setHistoryStatus('idle')
    setHistoryError('')
    startedAt.current = performance.now()
  }

  async function checkAnswer() {
    if (!current || !selected || isSubmitting) return
    if (mode === 'mock' && (secondsRemaining <= 0 || Date.now() >= deadlineAt.current)) {
      finishMockInterview(true)
      return
    }
    setIsSubmitting(true)
    setError('')
    try {
      const result = await submitAnswer({ questionId: current.id, selectedAnswer: selected, responseMs: performance.now() - startedAt.current })
      setGrade(result)
      setSessionResults((previous) => [...previous, result.isCorrect])
      router.refresh()
    } catch {
      setError('We could not save this answer. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  function moveNext() {
    if (currentIndex >= queue.length - 1) {
      setComplete(true)
      return
    }
    setCurrentIndex((index) => index + 1)
    setSelected(null)
    setGrade(null)
    startedAt.current = performance.now()
  }

  if (complete) {
    const correctCount = sessionResults.filter(Boolean).length
    const score = sessionResults.length ? Math.round((correctCount / sessionResults.length) * 100) : 0
    const elapsedSeconds = mode === 'mock' ? durationMinutes * 60 - secondsRemaining : 0
    return <section className="page-content practice-page"><button className="back-link" onClick={onExit}><ArrowLeft size={15} /> Scorecard</button><div className="session-finish"><span className="finish-icon"><CircleCheck size={25} /></span><span className="eyebrow">{mode === 'mock' ? timeExpired ? 'CLOCK RAN OUT' : 'MOCK INTERVIEW COMPLETE' : 'SET COMPLETE'}</span><h1>{mode === 'mock' ? timeExpired ? 'Time is up.' : 'Interview complete.' : 'That’s a solid rep.'}</h1><p>{mode === 'mock' ? `You submitted ${sessionResults.length} ${sessionResults.length === 1 ? 'answer' : 'answers'} in ${formatClock(elapsedSeconds)}.` : `You answered ${sessionResults.length} ${sessionResults.length === 1 ? 'question' : 'questions'}.`}</p>{mode === 'mock' && historyStatus === 'saving' && <p className="history-save-note" role="status">Saving your round to history…</p>}{mode === 'mock' && historyStatus === 'saved' && <p className="history-save-note" role="status">Saved to your mock history.</p>}{mode === 'mock' && historyStatus === 'error' && <div className="history-save-error" role="alert"><span>{historyError}</span><button className="text-button" onClick={() => mockPayload.current && void persistMockHistory(mockPayload.current)}>Retry save</button></div>}<div className="finish-score"><span>{score}<small>%</small></span><span className="finish-divider" /><span><strong>{correctCount} / {sessionResults.length}</strong><small>correct answers</small></span></div><div className="finish-actions"><button className="button button-primary" onClick={beginSession}><RotateCcw size={16} /> {mode === 'mock' ? 'Run it again' : 'Another set'}</button><button className="button button-secondary" onClick={onExit} disabled={mode === 'mock' && historyStatus === 'saving'}>View my scorecard <ArrowRight size={15} /></button></div></div></section>
  }

  if (!current) {
    return <section className="page-content practice-page">
      <button className="back-link" onClick={onExit}><ArrowLeft size={15} /> Scorecard</button>
      <div className="practice-intro"><div className="eyebrow">THE PRACTICE ROOM <span className="eyebrow-dot" /></div><h1>Practice with intention.</h1><p>Choose your focus, answer from memory, then learn from the scorecard.</p></div>
      <div className="practice-start-grid">
        <div className="practice-setup panel">
          <span className="panel-kicker">BUILD A SET</span>
          <h2>Choose your next rep.</h2>
          <div className="mode-choice" role="group" aria-label="Choose practice mode">
            <button className={`mode-card ${mode === 'practice' ? 'mode-card-active' : ''}`} aria-pressed={mode === 'practice'} onClick={() => setMode('practice')}>
              <span className="mode-icon"><Sparkles size={16} /></span><span className="mode-copy"><strong>Practice set</strong><small>Learn with feedback after each answer.</small></span><span className="mode-radio" />
            </button>
            <button className={`mode-card ${mode === 'mock' ? 'mode-card-active' : ''}`} aria-pressed={mode === 'mock'} onClick={() => setMode('mock')}>
              <span className="mode-icon"><Clock3 size={16} /></span><span className="mode-copy"><strong>Timed mock</strong><small>One uninterrupted round against the clock.</small></span><span className="mode-radio" />
            </button>
          </div>
          {mode === 'mock' && <fieldset className="duration-fieldset"><legend>ROUND LENGTH</legend><div className="duration-options">{[5, 10, 15].map((minutes) => <button key={minutes} type="button" className={`duration-option ${durationMinutes === minutes ? 'duration-option-active' : ''}`} aria-pressed={durationMinutes === minutes} onClick={() => setDurationMinutes(minutes)}>{minutes}<small>min</small></button>)}</div></fieldset>}
          <div className="setup-fields"><label className="field-label">Topic<select value={topic} onChange={(event) => setTopic(event.target.value)}><option>All topics</option>{topics.map((item) => <option key={item}>{item}</option>)}</select></label><label className="field-label">Difficulty<select value={level} onChange={(event) => setLevel(event.target.value)}><option>All levels</option><option>Junior</option><option>Mid</option><option>Senior</option></select></label></div>
          <div className="set-summary"><span><BookIcon /></span><div><strong>{focusQuestionId ? 'One focused question' : mode === 'mock' ? '10-question mock interview' : 'Up to 10 questions'}</strong><small>{mode === 'mock' ? 'The clock starts when you begin and stops when time runs out.' : 'One answer at a time, with feedback after each.'}</small></div><span className="summary-count">{mode === 'mock' ? `${durationMinutes} min` : `${progress.attempts} answered`}</span></div>
          <button className="button button-primary begin-button" onClick={beginSession}>{mode === 'mock' ? <Clock3 size={16} /> : <Sparkles size={16} />}{mode === 'mock' ? 'Start timed mock' : 'Start this set'}<ArrowRight size={16} /></button>
        </div>
        <aside className="practice-aside"><div className="aside-icon"><Target size={19} /></div><span className="panel-kicker">YOUR CURRENT MARK</span><div className="aside-score">{progress.accuracy}<small>%</small></div><p>{progress.attempts ? `From ${progress.attempts} answers saved to your scorecard.` : 'Your first answer is the start of something measurable.'}</p><div className="aside-footer"><Clock3 size={14} /> {mode === 'mock' ? `${durationMinutes}-minute round` : 'Usually about 5 minutes'}</div></aside>
      </div>
    </section>
  }

  return <section className="page-content practice-page">
    <div className="practice-topline">
      <button className="back-link" onClick={mode === 'mock' ? () => finishMockInterview(false) : onExit}><ArrowLeft size={15} /> {mode === 'mock' ? 'End mock interview' : 'Leave practice'}</button>
      <div className="practice-topline-meta">
        {mode === 'mock' && <div className={`mock-clock ${secondsRemaining <= 60 ? 'mock-clock-warning' : ''}`} role="timer" aria-live="off" aria-label={`${Math.floor(secondsRemaining / 60)} minutes ${secondsRemaining % 60} seconds remaining`}><Clock3 size={14} /><span>{formatClock(secondsRemaining)}</span><small>remaining</small></div>}
        <span className="practice-tag"><Sparkles size={13} /> {current.technology}</span>
      </div>
    </div>
    <div className="question-progress"><div><span>QUESTION {String(currentIndex + 1).padStart(2, '0')}</span><strong> / {String(queue.length).padStart(2, '0')}</strong></div><div className="progress-track"><span style={{ width: `${((currentIndex + 1) / queue.length) * 100}%` }} /></div><span className="level-badge">{current.level}</span></div>
    <article className="question-card"><span className="question-label">TAKE A MOMENT. SAY IT OUT LOUD.</span><h1>{current.question}</h1><div className="answer-list" role="group" aria-label="Choose your answer">{current.options.map((option) => {
      const isSelected = selected === option.key
      const isCorrect = grade?.correctAnswer === option.key
      const isWrongSelection = grade && isSelected && !grade.isCorrect
      return <button key={option.key} disabled={Boolean(grade)} className={`answer-option ${isSelected ? 'answer-selected' : ''} ${grade && isCorrect ? 'answer-correct' : ''} ${isWrongSelection ? 'answer-wrong' : ''}`} onClick={() => setSelected(option.key)} aria-pressed={isSelected}><span className="option-key">{option.key}</span><span className="option-text">{option.text}</span>{grade && isCorrect && <CircleCheck size={18} className="option-result" />}{isWrongSelection && <CircleX size={18} className="option-result" />}</button>
    })}</div>
    {grade && <div className={`answer-feedback ${grade.isCorrect ? 'feedback-correct' : 'feedback-missed'}`} role="status"><span className="feedback-icon">{grade.isCorrect ? <Check size={17} /> : <CircleX size={17} />}</span><div><strong>{grade.isCorrect ? 'That’s right.' : `Not quite — ${grade.correctAnswer} is the answer.`}</strong><p>{grade.explanation}</p></div></div>}
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className="question-actions">{!grade ? <><span className="question-hint">Choose the best answer to reveal the score.</span><button className="button button-primary" disabled={!selected || isSubmitting} onClick={checkAnswer}>{isSubmitting ? 'Scoring…' : 'Check answer'}<ArrowRight size={16} /></button></> : <><span className="question-hint">Saved to your private scorecard.</span><button className="button button-primary" onClick={moveNext}>{currentIndex === queue.length - 1 ? 'Finish set' : 'Next question'}<ArrowRight size={16} /></button></>}</div>
    </article>
    <div className="practice-footnote"><span><ShieldCheckIcon /></span>Answer feedback is yours alone, and every attempt updates your progress.</div>
  </section>
}

function formatClock(seconds: number) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0')
  const remainingSeconds = (seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainingSeconds}`
}

function BookIcon() {
  return <span className="mini-book" aria-hidden="true">01</span>
}

function ShieldCheckIcon() {
  return <span className="mini-shield" aria-hidden="true">✓</span>
}
