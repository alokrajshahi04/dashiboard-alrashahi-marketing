'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, CalendarDays, Layers3, Check, Copy, Download, Feather, Plus, Search, Trash2 } from 'lucide-react'
import { createCalendar, validDate } from '@/lib/calendar'
import { CHANNELS, type Channel, type SprintItem } from '@/lib/sprint'
import CampaignBuilder from './CampaignBuilder'
import styles from './Dashboard.module.css'

const STAGES = ['Draft', 'Ready', 'Published'] as const
const KEY = 'marketmate:posts:v1'
type Stage = typeof STAGES[number]
type Post = { id: string; headline: string; body: string; channel: Channel; stage: Stage; date: string }

function localDay() {
  const now = new Date()
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}

function blank(): Post {
  return { id: '', headline: '', body: '', channel: 'LinkedIn', stage: 'Draft', date: localDay() }
}

function readPosts(): Post[] {
  const posts = JSON.parse(localStorage.getItem(KEY) ?? '[]')
  if (!Array.isArray(posts) || !posts.every(p => p && typeof p.id === 'string' &&
    typeof p.headline === 'string' && typeof p.body === 'string' && CHANNELS.includes(p.channel) &&
    STAGES.includes(p.stage) && validDate(p.date))) {
    throw new Error('Invalid posts')
  }
  return posts
}

function formatDate(value: string) {
  return new Date(value + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

export default function Dashboard() {
  const [posts, setPosts] = useState<Post[]>([])
  const [ready, setReady] = useState(false)
  const [post, setPost] = useState<Post | null>(null)
  const [trash, setTrash] = useState<Post | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Stage | 'All'>('All')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const editor = useRef<HTMLDialogElement>(null)
  const campaign = useRef<HTMLDialogElement>(null)
  const [campaignMode, setCampaignMode] = useState<'sample' | 'blank' | null>(null)
  const snapshot = useRef('')

  useEffect(() => {
    try {
      const saved = readPosts()
      snapshot.current = JSON.stringify(saved)
      setPosts(saved)
      setReady(true)
    } catch {
      setError('This browser could not read the planner. Saved data has not been overwritten. Check site storage and reload.')
    }
  }, [])

  function persist(next: Post[]) {
    try {
      if (JSON.stringify(readPosts()) !== snapshot.current) {
        setError('Another tab changed this planner. Copy any unsaved text, then reload before editing.')
        return false
      }
      const data = JSON.stringify(next)
      localStorage.setItem(KEY, data)
      snapshot.current = data
      setPosts(next)
      setError('')
      return true
    } catch {
      setError('Could not save in this browser. Copy your text first, then check free space and site storage.')
      return false
    }
  }

  function edit(value: Post) {
    setError('')
    setNotice('')
    setPost(value)
    editor.current?.showModal()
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
    setNotice('Three drafts added. Review the caption and link on each before posting.')
    campaign.current?.close()
    return true
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!post || !post.headline.trim() || !post.body.trim()) return
    const saved = { ...post, headline: post.headline.trim(), body: post.body.trim(),
      id: post.id || crypto.randomUUID() }
    if (persist([...posts.filter(p => p.id !== saved.id), saved])) {
      setFilter('All')
      setQuery('')
      setNotice('Saved on this device.')
      editor.current?.close()
    }
  }

  function remove(value: Post) {
    if (persist(posts.filter(p => p.id !== value.id))) {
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

  const visible = posts.filter(p => (filter === 'All' || p.stage === filter) &&
    [p.headline, p.channel, p.body, p.date].some(s => s.toLowerCase().includes(query.trim().toLowerCase())))
    .sort((a,b) => a.date.localeCompare(b.date) || a.headline.localeCompare(b.headline))

  function download(text: string, type: string, extension: string) {
    const file = URL.createObjectURL(new Blob([text], { type }))
    const anchor = document.createElement('a')
    anchor.href = file
    anchor.download = 'content-plan-' + localDay() + extension
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(file), 5000)
  }

  function exportPlan() {
    const text = visible.map(p => [p.date + '  /  ' + p.channel + '  /  ' + p.stage, p.headline, '', p.body].join('\n')).join('\n\n--------------------\n\n')
    download(text, 'text/plain;charset=utf-8', '.txt')
    setNotice('Text plan exported for ' + visible.length + ' visible posts.')
  }

  function exportCalendar() {
    try {
      download(createCalendar(visible), 'text/calendar;charset=utf-8', '.ics')
      setNotice('Calendar exported for ' + visible.length + ' visible posts. Import the file into your calendar. Captions are not included.')
    } catch {
      setNotice('Could not create a calendar file. You can still export your text plan.')
    }
  }

  async function copy(value: Post) {
    try {
      await navigator.clipboard.writeText(value.body)
      setNotice('Caption copied.')
    } catch {
      setNotice('Could not copy automatically. Open the post and select its text to copy.')
    }
  }

  return <div className={styles.desk}>
    <header>
      <strong><Feather size={24}/> MarketMate</strong>
      <div className={styles.exports} role="group" aria-label="Export visible posts">
        <button onClick={exportPlan} disabled={!visible.length}><Download size={16}/> Export visible ({visible.length})</button>
        <button onClick={exportCalendar} disabled={!visible.length}><CalendarDays size={16}/> Calendar (.ics)</button>
      </div>
    </header>
    <div className={styles.intro}>
      <div><h1>Content desk<span>.</span></h1>
        <p>Plan the next post. Copy the caption when you’re ready.</p></div>
      <div className={styles.compose}>
        <button onClick={()=>openSprint(false)} disabled={!ready}><Layers3 size={18}/> Launch sprint</button>
        <button className={styles.new} onClick={() => edit(blank())} disabled={!ready}><Plus size={18}/> New post</button>
      </div>
    </div>
    <div className={styles.tools}>
      <div role="group" aria-label="Filter posts">
        {(['All', ...STAGES] as const).map(stage => <button key={stage} aria-pressed={stage === filter} onClick={() => setFilter(stage)}>
          {stage} <span>{stage === 'All' ? posts.length : posts.filter(p => p.stage === stage).length}</span>
        </button>)}
      </div>
      <label><Search size={16}/><input type="search" placeholder="Find a post or channel" aria-label="Search plan" value={query} onChange={e => setQuery(e.target.value)}/></label>
    </div>
    <div role="status">{notice} {trash && <button onClick={undo}>Undo last removal</button>}</div>
    {error && !post && <p role="alert">{error}</p>}
    {ready && !visible.length && <section className={styles.empty}>
      <h2>{posts.length ? 'No matching posts' : 'Start with one idea.'}</h2>
      {posts.length ? <button onClick={() => { setQuery(''); setFilter('All') }}>Clear filters</button> :
        <><p>Try a fictional launch with three editable posts. It will not add anything until you choose to save.</p>
          <button onClick={()=>openSprint(true)}>Try a sample launch <ArrowUpRight size={16}/></button></>}
    </section>}
    <ul>
      {visible.map(p => <li key={p.id}>
        <time dateTime={p.date}>{formatDate(p.date)}<small>{p.channel}</small></time>
        <button className={styles.edit} onClick={() => edit(p)}><strong>{p.headline}</strong><small>{p.body}</small></button>
        <span data-stage={p.stage}>{p.stage}</span>
        <button aria-label={'Copy caption: ' + p.headline} onClick={() => copy(p)}><Copy size={15}/> Copy</button>
      </li>)}
    </ul>
    <footer>Private to this browser, not synced or encrypted. Export your plan before clearing site data. Dates and statuses are for planning only. Nothing is posted automatically.</footer>
    <dialog ref={campaign} aria-labelledby="campaign-title" onClose={() => { setCampaignMode(null); setError('') }}>
      {campaignMode && <CampaignBuilder today={localDay()} sample={campaignMode === 'sample'} onInsert={addSprint} onClose={()=>campaign.current?.close()} />}
    </dialog>
    <dialog ref={editor} aria-labelledby="editor-title" onClose={() => { setPost(null); setError('') }}>
      {post && <form onSubmit={save}>
        <h2 id="editor-title">{post.id ? 'Edit post' : 'New post'}</h2>
        <label>Working title<input autoFocus required maxLength={120} value={post.headline} onChange={e => setPost({...post, headline:e.target.value})}/></label>
        <div className={styles.grid}>
          <label>Channel<select value={post.channel} onChange={e => setPost({...post, channel:e.target.value as Channel})}>{CHANNELS.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Stage<select value={post.stage} onChange={e => setPost({...post, stage:e.target.value as Stage})}>{STAGES.map(s => <option key={s}>{s}</option>)}</select></label>
        </div>
        <label>Target date<input type="date" required min="2000-01-01" max="9999-12-31" value={post.date} onChange={e => setPost({...post, date:e.target.value})}/></label>
        <label>Caption<textarea rows={5} required maxLength={15000} value={post.body} onChange={e => setPost({...post, body:e.target.value})}/></label>
        <small>{Array.from(post.body).length} characters · Planning only, no automatic publishing.</small>
        {error && <p role="alert">{error}</p>}
        <div className={styles.actions}>
          {post.id && <button type="button" aria-label="Remove post" onClick={() => remove(post)}><Trash2 size={18}/></button>}
          <button type="button" onClick={() => editor.current?.close()}>Cancel</button>
          <button className={styles.new} disabled={!post.headline.trim() || !post.body.trim()}><Check size={16}/> Save post</button>
        </div>
      </form>}
    </dialog>
  </div>
}
