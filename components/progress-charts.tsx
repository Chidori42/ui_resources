'use client'

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

type WeeklyPoint = { day: string; accuracy: number; attempts: number }
type TopicPoint = { technology: string; accuracy: number; attempted: number }

const tooltipStyle = {
  border: '1px solid var(--line)',
  borderRadius: 10,
  backgroundColor: 'var(--surface)',
  color: 'var(--ink)',
  fontSize: 12,
  boxShadow: '0 8px 24px rgba(20, 41, 43, .08)',
}

export function WeeklyAccuracyChart({ data }: { data: WeeklyPoint[] }) {
  const hasData = data.some((point) => point.attempts > 0)
  return (
    <div className="chart-frame" role="img" aria-label="Accuracy by day over the past week">
      {!hasData && <div className="chart-empty">Your first answer starts the trend line.</div>}
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 6, left: -22, bottom: 0 }}>
          <defs><linearGradient id="scoreWash" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--teal)" stopOpacity={0.22} /><stop offset="100%" stopColor="var(--teal)" stopOpacity={0} /></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 5" />
          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} dy={8} />
          <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={(value) => `${value}%`} />
          <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${Number(value)}%`, 'Accuracy']} />
          <Area type="monotone" dataKey="accuracy" stroke="var(--teal)" strokeWidth={2.5} fill="url(#scoreWash)" dot={{ r: 3, fill: 'var(--teal)', stroke: 'var(--surface)', strokeWidth: 2 }} activeDot={{ r: 5 }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function TopicAccuracyChart({ data }: { data: TopicPoint[] }) {
  const visibleData = data.filter((point) => point.attempted > 0).slice(0, 6)
  return (
    <div className="topic-chart-frame" role="img" aria-label="Accuracy by interview topic">
      {visibleData.length === 0 ? <div className="chart-empty chart-empty-topics">Practice a topic to see its score here.</div> : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={visibleData} layout="vertical" margin={{ top: 2, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid horizontal={false} stroke="var(--line)" />
            <XAxis type="number" domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={(value) => `${value}%`} />
            <YAxis type="category" dataKey="technology" width={112} axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 10 }} />
            <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${Number(value)}%`, 'Accuracy']} />
            <Bar dataKey="accuracy" fill="var(--teal)" radius={[0, 5, 5, 0]} barSize={12} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
