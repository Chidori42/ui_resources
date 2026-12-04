import { pgTable, bigserial, integer, text, boolean, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'

export const questionAttempts = pgTable('question_attempt', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: text('userId').notNull(),
  questionId: integer('questionId').notNull(),
  selectedAnswer: text('selectedAnswer').notNull(),
  isCorrect: boolean('isCorrect').notNull(),
  responseMs: integer('responseMs').notNull().default(0),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})

export const scoreTargets = pgTable('score_target', {
  userId: text('userId').primaryKey(),
  targetScore: integer('targetScore').notNull().default(80),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const mockInterviews = pgTable('mock_interview', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: text('userId').notNull(),
  sessionKey: text('sessionKey').notNull(),
  topic: text('topic').notNull(),
  level: text('level').notNull(),
  plannedSeconds: integer('plannedSeconds').notNull(),
  elapsedSeconds: integer('elapsedSeconds').notNull(),
  questionCount: integer('questionCount').notNull(),
  answeredCount: integer('answeredCount').notNull(),
  correctCount: integer('correctCount').notNull(),
  score: integer('score').notNull(),
  endedByTimeout: boolean('endedByTimeout').notNull().default(false),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
}, (table) => [
  uniqueIndex('mock_interview_user_session_unique').on(table.userId, table.sessionKey),
])
