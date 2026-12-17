import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSprint } from '../lib/sprint.ts';
const fields={project:'Field Notes',audience:'designers',change:'Compare approved versions.',date:'2028-02-29',channel:'LinkedIn'};

test('creates three drafts with calendar days correct across leap day',()=>{
  const posts=buildSprint(fields)
  assert.deepEqual(posts.map(x=>x.date),['2028-02-27','2028-02-29','2028-03-03'])
  assert.deepEqual(posts.map(x=>x.label),['Before launch','Launch','Follow up'])
  assert.ok(posts.every(x=>x.stage==='Draft'&&x.channel==='LinkedIn'))
  assert.match(posts[1].body,/verified link before posting/)
});
test('rejects incomplete inputs and impossible dates',()=>{
  assert.deepEqual(buildSprint({...fields,date:'2027-02-29'}),[])
  assert.deepEqual(buildSprint({...fields,date:'9999-12-30'}),[])
  assert.deepEqual(buildSprint({...fields,project:' '}),[])
});
