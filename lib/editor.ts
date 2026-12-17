function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

export const STAGES = ['Draft', 'Ready', 'Published'] as const
export const EDIT_KEY = 'marketmate:unsaved-editor:v1'
export type PostStage = typeof STAGES[number]
export type JournalPost = { id: string; headline: string; body: string; channel: string; stage: PostStage; date: string }
export type PendingEdit<T extends JournalPost = JournalPost> = { value: T; original: T }

export function moveDay(value: string, days: number) {
  const date = new Date(value + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function weekStart(value: string) {
  const day = new Date(value + 'T12:00:00Z').getUTCDay()
  return moveDay(value, -((day + 6) % 7))
}

export function weekDays(value: string) {
  return Array.from({ length: 7 }, (_, i) => moveDay(weekStart(value), i))
}

export function pendingEdition(raw: string | null, channels: readonly string[]): PendingEdit | null {
  if (!raw) return null
  const parsed = JSON.parse(raw) as PendingEdit
  const valid = (value: JournalPost) => value && typeof value.id === 'string' && value.id.length <= 80 &&
    typeof value.headline === 'string' && value.headline.length <= 120 && typeof value.body === 'string' && value.body.length <= 15000 &&
    channels.includes(value.channel) && STAGES.includes(value.stage) && (value.date === '' || validDate(value.date))
  if (!parsed || !valid(parsed.value) || !valid(parsed.original) || parsed.value.id !== parsed.original.id) throw new Error('Invalid in-progress edit')
  return parsed
}

export function editChanged<T extends JournalPost>(value: T, original: T) {
  return (['id', 'headline', 'body', 'channel', 'stage', 'date'] as const).some(key => value[key] !== original[key])
}
