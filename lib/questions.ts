import sourceQuestions from '@/data/interview-questions.json'

export type AnswerKey = 'A' | 'B' | 'C' | 'D'

export type InterviewQuestion = {
  id: number
  technology: string
  level: 'Junior' | 'Mid' | 'Senior'
  question: string
  options: { key: AnswerKey; text: string }[]
  correctAnswer: AnswerKey
  explanation: string
}

const importedQuestions: InterviewQuestion[] = sourceQuestions.map((item) => ({
  id: item.id,
  technology: item.technology,
  level: item.level as InterviewQuestion['level'],
  question: item.question,
  options: [
    { key: 'A', text: item.option_a },
    { key: 'B', text: item.option_b },
    { key: 'C', text: item.option_c },
    { key: 'D', text: item.option_d },
  ],
  correctAnswer: item.correct_answer as AnswerKey,
  explanation: item.explanation,
}))

const additionalQuestions: InterviewQuestion[] = [
  {
    id: 81,
    technology: 'Behavioral interviews',
    level: 'Junior',
    question: 'When answering a behavioral question, what does the STAR framework help you do?',
    options: [
      { key: 'A', text: 'Structure an example as Situation, Task, Action, Result' },
      { key: 'B', text: 'Summarize your skills, title, availability, and references' },
      { key: 'C', text: 'Compare salary, team, expectations, and role' },
      { key: 'D', text: 'Explain a system design from storage to deployment' },
    ],
    correctAnswer: 'A',
    explanation: 'STAR keeps an answer concrete: set the context, clarify your responsibility, explain what you did, and close with the outcome.',
  },
  {
    id: 82,
    technology: 'Behavioral interviews',
    level: 'Mid',
    question: 'A project you owned missed an important deadline. What is the strongest interview response?',
    options: [
      { key: 'A', text: 'Focus on why another team caused the delay' },
      { key: 'B', text: 'Describe your part, the trade-offs, how you communicated, and what changed afterward' },
      { key: 'C', text: 'Skip the result and move on quickly' },
      { key: 'D', text: 'Say that deadlines are never predictable' },
    ],
    correctAnswer: 'B',
    explanation: 'A thoughtful answer demonstrates ownership, communication, and learning without assigning blame.',
  },
  {
    id: 83,
    technology: 'System design',
    level: 'Mid',
    question: 'What is a useful first step when a system-design prompt is underspecified?',
    options: [
      { key: 'A', text: 'Choose a database and start drawing tables' },
      { key: 'B', text: 'Ask clarifying questions and agree on functional and scale requirements' },
      { key: 'C', text: 'Describe every cloud product you know' },
      { key: 'D', text: 'Optimize the design before defining the workload' },
    ],
    correctAnswer: 'B',
    explanation: 'Shared requirements make later architecture choices explainable and keep the discussion focused on the actual problem.',
  },
  {
    id: 84,
    technology: 'System design',
    level: 'Mid',
    question: 'A read-heavy service has a frequently requested public catalog. Which change can reduce repeated database reads?',
    options: [
      { key: 'A', text: 'Add a cache with an explicit freshness and invalidation strategy' },
      { key: 'B', text: 'Move every read to a background job' },
      { key: 'C', text: 'Use a larger connection pool for every request' },
      { key: 'D', text: 'Make every response strongly consistent across regions' },
    ],
    correctAnswer: 'A',
    explanation: 'Caching can lower database load and latency, but the design must define TTLs, invalidation, and acceptable staleness.',
  },
  {
    id: 85,
    technology: 'System design',
    level: 'Senior',
    question: 'A queue consumer may process the same message more than once. How should a side-effecting handler be designed?',
    options: [
      { key: 'A', text: 'Assume the queue will deliver each message exactly once' },
      { key: 'B', text: 'Make processing idempotent using a stable operation or message identifier' },
      { key: 'C', text: 'Increase the visibility timeout indefinitely' },
      { key: 'D', text: 'Acknowledge before doing any work' },
    ],
    correctAnswer: 'B',
    explanation: 'At-least-once delivery is common; idempotency makes retries safe when a worker crashes or a message is redelivered.',
  },
  {
    id: 86,
    technology: 'Communication',
    level: 'Junior',
    question: 'You do not know the answer to a technical interview question. What is the most useful next move?',
    options: [
      { key: 'A', text: 'Guess confidently and avoid mentioning uncertainty' },
      { key: 'B', text: 'Explain what you know, state your assumptions, and reason toward a possible answer' },
      { key: 'C', text: 'Ask to skip every follow-up question' },
      { key: 'D', text: 'Change the subject to a project you liked' },
    ],
    correctAnswer: 'B',
    explanation: 'Clear reasoning and honest assumptions let an interviewer understand how you approach unfamiliar problems.',
  },
  {
    id: 87,
    technology: 'Behavioral interviews',
    level: 'Senior',
    question: 'How can you describe a disagreement with a teammate constructively?',
    options: [
      { key: 'A', text: 'Explain why their approach was obviously wrong' },
      { key: 'B', text: 'Describe the shared goal, the evidence you compared, how you aligned, and the outcome' },
      { key: 'C', text: 'Avoid mentioning the resolution' },
      { key: 'D', text: 'Say that you always defer to the most senior person' },
    ],
    correctAnswer: 'B',
    explanation: 'Strong examples show respectful collaboration and decision-making, not a contest over who was right.',
  },
  {
    id: 88,
    technology: 'System design',
    level: 'Senior',
    question: 'A service needs to keep accepting writes during a downstream outage. What should the design clarify first?',
    options: [
      { key: 'A', text: 'How to buffer work safely, bound the queue, and recover or reject when capacity is reached' },
      { key: 'B', text: 'How to retry forever at maximum speed' },
      { key: 'C', text: 'How to remove all timeouts' },
      { key: 'D', text: 'How to ignore downstream failures in metrics' },
    ],
    correctAnswer: 'A',
    explanation: 'Durable buffering needs explicit backpressure, retry limits, observability, and a recovery strategy to avoid cascading failure.',
  },
]

export const questionBank = [...importedQuestions, ...additionalQuestions]

export const publicQuestions = questionBank.map(({ correctAnswer: _answer, explanation: _explanation, ...question }) => question)
