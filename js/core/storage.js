const keys = {
  records: "ht2.records",
  active: "ht2.active",
  settings: "ht2.settings",
  body: "ht2.body"
};
// 빈 운동 기록 기본값을 만든다.
const defaults = () => ({
  schemaVersion: 1,
  sessions: []
});
// 기본 사용자 설정을 만든다.
const settings = () => ({
  sound: true,
  vibrate: true
});
// 저장값을 읽고 손상된 원본을 별도 보관한다.
function read(key, fallback, valid) {
  const raw = localStorage.getItem(key);
  if (raw === null)
    return fallback();
  try {
    const value = JSON.parse(raw);
    if (!valid(value))
      throw new Error("형식 오류");
    return value;
  }
  catch {
    localStorage.setItem(`${key}.broken-${Date.now()}`, raw);
    localStorage.removeItem(key);
    return fallback();
  }
}
// 값을 JSON으로 저장하고 반환한다.
function write(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
  return value;
}
// 백업 및 기록 전체의 형식을 확인한다.
const validRecords = v => v?.schemaVersion === 1
  && Array.isArray(v.sessions)
  && v.sessions.every(validSession);
// 개별 세션과 세트 기록 형식을 확인한다.
function validSession(s) {
  return !!s
    && typeof s.id === "string"
    && typeof s.routineId === "string"
    && Number.isFinite(Date.parse(s.startedAt))
    && Number.isFinite(Date.parse(s.endedAt))
    && Array.isArray(s.sets)
    && s.sets.every(x => x
    && typeof x.exerciseId === "string"
    && Number.isFinite(Date.parse(x.completedAt)));
}
// 완료 세션 목록을 읽는다.
export function getRecords() {
  return read(keys.records, defaults, validRecords).sessions;
}
// 중복 ID를 제외하고 완료 세션을 저장한다.
export function addRecord(rec) {
  if (!validSession(rec))
    throw new Error("세션 기록 형식 오류");
  const sessions = getRecords();
  if (!sessions.some(s => s.id === rec.id))
    sessions.push(rec);
  write(keys.records, {
    schemaVersion: 1,
    sessions
  });
  return rec;
}
// 진행 중인 운동 상태를 읽는다.
export function getActive() {
  return read(keys.active, () => null, v => v === null
    || typeof v.routineId === "string"
    && Array.isArray(v.steps)
    && v.steps.length > 0
    && v.steps.every(step => step && typeof step.exerciseId === "string")
    && Array.isArray(v.sets)
    && Number.isInteger(v.stepIndex)
    && v.stepIndex >= 0
    && (v.phase === "done" ? v.stepIndex <= v.steps.length : v.stepIndex < v.steps.length)
    && ["ready", "work", "rest", "done"].includes(v.phase));
}
// 진행 중인 운동 상태를 저장한다.
export function saveActive(a) {
  return write(keys.active, a);
}
// 진행 중인 운동 상태를 삭제한다.
export function clearActive() {
  localStorage.removeItem(keys.active);
}
// 기본값과 저장된 사용자 설정을 합친다.
export function getSettings() {
  const { weeklyTarget, ...saved } = read(keys.settings, settings,
    v => v && typeof v === "object" && !Array.isArray(v));
  return { ...settings(), ...saved };
}
// 이전 주간 목표를 제외하고 설정을 저장한다.
export function saveSettings(s) {
  const { weeklyTarget, ...v } = { ...getSettings(), ...s };
  return write(keys.settings, v);
}
// v2.8: 운동별 내 목표(횟수 또는 시간)를 읽는다. 없으면 null.
export function getTarget(exerciseId) {
  const t = getSettings().targets;
  return t && typeof t === "object" ? t[exerciseId] ?? null : null;
}
// v2.8: 운동별 내 목표를 저장한다. value가 null이면 기본값으로 되돌린다.
export function saveTarget(exerciseId, value) {
  const cur = getSettings().targets;
  const targets = { ...(cur && typeof cur === "object" ? cur : {}) };
  if (value)
    targets[exerciseId] = value;
  else
    delete targets[exerciseId];
  return saveSettings({ targets });
}
// v2.9: 선택형 자리(예: 벽 스쿼트 3종)에서 사용자가 고른 종목 id. 없으면 null.
export function getChoice(slotId) {
  const c = getSettings().choices;
  return c && typeof c === "object" ? c[slotId] ?? null : null;
}
// v2.9: 선택형 자리의 종목을 저장한다. exerciseId가 null이거나 기본 종목이면 기본으로 되돌린다.
export function saveChoice(slotId, exerciseId) {
  const cur = getSettings().choices;
  const choices = { ...(cur && typeof cur === "object" ? cur : {}) };
  if (exerciseId && exerciseId !== slotId)
    choices[slotId] = exerciseId;
  else
    delete choices[slotId];
  return saveSettings({ choices });
}
// v2.10: 인바디(체성분) 기록. 이 기기에만 저장한다.
const optNum = v => v === undefined || v === null || Number.isFinite(v);
const validBodyEntry = b => !!b && /^\d{4}-\d{2}-\d{2}$/.test(b.date) && Number.isFinite(b.weightKg) && Number.isFinite(b.smmKg) && Number.isFinite(b.fatPct)
  && optNum(b.abdRatio) && optNum(b.visceralLv); // v2.10: 복부지방률·내장지방레벨은 선택
export function getBodyEntries() {
  const v = read(keys.body, () => [], x => Array.isArray(x) && x.every(validBodyEntry));
  return [...v].sort((a, b) => a.date.localeCompare(b.date));
}
// 같은 날짜가 있으면 바꾸고 없으면 추가한다.
export function saveBodyEntry(entry) {
  if (!validBodyEntry(entry))
    throw new Error("체성분 기록 형식 오류");
  const list = getBodyEntries().filter(b => b.date !== entry.date);
  list.push(entry);
  list.sort((a, b) => a.date.localeCompare(b.date));
  return write(keys.body, list);
}
export function deleteBodyEntry(date) {
  return write(keys.body, getBodyEntries().filter(b => b.date !== date));
}
// 모든 운동 기록과 진행 중 운동을 지운다(v2.4 초기화). 설정(소리·진동)은 남긴다.
export function clearAllRecords() {
  localStorage.removeItem(keys.records);
  localStorage.removeItem(keys.active);
}
// 전체 기록을 JSON 백업 Blob으로 반환한다.
export function exportBackup() {
  return new Blob([JSON.stringify({
      schemaVersion: 1,
      sessions: getRecords(),
      body: getBodyEntries()
    }, null, 2)], {
    type: "application/json"
  });
}
// 백업을 읽고 중복 ID를 제외해 병합한다.
export async function importBackup(file) {
  const v = JSON.parse(await file.text());
  if (!validRecords(v))
    throw new Error("지원하지 않는 백업 형식");
  const sessions = getRecords(), ids = new Set(sessions.map(s => s.id));
  let added = 0, skipped = 0;
  for (const s of v.sessions) {
    if (ids.has(s.id)) {
      skipped++;
      continue;
    }
    ids.add(s.id);
    sessions.push(s);
    added++;
  }
  write(keys.records, {
    schemaVersion: 1,
    sessions
  });
  // v2.10: 백업에 체성분 기록이 있으면 날짜 기준으로 합친다(이미 있는 날짜는 유지).
  if (Array.isArray(v.body)) {
    const have = new Set(getBodyEntries().map(b => b.date));
    for (const b of v.body)
      if (validBodyEntry(b) && !have.has(b.date))
        saveBodyEntry(b);
  }
  return {
    added,
    skipped
  };
}
