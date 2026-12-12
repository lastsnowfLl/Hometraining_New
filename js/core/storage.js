const keys={records:'ht2.records',active:'ht2.active',settings:'ht2.settings'};
const defaults=()=>({schemaVersion:1,sessions:[]});
const settings=()=>({sound:true,vibrate:true,weeklyTarget:4});
function read(key,fallback,valid){const raw=localStorage.getItem(key);if(raw===null)return fallback();try{const value=JSON.parse(raw);if(!valid(value))throw new Error('형식 오류');return value}catch{localStorage.setItem(`${key}.broken-${Date.now()}`,raw);localStorage.removeItem(key);return fallback()}}
function write(key,value){localStorage.setItem(key,JSON.stringify(value));return value}
const validRecords=v=>v?.schemaVersion===1&&Array.isArray(v.sessions)&&v.sessions.every(validSession);
function validSession(s){return !!s&&typeof s.id==='string'&&typeof s.routineId==='string'&&Number.isFinite(Date.parse(s.startedAt))&&Number.isFinite(Date.parse(s.endedAt))&&Array.isArray(s.sets)&&s.sets.every(x=>x&&typeof x.exerciseId==='string'&&Number.isFinite(Date.parse(x.completedAt)))}
export function getRecords(){return read(keys.records,defaults,validRecords).sessions}
export function addRecord(rec){if(!validSession(rec))throw new Error('세션 기록 형식 오류');const sessions=getRecords();if(!sessions.some(s=>s.id===rec.id))sessions.push(rec);write(keys.records,{schemaVersion:1,sessions});return rec}
export function getActive(){return read(keys.active,()=>null,v=>v===null||typeof v.routineId==='string'&&Array.isArray(v.steps)&&Array.isArray(v.sets)&&Number.isInteger(v.stepIndex)&&['ready','work','rest','done'].includes(v.phase))}
export function saveActive(a){return write(keys.active,a)}
export function clearActive(){localStorage.removeItem(keys.active)}
export function getSettings(){return {...settings(),...read(keys.settings,settings,v=>v&&typeof v==='object'&&[4,5].includes(v.weeklyTarget))}}
export function saveSettings(s){const v={...getSettings(),...s};if(![4,5].includes(v.weeklyTarget))throw new Error('주간 목표는 4 또는 5');return write(keys.settings,v)}
export function exportBackup(){return new Blob([JSON.stringify({schemaVersion:1,sessions:getRecords()},null,2)],{type:'application/json'})}
export async function importBackup(file){const v=JSON.parse(await file.text());if(!validRecords(v))throw new Error('지원하지 않는 백업 형식');const sessions=getRecords(),ids=new Set(sessions.map(s=>s.id));let added=0,skipped=0;for(const s of v.sessions){if(ids.has(s.id)){skipped++;continue}ids.add(s.id);sessions.push(s);added++}write(keys.records,{schemaVersion:1,sessions});return {added,skipped}}
