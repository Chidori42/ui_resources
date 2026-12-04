'use server'

import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { mockInterviews, questionAttempts, scoreTargets } from '@/lib/db/schema'
import { questionBank } from '@/lib/questions'

export async function submitAnswer(input: { questionId: number; selectedAnswer: string; responseMs: number }) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')

  if (
    !input ||
    !Number.isInteger(input.questionId) ||
    !['A', 'B', 'C', 'D'].includes(input.selectedAnswer) ||
    !Number.isFinite(input.responseMs)
  ) {
    throw new Error('Invalid answer')
  }

  const question = questionBank.find((item) => item.id === input.questionId)
  if (!question) throw new Error('Invalid answer')

  const responseMs = Math.max(0, Math.min(Math.floor(input.responseMs), 60 * 60 * 1000))
  const isCorrect = question.correctAnswer === input.selectedAnswer

  await db.insert(questionAttempts).values({
    userId: session.user.id,
    questionId: question.id,
    selectedAnswer: input.selectedAnswer,
    isCorrect,
    responseMs,
  })

  return {
    isCorrect,
    correctAnswer: question.correctAnswer,
    explanation: question.explanation,
  }
}

export async function saveMockInterview(input: {
  sessionKey: string
  topic: string
  level: string
  plannedSeconds: number
  elapsedSeconds: number
  questionCount: number
  answeredCount: number
  correctCount: number
  endedByTimeout: boolean
}) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')

  const validTopics = new Set(questionBank.map((item) => item.technology))
  validTopics.add('All topics')
  const validLevels = new Set(['All levels', 'Junior', 'Mid', 'Senior'])
  const validDurations = new Set([300, 600, 900])

  if (
    !input ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.sessionKey) ||
    !validTopics.has(input.topic) ||
    !validLevels.has(input.level) ||
    !validDurations.has(input.plannedSeconds) ||
    !Number.isInteger(input.elapsedSeconds) || input.elapsedSeconds < 0 || input.elapsedSeconds > input.plannedSeconds ||
    !Number.isInteger(input.questionCount) || input.questionCount < 1 || input.questionCount > 10 ||
    !Number.isInteger(input.answeredCount) || input.answeredCount < 0 || input.answeredCount > input.questionCount ||
    !Number.isInteger(input.correctCount) || input.correctCount < 0 || input.correctCount > input.answeredCount ||
    typeof input.endedByTimeout !== 'boolean'
  ) {
    throw new Error('Invalid mock interview')
  }

  const score = input.answeredCount ? Math.round((input.correctCount / input.answeredCount) * 100) : 0

  await db.insert(mockInterviews).values({
    userId: session.user.id,
    sessionKey: input.sessionKey,
    topic: input.topic,
    level: input.level,
    plannedSeconds: input.plannedSeconds,
    elapsedSeconds: input.elapsedSeconds,
    questionCount: input.questionCount,
    answeredCount: input.answeredCount,
    correctCount: input.correctCount,
    score,
    endedByTimeout: input.endedByTimeout,
  }).onConflictDoNothing()

  return { saved: true }
}

export async function saveScoreTarget(targetScore: number) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  if (!Number.isInteger(targetScore) || targetScore < 50 || targetScore > 100 || targetScore % 5 !== 0) {
    throw new Error('Invalid score target')
  }

  await db.insert(scoreTargets).values({
    userId: session.user.id,
    targetScore,
    updatedAt: new Date(),
  }).onConflictDoUpdate({
    target: scoreTargets.userId,
    set: { targetScore, updatedAt: new Date() },
  })

  return { targetScore }
}
