import { desc, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { Dashboard } from '@/components/dashboard'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { mockInterviews, questionAttempts, scoreTargets } from '@/lib/db/schema'
import { publicQuestions, questionBank } from '@/lib/questions'

function makeWeeklyData(rows: { isCorrect: boolean; createdAt: Date }[]) {
  const today = new Date()
  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (6 - index))
    date.setHours(0, 0, 0, 0)
    const dayRows = rows.filter((row) => {
      const stamp = new Date(row.createdAt)
      return stamp.getFullYear() === date.getFullYear() && stamp.getMonth() === date.getMonth() && stamp.getDate() === date.getDate()
    })
    const correct = dayRows.filter((row) => row.isCorrect).length
    return {
      day: date.toLocaleDateString('en-US', { weekday: 'short' }),
      accuracy: dayRows.length ? Math.round((correct / dayRows.length) * 100) : 0,
      attempts: dayRows.length,
    }
  })
  return dates
}

export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  const [rows, mockHistoryRows, scoreTargetRows] = await Promise.all([
    db
      .select({ questionId: questionAttempts.questionId, isCorrect: questionAttempts.isCorrect, createdAt: questionAttempts.createdAt })
      .from(questionAttempts)
      .where(eq(questionAttempts.userId, session.user.id))
      .orderBy(desc(questionAttempts.createdAt))
      .limit(500),
    db
      .select({
        id: mockInterviews.id,
        topic: mockInterviews.topic,
        level: mockInterviews.level,
        plannedSeconds: mockInterviews.plannedSeconds,
        elapsedSeconds: mockInterviews.elapsedSeconds,
        questionCount: mockInterviews.questionCount,
        answeredCount: mockInterviews.answeredCount,
        correctCount: mockInterviews.correctCount,
        score: mockInterviews.score,
        endedByTimeout: mockInterviews.endedByTimeout,
        createdAt: mockInterviews.createdAt,
      })
      .from(mockInterviews)
      .where(eq(mockInterviews.userId, session.user.id))
      .orderBy(desc(mockInterviews.createdAt))
      .limit(500),
    db
      .select({ targetScore: scoreTargets.targetScore })
      .from(scoreTargets)
      .where(eq(scoreTargets.userId, session.user.id))
      .limit(1),
  ])

  const mockHistory = mockHistoryRows.map((item) => ({
    ...item,
    createdAt: item.createdAt.toISOString(),
    date: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(item.createdAt),
  }))
  const personalTarget = scoreTargetRows[0]?.targetScore ?? 80

  const topicMap = new Map<string, { attempted: number; correct: number }>()
  for (const row of rows) {
    const topic = questionBank.find((question) => question.id === row.questionId)?.technology ?? 'Other'
    const current = topicMap.get(topic) ?? { attempted: 0, correct: 0 }
    current.attempted += 1
    current.correct += row.isCorrect ? 1 : 0
    topicMap.set(topic, current)
  }

  const attempts = rows.length
  const correct = rows.filter((row) => row.isCorrect).length
  const progress = {
    attempts,
    correct,
    accuracy: attempts ? Math.round((correct / attempts) * 100) : 0,
    weekly: makeWeeklyData(rows),
    topics: [...topicMap.entries()].map(([technology, value]) => ({
      technology,
      attempted: value.attempted,
      accuracy: Math.round((value.correct / value.attempted) * 100),
    })).sort((a, b) => a.accuracy - b.accuracy),
    lastQuestionId: rows[0]?.questionId ?? null,
    recent: rows.slice(0, 4).map((row) => {
      const question = questionBank.find((item) => item.id === row.questionId)
      return {
        questionId: row.questionId,
        technology: question?.technology ?? 'Interview practice',
        question: question?.question ?? 'Interview question',
        isCorrect: row.isCorrect,
        date: new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(row.createdAt),
      }
    }),
  }

  return <Dashboard displayName={session.user.name || session.user.email.split('@')[0]} questions={publicQuestions} progress={progress} mockHistory={mockHistory} scoreTarget={personalTarget} />
}
