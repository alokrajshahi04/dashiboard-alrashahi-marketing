export const CHANNELS = ['LinkedIn', 'Instagram', 'X', 'Newsletter', 'Blog'] as const
export type Channel = typeof CHANNELS[number]
export type Sprint = { project: string; audience: string; change: string; date: string; channel: Channel }
export type SprintItem = { title: string; body: string; date: string; label: 'Before launch' | 'Launch' | 'Follow up'; channel: Channel; stage: 'Draft' }

function shift(value: string, days: number) {
  const day = new Date(value + 'T12:00:00Z')
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

export function canBuild(spec: Sprint) {
  if (!spec.project.trim() || spec.project.length > 70 || !spec.audience.trim() || spec.audience.length > 100 ||
    !spec.change.trim() || spec.change.length > 270 || !CHANNELS.includes(spec.channel) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(spec.date) || spec.date < '2000-01-03' || spec.date > '9999-12-28') return false
  const day = new Date(spec.date + 'T00:00:00Z')
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0, 10) === spec.date
}

export function buildSprint(spec: Sprint): SprintItem[] {
  if (!canBuild(spec)) return []
  const project = spec.project.trim()
  const audience = spec.audience.trim()
  const change = spec.change.trim()
  const common = { channel: spec.channel, stage: 'Draft' as const }
  return [
    { ...common, label: 'Before launch', date: shift(spec.date, -2), title: project + ' / the problem',
      body: 'For ' + audience + ': what is the most frustrating part of your current workflow?\n\nI’m working on ' + project + '. This is the change I want to show: ' + change },
    { ...common, label: 'Launch', date: spec.date, title: project + ' / demo day',
      body: 'I built ' + project + ' for ' + audience + '.\n\n' + change + '\n\n[Add a live demo or a verified link before posting.]' },
    { ...common, label: 'Follow up', date: shift(spec.date, 3), title: project + ' / ask for feedback',
      body: 'If you tried ' + project + ', where did you get stuck?\n\nI’m especially interested in how ' + audience + ' would use it in a real week. One honest note is more useful than a like.' },
  ]
}
