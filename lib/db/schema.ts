import { pgTable, bigserial, integer, text, boolean, timestamp } from 'drizzle-orm/pg-core'

export const questionAttempts = pgTable('question_attempt', {
  id: bigserial('id', { mode: 'number' }).primaryKey(),
  userId: text('userId').notNull(),
  questionId: integer('questionId').notNull(),
  selectedAnswer: text('selectedAnswer').notNull(),
  isCorrect: boolean('isCorrect').notNull(),
  responseMs: integer('responseMs').notNull().default(0),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
})
