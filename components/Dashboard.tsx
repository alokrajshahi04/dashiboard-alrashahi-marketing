'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, Layers3, Check, Copy, Download, Feather, Plus, Search, Trash2 } from 'lucide-react'
import { createCalendar, validDate } from '@/lib/calendar'
import { CHANNELS, type Channel, type SprintItem } from '@/lib/sprint'
import { EDIT_KEY, STAGES, type PostStage, type PendingEdit, editChanged, moveDay, pendingEdition, weekDays, weekStart } from '@/lib/editor'
import CampaignBuilder from './CampaignBuilder'
import styles from './Dashboard.module.css'

const KEY = 'marketmate:posts:v1'
type Post = { id: string; headline: string; body: string; channel: Channel; stage: PostStage; date: string }

function localDay() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

function blank(date: string): Post {
  return { id: '', headline: '', body: '', channel: 'LinkedIn', stage: 'Draft', date }
}

function readPosts(): Post[] {
  const posts = JSON.parse(localStorage.getItem(KEY) ?? '[]')
  if (!Array.isArray(posts) || !posts.every(p => p && typeof p.id === 'string' &&
    typeof p.headline === 'string' && typeof p.body === 'string' && CHANNELS.includes(p.channel) &&
    STAGES.includes(p.stage) && validDate(p.date))) throw new Error('Invalid posts')
  return posts
}

const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' })
const dayName = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
function dateValue(value: string) { return new Date(value + 'T12:00:00Z') }

export default function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([])
  const [ready, setReady] = useState(false)
  const [post, setPost] = useState<Post | null>(null)
  const [recovery, setRecovery] = useState<PendingEdit<Post> | null>(null)
  const [editorFallback, setEditorFallback] = useState(false)
  const [trash, setTrash] = useState<Post | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<PostStage | 'All'>('All')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'week' | 'all'>('week')
  const [week, setWeek] = useState('')
  const [day, setDay] = useState('')
  const editor = useRef<HTMLDialogElement>(null)
  const campaign = useRef<HTMLDialogElement>(null)
  const [campaignMode, setCampaignMode] = useState<'sample' | 'blank' | null>(null)
  const snapshot = useRef('')
  const original = useRef<Post | null>(null)

  useEffect(() => {
    try {
      const saved = readPosts()
      snapshot.current = JSON.stringify(saved)
      setPosts(saved)
      const now = localDay()
      const next = saved.map(p => p.date).filter(date => date >= now).sort()[0]
      setWeek(weekStart(next ?? now))
      setReady(true)
    } catch {
      setError('This browser could not read the planner. Saved data has not been overwritten.')
    }
    try {
      const pending = pendingEdition(sessionStorage.getItem(EDIT_KEY), CHANNELS)
      if (pending) setRecovery(pending as PendingEdit<Post>)
    } catch {
      // Recovery is optional and must not block access to the saved plan.
    }
  }, [])

  function persist(next: Post[]) {
    try {
      if (JSON.stringify(readPosts()) !== snapshot.current) {
        setError('Another tab changed this planner. Reload to open the current version; this tab has not saved over it.')
        return false
      }
      const data = JSON.stringify(next)
      localStorage.setItem(KEY, data)
      snapshot.current = data
      setPosts(next)
      setError('')
      return true
    } catch {
      setError('Could not save in this browser. Your edit is still open. Download a copy or retry after checking storage.')
      return false
    }
  }

  function clearRecovery() {
    setRecovery(null)
    try { sessionStorage.removeItem(EDIT_KEY) } catch { /* No recoverable data was written. */ }
  }

  function edit(value: Post, base: Post = value) {
    if (recovery && (value !== recovery.value) && !window.confirm('Replace the saved in-progress edit? Choose Cancel to keep it.')) return
    if (value !== recovery?.value) clearRecovery()
    setEditorFallback(false)
    setError('')
    setNotice('')
    original.current = base
    setPost(value)
    editor.current?.showModal()
  }

  function draft(patch: Partial<Post>) {
    if (!post || !original.current) return
    const next = {...post, ...patch}
    setPost(next)
    if (!editChanged(next, original.current)) { clearRecovery(); return }
    const current = { value: next, original: original.current }
    setRecovery(current)
    try {
      sessionStorage.setItem(EDIT_KEY, JSON.stringify(current))
      setEditorFallback(false)
    } catch { setEditorFallback(true) }
  }

  function closeEditor() {
    if (post && original.current && editChanged(post, original.current) && editorFallback &&
      !window.confirm('This browser could not save recovery data. Close the editor and lose these changes?')) return
    editor.current?.close()
  }

  function openSprint(sample: boolean) {
    setError('')
    setCampaignMode(sample ? 'sample' : 'blank')
    campaign.current?.showModal()
  }

  function addSprint(items: SprintItem[]) {
    const added = items.map((item): Post => ({
      id: crypto.randomUUID(), headline: item.title, body: item.body,
      channel: item.channel, date: item.date, stage: item.stage,
    }))
    if (!persist([...posts, ...added])) return false
    setFilter('Draft')
    setQuery('')
    setMode('all')
    setDay('')
    setNotice('Three drafts added. Review the caption and link on each before posting.')
    campaign.current?.close()
    return true
  }

  function save(event: { preventDefault: () => void }, asCopy = false) {
    event.preventDefault()
    if (!post || !post.headline.trim() || !post.body.trim() || !validDate(post.date)) return
    if (!asCopy && post.id && (!original.current || !posts.some(p => p.id === post.id && !editChanged(p, original.current as Post)))) {
      setError('The original post changed or was removed. Save this recovered edit as a new post to keep both versions.')
      return
    }
    const saved = { ...post, headline: post.headline.trim(), body: post.body.trim(),
      id: asCopy ? crypto.randomUUID() : post.id || crypto.randomUUID() }
    if (persist([...posts.filter(p => p.id !== saved.id), saved])) {
      clearRecovery()
      setFilter('All')
      setQuery('')
      if (mode === 'week') { setWeek(weekStart(saved.date)); if (day && day !== saved.date) setDay(saved.date) }
      setNotice('Saved to ' + formatDay(saved.date) + ' on this device.')
      editor.current?.close()
    }
  }

  function remove(value: Post) {
    if (persist(posts.filter(p => p.id !== value.id))) {
      clearRecovery()
      setTrash(value)
      setNotice('Post removed.')
      editor.current?.close()
    }
  }

  function undo() {
    if (trash && persist([...posts, trash])) {
      setTrash(null)
      setNotice('Post restored.')
    }
  }

  const dates = week ? weekDays(week) : []
  const inPeriod = mode === 'all' ? posts : posts.filter(p => dates.includes(p.date) && (!day || p.date === day))
  const visible = inPeriod.filter(p => (filter === 'All' || p.stage === filter) &&
    [p.headline, p.channel, p.body, p.date].some(s => s.toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a,b) => a.date.localeCompare(b.date) || a.headline.localeCompare(b.headline))
  const groups = Array.from(new Set(visible.map(p => p.date)))
  const periodLabel = mode === 'all' ? 'All dates' : day ? formatDay(day) : dates.length ? shortDate.format(dateValue(dates[0])) + ' to ' + shortDate.format(dateValue(dates[6])) : 'This week'
  const today = ready ? localDay() : ''
  const composeDate = day || (dates.includes(today) ? today : week) || today

  function formatDay(value: string) {
    return fullDate.format(dateValue(value))
  }

  function goDay(value: string, select = false) {
    setWeek(weekStart(value)); setDay(select ? value : ''); setMode('week')
  }

  function download(text: string, type: string, extension: string, filename = 'content-plan-' + localDay()) {
    const file = URL.createObjectURL(new Blob([text], { type }))
    const anchor = document.createElement('a')
    anchor.href = file
    anchor.download = filename + extension
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(file), 5000)
  }

  function exportPlan() {
    const text = visible.map(p => [p.date + '  /  ' + p.channel + '  /  ' + p.stage, p.headline, '', p.body].join('\n')).join('\n\n--------------------\n\n')
    download(text, 'text/plain;charset=utf-8', '.txt')
    setNotice('Caption plan exported for ' + visible.length + ' shown posts.')
  }

  function exportCalendar() {
    try {
      download(createCalendar(visible), 'text/calendar;charset=utf-8', '.ics')
      setNotice('Calendar exported for ' + visible.length + ' shown posts. Captions are not included.')
    } catch {
      setNotice('Could not create a calendar file. You can still export your text plan.')
    }
  }

  async function copy(value: Post) {
    try { await navigator.clipboard.writeText(value.body); setNotice('Caption copied.') }
    catch { setNotice('Could not copy automatically. Open the post to select its text.') }
  }

  return <div className={styles.desk}>
    <header><strong><Feather size={24} aria-hidden /> MarketMate</strong><span className={styles.local}>BROWSER-LOCAL PLANNER</span></header>
    <div className={styles.intro}>
      <div><p className={styles.kicker}>Editorial calendar</p><h1>Make time to ship<span>.</span></h1>
        <p>Plan a week of posts. Set a date, review the copy, then publish it yourself.</p></div>
      <div className={styles.compose}>
        <button onClick={()=>openSprint(false)} disabled={!ready}><Layers3 size={18} aria-hidden /> Launch sprint</button>
        <button className={styles.new} onClick={() => edit(blank(composeDate))} disabled={!ready}><Plus size={18} aria-hidden /> New post</button>
      </div>
    </div>
    {recovery && !post && <aside className={styles.recovery} aria-label="Recovered edit">
      <div><strong>Unfinished edit</strong><p>{recovery.value.headline || 'Untitled post'} · saved to this tab{editorFallback ? ' in memory' : ' for recovery'}</p></div>
      <button onClick={() => edit(recovery.value, recovery.original)}>Resume editing</button>
      <button onClick={() => { if (window.confirm('Discard the in-progress edit? Saved posts won’t change.')) clearRecovery() }}>Discard edit</button>
    </aside>}
    <section className={styles.calendar} aria-label="Editorial dates">
      <div className={styles.calendarHead}>
        <div><p className={styles.kicker}>Date range</p><h2>{periodLabel}</h2></div>
        <div className={styles.dateControls}>
          {mode === 'week' && <><button disabled={!week} className={styles.icon} aria-label="Previous week" onClick={() => goDay(moveDay(week, -7))}><ChevronLeft size={18} aria-hidden /></button>
            <button disabled={!week} className={styles.icon} aria-label="Next week" onClick={() => goDay(moveDay(week, 7))}><ChevronRight size={18} aria-hidden /></button>
            <button disabled={!ready} onClick={() => goDay(localDay())}>This week</button></>}
          <button disabled={!ready} aria-pressed={mode === 'all'} onClick={() => {setMode(mode === 'all' ? 'week' : 'all');setDay('')}}>{mode === 'all' ? 'Back to week' : 'All dates'}</button>
        </div>
      </div>
      {mode === 'week' && <div className={styles.days} role="group" aria-label="Filter to a day">
        {dates.map(date => {
          const count = posts.filter(p => p.date === date).length
          return <button key={date} type="button" aria-pressed={day === date} aria-current={date === today ? 'date' : undefined}
            aria-label={formatDay(date) + ', ' + count + (count === 1 ? ' post' : ' posts')}
            onClick={() => setDay(day === date ? '' : date)}>
            <small>{dayName.format(dateValue(date))}</small><strong>{Number(date.slice(-2))}</strong><span>{count || '·'}</span>
          </button>
        })}
      </div>}
    </section>
    <div className={styles.tools}>
      <div role="group" aria-label="Filter posts">
        {(['All', ...STAGES] as const).map(stage => <button key={stage} aria-pressed={stage === filter} onClick={() => setFilter(stage)}>
          {stage} <span>{stage === 'All' ? inPeriod.length : inPeriod.filter(p => p.stage === stage).length}</span>
        </button>)}
      </div>
      <label><Search size={16} aria-hidden /><input type="search" placeholder="Find a post or channel" aria-label="Search plan" value={query} onChange={e => setQuery(e.target.value)}/></label>
    </div>
    <div className={styles.exports} role="group" aria-label="Export shown posts">
      <button onClick={exportPlan} disabled={!visible.length}><Download size={16} aria-hidden /> Captions ({visible.length})</button>
      <button onClick={exportCalendar} disabled={!visible.length}><CalendarDays size={16} aria-hidden /> Calendar (.ics)</button>
      <span>Exports include only the posts shown.</span>
    </div>
    <div role="status">{notice} {trash && <button onClick={undo}>Undo last removal</button>}</div>
    {error && !post && <p role="alert">{error}</p>}
    {ready && !visible.length && <section className={styles.empty}>
      <h2>{posts.length ? 'No posts in this view' : 'Start with one real post.'}</h2>
      {posts.length
        ? <><p>Change the date or filters, or add a post to this plan.</p>
          <button onClick={() => { setQuery(''); setFilter('All'); setDay(''); setMode('all') }}>Show all saved posts</button></>
        : <><p>Choose a date, write the caption, and return to it when it’s time to publish. Or preview a three-post example before saving anything.</p>
          <button onClick={()=>openSprint(true)}>Try a sample launch <ArrowUpRight size={16} aria-hidden /></button></>}
    </section>}
    {groups.map(date => <section key={date} className={styles.group} aria-label={formatDay(date)}>
      <div className={styles.groupHead}><h3>{formatDay(date)}</h3><button onClick={() => edit(blank(date))}><Plus size={15} aria-hidden />Add on this day</button></div>
      <ul>{visible.filter(p => p.date === date).map(p => <li key={p.id}>
        <button className={styles.edit} onClick={() => edit(p)}><strong>{p.headline}</strong><small>{p.body}</small></button>
        <small className={styles.channel}>{p.channel}</small>
        <span data-stage={p.stage}>{p.stage}</span>
        <button aria-label={'Copy caption: ' + p.headline} onClick={() => copy(p)}><Copy size={15} aria-hidden /> Copy</button>
      </li>)}</ul>
    </section>)}
    <footer>On this browser only, not synced or encrypted. Export your plan before clearing site data. Stages are manual and nothing is posted automatically.</footer>
    <dialog ref={campaign} aria-labelledby="campaign-title" onClose={() => { setCampaignMode(null); setError('') }}>
      {campaignMode && <CampaignBuilder today={composeDate} sample={campaignMode === 'sample'} onInsert={addSprint} onClose={()=>campaign.current?.close()} />}
    </dialog>
    <dialog ref={editor} aria-labelledby="editor-title" onCancel={event => { event.preventDefault(); closeEditor() }} onClose={() => { setPost(null); original.current = null; setError('') }}>
      {post && <form onSubmit={event => save(event)}>
        <div><p className={styles.kicker}>Caption editor</p><h2 id="editor-title">{post.id ? 'Edit post' : 'New post'}</h2></div>
        <label>Working title<input autoFocus required maxLength={120} value={post.headline} onChange={e => draft({headline:e.target.value})}/></label>
        <div className={styles.grid}>
          <label>Channel<select value={post.channel} onChange={e => draft({channel:e.target.value as Channel})}>{CHANNELS.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Stage<select value={post.stage} onChange={e => draft({stage:e.target.value as PostStage})}>{STAGES.map(s => <option key={s}>{s}</option>)}</select></label>
        </div>
        <label>Target date<input type="date" required min="2000-01-01" max="9999-12-31" value={post.date} onChange={e => draft({date:e.target.value})}/></label>
        <label>Caption<textarea rows={6} required maxLength={15000} value={post.body} onChange={e => draft({body:e.target.value})}/></label>
        <small>{Array.from(post.body).length} characters · {editorFallback ? 'This browser could not save recovery data.' : 'Unfinished edits can be resumed in this tab.'}</small>
        {error && <p role="alert">{error}</p>}
        {(error || editorFallback) && <button type="button" onClick={() => download([post.headline, post.body].join('\n\n'), 'text/plain;charset=utf-8', '.txt', 'unfinished-post')}>Download unfinished copy</button>}
        <div className={styles.actions}>
          {post.id && <button type="button" aria-label="Remove post" onClick={() => remove(post)}><Trash2 size={18} aria-hidden /></button>}
          {error.startsWith('The original post changed') && <button type="button" onClick={e => save(e, true)}>Save as new</button>}
          <button type="button" onClick={closeEditor}>Close editor</button>
          <button className={styles.new} disabled={!post.headline.trim() || !post.body.trim() || !validDate(post.date)}><Check size={16} aria-hidden /> Save post</button>
        </div>
      </form>}
    </dialog>
  </div>
}
