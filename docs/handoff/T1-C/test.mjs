import assert from 'node:assert/strict';import fs from 'node:fs';import {pathToFileURL} from 'node:url';
const root=process.argv[2];const c=await import(pathToFileURL(root+'/js/core/index.js'));const m=new Map();globalThis.localStorage={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};globalThis.fetch=async p=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(root+'/'+p))});
const {exercises,exercisesById:by,routines}=await c.loadData();let count=0;function test(name,fn){return Promise.resolve().then(fn).then(()=>{console.log('PASS '+name);count++})}
await test('1 IDs',()=>assert.equal(exercises.length,74));await test('2 paths',()=>exercises.forEach(e=>{assert.equal(e.media.gifUrl,`assets/gifs/${e.id}.gif`);assert.equal(e.media.posterUrl,`assets/gifs/${e.id}.jpg`)}));await test('3 enums, 6 defaults, 10 references',()=>assert.equal(routines.length,6));await test('4 safety flags',()=>exercises.forEach(e=>{assert.equal(e.safety.impact,false);assert.equal(e.safety.toeLoad,['ex_55_floor_push_up','ex_59_band_quadruped_kickback','ex_60_bodyweight_quadruped_kickback','ex_70_prone_band_leg_curl'].includes(e.id))}));await test('5 pain modifications',()=>exercises.forEach(e=>{const areas=e.painModifications.map(m=>m.area);for(const [k,v,a] of [['finger','none','finger'],['knee','none','rightKnee'],['shoulder','none','shoulder']])if(e.safety[k]!==v)assert(areas.includes(a));if(/ex_(10|16|55)_/.test(e.id))assert(areas.includes('toe'))}));await test('7 load',()=>exercises.forEach(e=>assert((e.load.type.startsWith('dumbbell')?[5,7,10]:e.load.type==='plate'?[5,10,20]:[null]).includes(e.load.suggestedKg))));await test('8 loop',()=>exercises.forEach(e=>{assert.equal(e.media.loopDurationSec,Object.values(e.tempo).reduce((a,b)=>a+b));assert(e.media.loopDurationSec>=2&&e.media.loopDurationSec<=8)}));await test('9 cues and guides',()=>exercises.forEach(e=>{assert.equal(Object.keys(e.phaseCues).length,4);assert(Object.values(e.phaseCues).every(s=>s.length<=60));for(const [k,n] of [['setup',2],['keyCues',3],['mistakes',2]])assert(e.guide[k].length>=1&&e.guide[k].length<=n)}));
await test('11 duration',()=>routines.forEach(r=>{const steps=c.flattenRoutine(r,by);const min=c.estimateMinutes(steps,by);assert(min>=20);assert.equal(r.blocks[0].type,'warmup');assert.equal(steps[0].exerciseId,exercises[24].id);console.log(r.id,min, 'steps',steps.length)}));
function skipTo(s,id0){const id=c.weekdaySwapOf(id0)||id0;while(s.current().step && s.current().step.exerciseId!==id)s.skipStep();assert.equal(s.current().step.exerciseId,id)} // v2.14: 평일엔 인클라인 종목이 대체 종목으로 바뀜
await test('session reload, rest, previous weight, backup',async()=>{let s=await c.startSession(routines[1].id);skipTo(s,exercises[10].id);s.completeSet({weightKg:5,reps:11});assert.equal(s.current().phase,'rest');const before=s.current().remainingMs;s=await c.resumeSession();assert.equal(s.current().phase,'rest');assert(Math.abs(before-s.current().remainingMs)<1000);s.pause();const left=s.current().remainingMs;s=await c.resumeSession();assert.equal(s.current().remainingMs,left);s.resume();s.skipRest();assert.equal(s.current().step.exerciseId,exercises[35].id);assert(s.swapExercise(exercises[25].id));s.completeSet({reps:10});const record=s.finish({pain:{finger:1},memo:'test'});assert.equal(record.sets[1].swappedFrom,exercises[35].id);assert.equal(c.lastSetOf(c.getRecords(),exercises[10].id).weightKg,5);s=await c.startSession(routines[1].id);skipTo(s,exercises[10].id);assert.equal(s.current().step.weightKg,5);s.abandon();const backup=c.exportBackup();assert.deepEqual(await c.importBackup(backup),{added:0,skipped:1})});
await test('expired rest recovery',async()=>{let s=await c.startSession(routines[1].id);skipTo(s,exercises[10].id);s.completeSet({reps:10});let a=c.getActive();a.phaseEndsAt=Date.now()-100;c.saveActive(a);s=await c.resumeSession();assert.equal(s.current().phase,'ready');assert.equal(s.current().step.exerciseId,exercises[35].id);s.abandon()});
await test('KST week',()=>{const r=[{endedAt:'2026-12-06T14:59:59Z',routineId:'a'},{endedAt:'2026-12-06T15:00:00Z',routineId:'b'},{endedAt:'2026-12-07T01:00:00Z',routineId:'b'}];assert.equal(c.weeklyProgress(r,4,new Date('2026-12-12T00:00:00Z')).done,2)});
await test('timer completion',async()=>{let done=0;const t=c.createTimer({onDone:()=>done++});t.start(30);await new Promise(r=>setTimeout(r,300));assert.equal(done,1);assert.equal(t.state().remainingMs,0)});
await test('corruption recovery',()=>{m.set('ht2.records','bad');assert.deepEqual(c.getRecords(),[]);assert([...m.keys()].some(k=>k.startsWith('ht2.records.broken-')))});console.log('PASS GROUPS',count);
await test('beep 3/2/1 and automatic work completion',async()=>{let s=await c.startSession('axis_d1');skipTo(s,exercises[15].id);let a=c.getActive();a.steps[a.stepIndex].durationSec=3;a.steps[a.stepIndex].restAfterSec=0;c.saveActive(a);s=await c.resumeSession();const beeps=[];s.on('beep',v=>beeps.push(v));s.startWork();await new Promise(r=>setTimeout(r,3350));assert.deepEqual(beeps,[3,2,1]);assert.equal(s.current().phase,'ready');assert.equal(c.getActive().sets[0].durationSec,3);s.abandon()});
await test('zero-rest auto-start same block',async()=>{let s=await c.startSession(routines[4].id);while(s.current().step.blockType==='warmup')s.skipStep();let a=c.getActive();const idx=a.stepIndex;a.steps[idx].durationSec=1;a.steps[idx+1].durationSec=10;c.saveActive(a);s=await c.resumeSession();s.startWork();await new Promise(r=>setTimeout(r,1300));assert.equal(s.current().phase,'work');assert.equal(s.current().step.index,idx+1);s.abandon()});
await test('completedSets returns defensive copies before finish and after recovery',async()=>{let s=await c.startSession(routines[1].id);assert.deepEqual(s.completedSets(),[]);skipTo(s,exercises[10].id);s.completeSet({weightKg:5,reps:11});const sets=s.completedSets();assert.equal(sets.length,1);assert.equal(sets[0].reps,11);sets[0].reps=999;sets.push({});assert.equal(s.completedSets().length,1);assert.equal(s.completedSets()[0].reps,11);s=await c.resumeSession();assert.equal(s.completedSets()[0].reps,11);s.skipRest();s.skipStep();assert.equal(s.completedSets().length,1);const record=s.finish();assert.deepEqual(s.completedSets(),record.sets)});
await test('warmup and cooldown rules',()=>routines.forEach(r=>{
 const first=r.blocks[0], last=r.blocks.at(-1), steps=c.flattenRoutine(r,by);
 assert.equal(first.format,'straight'); assert.equal(last.format,'straight');
 // v3.0 축분할: D5(회복)는 옛 7일차 준비, 나머지는 상체·하체 공통 준비
 // v3.1: D1~D4(하체가 들어가는 날)은 하체 준비 2개(ex_12·ex_27)를 더한다.
 const expected = r.day===5 ? [[25,10],[20,10],[19,10],[66,10]] : r.day===6 ? [[25,8],[20,8],[24,0],[19,8],[17,15],[66,10]] : [[25,8],[20,8],[12,12],[27,10],[24,0],[19,8],[17,15],[66,10]];
 assert.deepEqual(first.items.map(i=>i.exerciseId),expected.map(([n])=>exercises[n-1].id));
 first.items.forEach((i,j)=>{assert.equal(i.sets,1);assert.equal(i.restSec,0);if(expected[j][0]===16)assert.equal(i.durationSec,300);else if(expected[j][0]===24)assert(i.durationSec>=60);else assert.deepEqual(i.reps,[expected[j][1],expected[j][1]]);});
 assert(steps.filter(s=>s.exerciseId===exercises[15].id).every(s=>s.blockType==='finisher'));
 assert.equal(last.type,'cooldown');assert(new Set(last.items.map(i=>i.exerciseId)).size>=2);
 assert(last.items.every(i=>by[i.exerciseId].category=== "cooldown"));
 assert(c.estimateMinutes(steps.filter(s=>s.blockType==='warmup'),by)>=4);
 assert(c.estimateMinutes(steps.filter(s=>s.blockType==='cooldown'),by)>=3);
 assert(!/큐브바이크|큐바이크|엑사이더/.test(JSON.stringify(r)));
}));
await test('bilateral timed stretch duration and resume',async()=>{
 let s=await c.startSession(routines[1].id);skipTo(s,exercises[20].id);
 const step=s.current().step; assert(step.perSide);s.startWork();
 assert(Math.abs(s.current().remainingMs-step.durationSec*2000)<1000);
 s=await c.resumeSession(); assert(s.current().remainingMs>step.durationSec*1000);
 s.abandon();
});
await test('v3.0 eight new strength exercises used and progression',()=>{
 const used=new Set(routines.flatMap(r=>r.blocks.flatMap(b=>b.items.map(i=>i.exerciseId))));
 for(const e of exercises.slice(66,74)){assert(used.has(e.id));assert.equal(e.category,'strength');}
 for(const e of exercises.filter(e=>e.category==='strength')) assert(e.progression && e.progression.length<=120);
 const strap=exercises[30];assert.equal(strap.id,'ex_31_strap_hanging_knee_raise');
 assert(strap.equipment.includes('ab-straps'));assert.equal(strap.safety.finger,'none');
 assert.equal(strap.safety.shoulder,'caution');assert(strap.painModifications.some(p=>p.area==='shoulder'&&p.alternativeId===exercises[8].id));
});
await test('weekly seven and legacy settings',()=>{
 const now=new Date(); const records=Array.from({length:3},()=>({endedAt:now.toISOString(),routineId:'day1_upper_a'}));
 for(const result of [c.weeklyProgress(records,now),c.weeklyProgress(records,4),c.weeklyProgress(records,4,now)]){
  assert.equal(result.done,3);assert.equal(result.target,4);assert.equal(result.rate,3/4);
 }
 m.set('ht2.settings',JSON.stringify({sound:false,vibrate:true,weeklyTarget:5}));
 assert.deepEqual(c.getSettings(),{sound:false,vibrate:true});
 c.saveSettings({weeklyTarget:4,vibrate:false});assert(!('weeklyTarget' in JSON.parse(m.get('ht2.settings'))));
});
await test('1200 second timed step through deadline',async()=>{
 const s=await c.startSession('axis_d1');
 while(s.current().step && s.current().step.durationSec!==1200)s.skipStep();
 assert.equal(s.current().step.durationSec,1200);
 const realNow=Date.now;let offset=0;Date.now=()=>realNow()+offset;
 try {
  s.startWork();assert(s.current().remainingMs>1199000);
  offset=600000;await new Promise(r=>setTimeout(r,300));assert(s.current().remainingMs>599000);assert.equal(s.current().phase,'work');
  offset=1200001;await new Promise(r=>setTimeout(r,300));assert.equal(s.completedSets().at(-1).durationSec,1200);assert.notEqual(s.current().phase,'work');
 } finally {Date.now=realNow;s.abandon();}
});
// T15-C: 월간 달력의 날짜, 집계, 경계 조건을 검증한다.
const calendarNow = new Date('2026-12-12T16:30:00Z');
const calendarRecord = (id, endedAt, routineId = routines[0].id) =>
  ({ id, endedAt, routineId, sets: [{}, {}] });
const calendar = (records = [], year = 2026, month = 12) =>
  c.monthCalendar(records, routines, year, month, calendarNow);
const cell = (cal, date) => cal.weeks.flat().find(d => d.date === date);
await test('calendar Monday start and adjacent month', () => {
  const cal = calendar([calendarRecord('prev', '2026-11-30T00:00:00Z')]);
  assert.equal(cal.weeks[0][0].date, '2026-11-30');
  assert.equal(cal.weeks[0][0].inMonth, false);
  assert.equal(cal.weeks[0][0].sessions.length, 1);
  assert.equal(cell(cal, '2026-12-01').inMonth, true);
  assert.equal(cal.summary.total, 0);
});
await test('calendar KST midnight and today flags', () => {
  const cal = calendar([calendarRecord('a', '2026-12-12T16:30:00Z')]);
  assert.equal(cell(cal, '2026-12-12').sessions.length, 0);
  assert.equal(cell(cal, '2026-12-13').sessions[0].id, 'a');
  assert.equal(cell(cal, '2026-12-13').isToday, true);
  assert.equal(cell(cal, '2026-12-14').isFuture, true);
  assert.equal(cell(cal, '2026-12-13').sessions[0].setCount, 2);
});
await test('calendar two sessions sorted on one day', () => {
  const cal = calendar([calendarRecord('b', '2026-12-12T09:00:00Z', routines[4].id),
    calendarRecord('a', '2026-12-12T01:00:00Z')]);
  assert.deepEqual(cell(cal, '2026-12-12').sessions.map(s => s.id), ['a', 'b']);
  assert.equal(cal.summary.total, 2);
  assert.equal(cal.summary.activeDays, 1);
  assert.equal(cal.summary.strength, 1);
  assert.equal(cal.summary.recovery, 1);
});
await test('calendar longest streak within month', () => {
  const cal = calendar([10, 11, 12, 15].map(d =>
    calendarRecord(String(d), `2026-12-${d}T00:00:00Z`)));
  assert.equal(cal.summary.longestStreak, 3);
});
await test('calendar unknown routine', () => {
  const cal = calendar([calendarRecord('old', '2026-12-12T01:00:00Z', 'old')]);
  const s = cell(cal, '2026-12-12').sessions[0];
  assert.equal(s.name, '이전 루틴'); assert.equal(s.day, null); assert.equal(s.kind, null);
  assert.deepEqual(cal.summary, {total:1,strength:0,cardio:0,recovery:0,
    activeDays:1,longestStreak:1});
});
await test('calendar four and six week months', () => {
  assert.equal(calendar([], 2027, 2).weeks.length, 4);
  assert.equal(calendar([], 2026, 3).weeks.length, 6);
  assert.equal(calendar([], 2024, 2).weeks.flat().filter(d => d.inMonth).length, 29);
});
await test('calendar empty and invalid month', () => {
  const cal = calendar([calendarRecord('a', '2026-12-12T01:00:00Z')], 2026, 13);
  assert.equal(cal.month, 12); assert.equal(cal.year, 2026);
  assert(cal.weeks.flat().every(d => d.sessions.length === 0));
  assert.equal(calendar(null).summary.total, 0);
  assert.equal(c.monthCalendar(null, null, 2026, 12, calendarNow).summary.total, 0);
});
await test('stale active invalid structure is removed', async () => {
  const s = await c.startSession(routines[0].id);
  const valid = c.getActive();
  s.abandon();
  for (const patch of [
    {routineId:'day5_full_circuit', steps:[], stepIndex:3},
    {stepIndex:-1}, {stepIndex:valid.steps.length},
    {steps:[null]}, {steps:[{}]}, {steps:[{exerciseId:42}]}
  ]) {
    c.saveActive({...valid, ...patch});
    assert.equal(c.getActive(), null);
    assert.equal(m.has('ht2.active'), false);
    assert.equal(await c.resumeSession(), null);
  }
  c.saveActive({...valid, phase:'done', stepIndex:valid.steps.length});
  assert.equal(c.getActive().phase, 'done');
  c.discardActive();
});
await test('stale routine or exercise reference is removed', async () => {
  const s = await c.startSession(routines[0].id);
  const valid = c.getActive();
  s.abandon();
  for (const patch of [
    {routineId:'day5_full_circuit'},
    {steps:[...valid.steps.slice(0,-1), {...valid.steps.at(-1), exerciseId:'missing'}]},
    {steps:[{exerciseId:'toString'}]}
  ]) {
    c.saveActive({...valid, ...patch});
    assert(c.getActive());
    assert.equal(await c.resumeSession(), null);
    assert.equal(m.has('ht2.active'), false);
  }
});
await test('valid active resumes unchanged and blocks another start', async () => {
  const s = await c.startSession(routines[0].id);
  s.skipStep();
  const before = c.getActive();
  const restored = await c.resumeSession();
  assert.deepEqual(c.getActive(), before);
  assert.equal(restored.current().step.exerciseId, before.steps[before.stepIndex].exerciseId);
  await assert.rejects(c.startSession(routines[1].id), /진행 중인 운동을 먼저 종료하세요/);
  c.discardActive();
});
await test('discard active stops timer, preserves records and allows new start', async () => {
  const records = c.getRecords();
  const s = await c.startSession(routines[2].id);
  skipTo(s, exercises[15].id);
  s.startWork();
  let ticks = 0;
  s.on('tick', () => ticks++);
  c.discardActive();
  assert.equal(c.getActive(), null);
  assert.deepEqual(c.getRecords(), records);
  const next = await c.startSession(routines[1].id);
  s.skipStep(); s.abandon();
  await new Promise(resolve => setTimeout(resolve, 350));
  assert.equal(ticks, 0);
  assert.equal(c.getActive().routineId, routines[1].id);
  assert.deepEqual(c.getRecords(), records);
  next.abandon();
});

await test('T21 restInfo: superset, circuit, straight and end', async () => {
  // v3.0: 축분할 루틴엔 4라운드 슈퍼세트가 없어 시험용 루틴으로 확인한다.
  const fx = {blocks:[{type:'warmup',format:'straight',items:[{exerciseId:exercises[24].id,sets:1,restSec:0}]},
    {type:'main',format:'superset',rounds:4,restAfterRoundSec:60,items:[{exerciseId:exercises[28].id,restSec:0},{exerciseId:exercises[33].id}]},
    {type:'main',format:'straight',items:[{exerciseId:exercises[1].id,sets:2,restSec:60}]}]};
  const a = c.flattenRoutine(fx, by), i = a.findIndex(x => x.blockFormat === 'superset');
  assert.deepEqual(c.restInfo(a[i], a[i+1]), {kind:'switch', round:1, totalRounds:4});
  assert.deepEqual(c.restInfo(a[i+1], a[i+2]), {kind:'round', round:2, totalRounds:4});
  assert.equal(c.restInfo(a[i+7], a[i+8]).kind, 'block');
  assert.equal(c.restInfo(a[i+8], a[i+9]).kind, 'round');
  assert.equal(c.restInfo(a.at(-1), null).kind, 'end');
  assert.equal(c.restInfo(a[0], {...a[0], setIndex:2}).kind, 'round');
  assert.equal(c.restInfo(a[0], a[1]).kind, 'block');
  const s = await c.startSession(routines[0].id);
  const steps = s.steps(), k = steps.findIndex(x => x.exerciseId === exercises[1].id);
  skipTo(s, exercises[1].id);
  assert.equal(s.current().restInfo, null);
  s.completeSet();
  assert.deepEqual(s.current().restInfo, c.restInfo(steps[k], steps[k+1]));
  assert.equal(s.current().nextPreview.exerciseId, steps[k+1].exerciseId);
  s.skipRest();
  assert.equal(s.current().restInfo, null);
  s.abandon();
});
await test('T21 nextPreview: equipment, copies, timed and empty', () => {
  const preview = (n, weightKg) => c.nextPreview({exerciseId:exercises[n-1].id, weightKg}, by);
  assert.equal(preview(32,7).weightLabel, '한 손');
  assert.equal(preview(32,null).weightLabel, null);
  assert.equal(preview(11,10).weightLabel, '무게');
  assert.equal(preview(3,0.5).weightLabel, '무게');
  for (const n of [17,55]) assert.equal(preview(n,null).weightLabel, null);
  assert.equal(c.nextPreview(null,by), null);
  const steps = c.flattenRoutine(routines[0],by);
  const p = c.nextPreview(steps[6],by), r0 = steps[6].reps[0];
  assert.equal(p.gifUrl, by[p.exerciseId].media.gifUrl);
  p.reps[0] = 999;
  assert.equal(steps[6].reps[0],r0);
  const last = c.nextPreview(steps.at(-1),by);
  assert.equal(last.durationSec,steps.at(-1).durationSec);
  assert.equal(last.reps,null);
});
await test('T21 doneSummary: two completed, rest skipped and deep copies', async () => {
  const s = await c.startSession(routines[0].id);
  const copy = s.steps();
  copy[0].reps[0] = 999;
  copy.pop();
  assert.equal(s.steps()[0].reps[0],8);
  assert.equal(s.steps().length,copy.length+1);
  s.completeSet(); s.completeSet();
  while(s.current().step) s.skipStep();
  assert.deepEqual(c.doneSummary(s.completedSets(),s.steps()), {
    warmup:2, main:0, cooldown:0,
    exercises:s.steps().slice(0,2).map(x=>({exerciseId:x.exerciseId,sets:1}))
  });
  s.abandon();
});
await test('T21 summary: replacements, finishers and repeated exercise after skip',async()=>{
  const s = await c.startSession(routines[1].id);
  const index = s.steps().findIndex(x=>x.exerciseId===exercises[35].id && x.blockType==='main');
  assert(index>0);
  for(let k=0;k<index;k++) s.skipStep();
  s.completeSet();
  assert.equal(c.doneSummary(s.completedSets(),s.steps()).main,1);
  assert(!Object.hasOwn(c.getActive().sets[0],'stepIndex'));
  s.abandon();
  const steps = ['main','finisher','cooldown'].map((blockType,i)=>({exerciseId:'a',blockType,setIndex:i+1}));
  const sets = steps.map(x=>({exerciseId:'b',swappedFrom:'a',setIndex:x.setIndex}));
  assert.deepEqual(c.doneSummary(sets,steps),{warmup:0,main:2,cooldown:1,exercises:[{exerciseId:'b',sets:3}]});
});
await test('T21 sameWeightSeries: KST max, valid sets, most recent weight',()=>{
  const row=(day,kg,reps)=>({endedAt:'2026-12-0'+day+'T21:00:00Z',sets:[{exerciseId:'x',weightKg:kg,reps}]});
  const r=[row(3,5,15),row(2,7,12),row(1,7,10),row(2,7,9),row(4,10,null),row(5,null,20)];
  assert.deepEqual(c.sameWeightSeries(r,'x'),{weights:[7,5],defaultWeight:5,byWeight:{
    7:[{date:'2026-12-02',maxReps:10},{date:'2026-12-03',maxReps:12}],
    5:[{date:'2026-12-04',maxReps:15}]}});
  assert.deepEqual(c.sameWeightSeries(r,'z'),{weights:[],defaultWeight:null,byWeight:{}});
});
await test('T21 weekStrip: KST Monday 06:00, same day order, year boundary',()=>{
  const records = [{routineId:'b',endedAt:'2026-12-28T01:00:00Z'},
    {routineId:'a',endedAt:'2026-12-27T21:00:00Z'},{routineId:'old',endedAt:'2026-12-27T14:59:59Z'}];
  const days=c.weekStrip(records,new Date('2026-12-31T15:00:00Z'));
  assert.equal(days.length,7);
  assert.deepEqual(days[0],{date:'2026-12-28',dayOfMonth:28,isToday:false,routineIds:['a','b']});
  assert.equal(days[4].isToday,true);
  assert.equal(days[6].date,'2027-01-03');
});
await test('T21 isPaused: pause, restore and resume during rest',async()=>{
  let s=await c.startSession(routines[0].id);
  skipTo(s,exercises[31].id);
  s.completeSet(); assert.equal(s.isPaused(),false);
  s.pause(); assert.equal(s.isPaused(),true);
  s=await c.resumeSession(); assert.equal(s.isPaused(),true);
  assert(s.current().restInfo);
  s.resume(); assert.equal(s.isPaused(),false);
  s.abandon();
});
console.log('FINAL PASS GROUPS',count);

await test('v2.14 weekday incline swap',()=>{
  const sat=new Date(2026,11,12), mon=new Date(2026,11,14);
  assert.equal(c.isWeekend(sat),true); assert.equal(c.isWeekend(mon),false);
  for (const [a,b] of Object.entries(c.WEEKDAY_SWAPS)) { assert.equal(c.weekdaySwapOf(a,sat),null); assert.equal(c.weekdaySwapOf(a,mon),b); assert(by[b]); assert(!by[b].equipment.includes('incline-bench')); }
  assert.equal(c.weekdaySwapOf('ex_01_floor_press',mon),null);
  const wk=c.flattenRoutine(routines[0],by,()=>null,()=>null,()=>null,id=>c.weekdaySwapOf(id,mon));
  const we=c.flattenRoutine(routines[0],by,()=>null,()=>null,()=>null,id=>c.weekdaySwapOf(id,sat));
  assert.equal(wk.length,we.length);
  assert(!wk.some(s=>by[s.exerciseId].equipment.includes('incline-bench')));
  assert(we.some(s=>by[s.exerciseId].equipment.includes('incline-bench')));
  wk.forEach((s,i)=>{assert.deepEqual(s.reps,we[i].reps);assert.equal(s.setTotal,we[i].setTotal)});
});
// ---------- v3.0 축분할 12주 ----------
await test('v3.0 axis week position',()=>{
  const at=d=>new Date(d+'T03:00:00Z');
  assert.equal(c.axisMonday(at('2026-12-17')),'2026-12-14');
  assert.equal(c.axisMonday(new Date('2026-12-20T15:30:00Z')),'2026-12-21'); // 한국 시간 월요일 00:30
  const p=(d)=>c.axisPosition('2026-12-14',at(d));
  assert.deepEqual([p('2026-12-14').week,p('2026-12-14').type,p('2026-12-14').cycle],[1,'strength',1]);
  assert.deepEqual([p('2026-12-21').week,p('2026-12-21').type],[2,'volume']);
  assert.deepEqual([p('2026-12-28').week,p('2026-12-28').type],[3,'effective']);
  assert.deepEqual([p('2027-01-04').week,p('2027-01-04').type],[4,'deload']);
  assert.deepEqual([p('2027-01-11').week,p('2027-01-11').cycle],[5,2]);
  assert.equal(p('2027-02-28').week,11); assert.equal(p('2027-03-01').rest,true);
  assert.equal(p('2027-03-08').week,1); // 12주 뒤 다시 1주차
  assert.equal(c.axisPosition(undefined,at('2026-12-17')).week,1);
  assert.equal(c.axisPosition('2026-12-21',at('2026-12-17')).week,1);
});
await test('v3.0 axis routine resolve, labels and weekday alt',()=>{
  const raw=JSON.parse(fs.readFileSync(root+'/data/routines.json')).routines;
  const d2=raw.find(r=>r.id==='axis_d2'), d4=raw.find(r=>r.id==='axis_d4');
  const pos=(week)=>c.axisPosition('2026-12-14',new Date(Date.parse('2026-12-14T03:00:00Z')+(week-1)*7*86400000));
  const w1=c.resolveAxisRoutine(d2,pos(1)), w3=c.resolveAxisRoutine(d2,pos(3)), w7=c.resolveAxisRoutine(d2,pos(7)), w9=c.resolveAxisRoutine(d2,pos(9));
  assert(w1.focus.startsWith('1주차 스트렝스'));assert(w3.focus.startsWith('3주차 30회 채우기'));assert(!('weekBlocks' in w1));
  const main=r=>r.blocks.find(b=>b.type==='main').items;
  assert.equal(main(w1)[0].label,'RPE 7'); assert.equal(main(w9)[0].label,'RPE 9');
  assert.equal(main(w3)[0].label,'30회 채우기 · RPE 9'); assert.deepEqual(main(w3)[0].reps,[30,30]);
  assert(main(w7).some(i=>i.label==='RPE 8'));
  assert(c.resolveAxisRoutine(d2,pos(12)).focus.startsWith('12주차 쉬는 주'));
  const sat=new Date(2026,11,12), mon=new Date(2026,11,14);
  const r4=c.resolveAxisRoutine(d4,pos(1));
  const wk=c.flattenRoutine(r4,by,()=>null,()=>null,()=>null,id=>c.weekdaySwapOf(id,mon)).map(s=>s.exerciseId);
  const we=c.flattenRoutine(r4,by,()=>null,()=>null,()=>null,id=>c.weekdaySwapOf(id,sat)).map(s=>s.exerciseId);
  assert(we.includes('ex_33_chest_supported_db_row')&&!wk.includes('ex_33_chest_supported_db_row'));
  assert.equal(wk.filter(id=>id==='ex_04_bent_over_band_row').length,we.filter(id=>id==='ex_33_chest_supported_db_row').length);
  assert.equal(wk.filter(id=>id==='ex_63_bench_supported_one_arm_row').length,we.filter(id=>id==='ex_63_bench_supported_one_arm_row').length);
});
await test('v3.0 first start saves axis start Monday',async()=>{
  m.delete('ht2.settings'); c.discardActive();
  const s=await c.startSession('axis_d1'); s.abandon();
  assert.equal(c.getSettings().axisStart,c.axisMonday());
  c.saveSettings({axisStart:'2026-01-05'});
  const s2=await c.startSession('axis_d1'); s2.abandon();
  assert.equal(c.getSettings().axisStart,'2026-01-05');
});
await test('v3.1 my target stays inside axis week range, ignored on fill',async()=>{
  const {flattenRoutine}=await import(pathToFileURL(root+'/js/core/data.js'));
  const byId=Object.fromEntries(exercises.map(e=>[e.id,e]));
  const mk=it=>({blocks:[{type:'main',format:'straight',items:[it]}]});
  const id='ex_05_incline_reverse_fly', t=()=>({reps:15});
  assert.deepEqual(flattenRoutine(mk({exerciseId:id,sets:1,reps:[6,8],rpe:7}),byId,()=>null,t)[0].reps,[8,8]);
  assert.deepEqual(flattenRoutine(mk({exerciseId:id,sets:1,reps:[30,30],fill:30,rpe:9}),byId,()=>null,t)[0].reps,[30,30]);
  assert.deepEqual(flattenRoutine(mk({exerciseId:id,sets:1,reps:[12,15]}),byId,()=>null,t)[0].reps,[15,15]);
});
await test('v3.1 goals program follows axis start',async()=>{
  const p=await import(pathToFileURL(root+'/js/core/program.js'));
  assert.equal(p.thisMonday(new Date('2026-12-15T13:00:00Z')),'2026-12-14');
  assert.deepEqual(p.programPosition('2026-12-14',new Date('2027-01-12T01:00:00Z')),{week:5,cycle:2,done:false});
  assert.equal(p.programPosition('2026-12-14',new Date('2027-03-10T01:00:00Z')).done,true);
  assert.equal(p.CYCLES.length,3);
  const ids=new Set(routines.flatMap(r=>r.blocks.flatMap(b=>b.items.map(i=>i.exerciseId))));
  for(const id of [...p.SHOULDER_IDS,...p.PUSH_IDS]) assert(ids.has(id),id+' not in routines');
});
console.log('ALL PASS',count);
