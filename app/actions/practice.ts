'use server'

import { headers } from 'next/headers'
import { and, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { questionAttempts } from '@/lib/db/schema'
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
