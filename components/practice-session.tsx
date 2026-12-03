'use client'

import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Clock3, RotateCcw, Sparkles, Target } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { submitAnswer } from '@/app/actions/practice'
import type { publicQuestions } from '@/lib/questions'

type Question = (typeof publicQuestions)[number]
type Progress = { attempts: number; accuracy: number }
type Grade = { isCorrect: boolean; correctAnswer: string; explanation: string }

export function PracticeSession({ questions, topics, initialTopic, focusQuestionId, progress, onExit }: { questions: Question[]; topics: string[]; initialTopic: string; focusQuestionId?: number; progress: Progress; onExit: () => void }) {
  const router = useRouter()
  const [topic, setTopic] = useState(initialTopic)
  const [level, setLevel] = useState('All levels')
  const [queue, setQueue] = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const [grade, setGrade] = useState<Grade | null>(null)
  const [sessionResults, setSessionResults] = useState<boolean[]>([])
  const [complete, setComplete] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const startedAt = useRef(0)
  const current = queue[currentIndex]

  function beginSession() {
    const available = questions.filter((question) => (focusQuestionId ? question.id === focusQuestionId : topic === 'All topics' || question.technology === topic) && (level === 'All levels' || question.level === level))
    const shuffled = [...available].sort(() => Math.random() - 0.5).slice(0, Math.min(focusQuestionId ? 1 : 10, available.length))
    setQueue(shuffled)
    setCurrentIndex(0)
    setSelected(null)
    setGrade(null)
    setSessionResults([])
    setComplete(false)
    setError('')
    startedAt.current = performance.now()
  }

  async function checkAnswer() {
    if (!current || !selected || isSubmitting) return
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
    const score = sessionResults.length ? Math.round((sessionResults.filter(Boolean).length / sessionResults.length) * 100) : 0
    return <section className="page-content practice-page"><button className="back-link" onClick={onExit}><ArrowLeft size={15} /> Scorecard</button><div className="session-finish"><span className="finish-icon"><CircleCheck size={25} /></span><span className="eyebrow">SET COMPLETE</span><h1>That&apos;s a solid rep.</h1><p>You answered {sessionResults.length} {sessionResults.length === 1 ? 'question' : 'questions'} and scored {score}%.</p><div className="finish-score"><span>{score}<small>%</small></span><span className="finish-divider" /><span><strong>{sessionResults.filter(Boolean).length} / {sessionResults.length}</strong><small>correct answers</small></span></div><div className="finish-actions"><button className="button button-primary" onClick={beginSession}><RotateCcw size={16} /> Another set</button><button className="button button-secondary" onClick={onExit}>View my scorecard <ArrowRight size={15} /></button></div></div></section>
  }

  if (!current) {
    return <section className="page-content practice-page">
      <button className="back-link" onClick={onExit}><ArrowLeft size={15} /> Scorecard</button>
      <div className="practice-intro"><div className="eyebrow">THE PRACTICE ROOM <span className="eyebrow-dot" /></div><h1>Practice with intention.</h1><p>Choose your focus, answer from memory, then learn from the scorecard.</p></div>
      <div className="practice-start-grid">
        <div className="practice-setup panel"><span className="panel-kicker">BUILD A SET</span><h2>Choose your next rep.</h2><div className="setup-fields"><label className="field-label">Topic<select value={topic} onChange={(event) => setTopic(event.target.value)}><option>All topics</option>{topics.map((item) => <option key={item}>{item}</option>)}</select></label><label className="field-label">Difficulty<select value={level} onChange={(event) => setLevel(event.target.value)}><option>All levels</option><option>Junior</option><option>Mid</option><option>Senior</option></select></label></div><div className="set-summary"><span><BookIcon /></span><div><strong>{focusQuestionId ? 'One focused question' : 'Up to 10 questions'}</strong><small>One answer at a time, with feedback after each.</small></div><span className="summary-count">{progress.attempts} answered so far</span></div><button className="button button-primary begin-button" onClick={beginSession}><Sparkles size={16} /> Start this set <ArrowRight size={16} /></button></div>
        <aside className="practice-aside"><div className="aside-icon"><Target size={19} /></div><span className="panel-kicker">YOUR CURRENT MARK</span><div className="aside-score">{progress.accuracy}<small>%</small></div><p>{progress.attempts ? `From ${progress.attempts} answers saved to your scorecard.` : 'Your first answer is the start of something measurable.'}</p><div className="aside-footer"><Clock3 size={14} /> Usually about 5 minutes</div></aside>
      </div>
    </section>
  }

  return <section className="page-content practice-page">
    <div className="practice-topline"><button className="back-link" onClick={onExit}><ArrowLeft size={15} /> Leave practice</button><span className="practice-tag"><Sparkles size={13} /> {current.technology}</span></div>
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

function BookIcon() {
  return <span className="mini-book" aria-hidden="true">01</span>
}

function ShieldCheckIcon() {
  return <span className="mini-shield" aria-hidden="true">✓</span>
}
