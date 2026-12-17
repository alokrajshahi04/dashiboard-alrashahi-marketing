'use client'

import { useState } from 'react'
import { buildSprint, CHANNELS, type Channel, type Sprint, type SprintItem } from '@/lib/sprint'
import styles from './Dashboard.module.css'

export default function CampaignBuilder({ today, sample, onInsert, onClose }:{
  today: string; sample: boolean; onInsert: (items: SprintItem[]) => boolean; onClose: () => void
}) {
  const [brief, setBrief] = useState<Sprint>(() => sample
    ? { project:'Field Notes', audience:'independent designers', change:'Collect client feedback in one shareable checklist.', date:today, channel:'LinkedIn' }
    : { project:'', audience:'', change:'', date:today, channel:'LinkedIn' })
  const [preview, setPreview] = useState(sample)
  const [error, setError] = useState('')
  const items = buildSprint(brief)

  function patch(next: Partial<Sprint>) {
    setBrief(previous=>({...previous,...next}))
    setPreview(false)
    setError('')
  }

  function commit() {
    if (!items.length || !preview) return
    if (!onInsert(items)) setError('Could not save this sprint. The draft preview is still here. Your existing planner was not overwritten.')
  }

  return <form onSubmit={event=>{event.preventDefault();if(items.length)setPreview(true)}}>
    <div>
      <p className={styles.kicker}>LAUNCH SPRINT / 3 TOUCHES</p>
      <h2 id="campaign-title">Plan a launch week.</h2>
      <p>Give each post a separate job: ask, show, follow up. Captions are editable drafts, not campaigns that have been scheduled.</p>
    </div>
    <label>Project name<input required value={brief.project} maxLength={70} onChange={event=>patch({project:event.target.value})} /></label>
    <label>Who it&apos;s for<input required value={brief.audience} maxLength={100} onChange={event=>patch({audience:event.target.value})} /></label>
    <label>What changed<textarea required value={brief.change} rows={2} maxLength={270} onChange={event=>patch({change:event.target.value})} /></label>
    <div className={styles.grid}>
      <label>Launch date<input required type="date" min="2000-01-03" max="9999-12-28" value={brief.date} onChange={event=>patch({date:event.target.value})} /></label>
      <label>Campaign channel<select value={brief.channel} onChange={event=>patch({channel:event.target.value as Channel})}>
        {CHANNELS.map(channel=><option key={channel}>{channel}</option>)}
      </select></label>
    </div>
    {!preview && <button type="submit" disabled={!items.length}>Preview three drafts</button>}
    {preview && !!items.length && <section className={styles.sprint} aria-label="Draft preview">
      {items.map(item=><article key={item.date}>
        <h3>{item.label}<time dateTime={item.date}>{item.date}</time></h3>
        <p>{item.body}</p>
      </article>)}
    </section>}
    {error && <p role="alert">{error}</p>}
    <div className={styles.actions}>
      <button type="button" onClick={onClose}>Cancel sprint</button>
      {preview && !!items.length && <button type="button" className={styles.new} onClick={commit}>Add all three drafts</button>}
    </div>
  </form>
}
