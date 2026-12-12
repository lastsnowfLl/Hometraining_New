const keys = {
  records: "ht2.records",
  active: "ht2.active",
  settings: "ht2.settings"
};
// 빈 운동 기록 기본값을 만든다.
const defaults = () => ({
  schemaVersion: 1,
  sessions: []
});
// 기본 사용자 설정을 만든다.
const settings = () => ({
  sound: true,
  vibrate: true,
  weeklyTarget: 4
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
    && Array.isArray(v.sets)
    && Number.isInteger(v.stepIndex)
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
  return {
    ...settings(),
    ...read(keys.settings, settings, v => v
      && typeof v === "object"
      && [4, 5].includes(v.weeklyTarget))
  };
}
// 주간 목표를 확인하고 사용자 설정을 저장한다.
export function saveSettings(s) {
  const v = {
    ...getSettings(),
    ...s
  };
  if (![4, 5].includes(v.weeklyTarget))
    throw new Error("주간 목표는 4 또는 5");
  return write(keys.settings, v);
}
// 전체 기록을 JSON 백업 Blob으로 반환한다.
export function exportBackup() {
  return new Blob([JSON.stringify({
      schemaVersion: 1,
      sessions: getRecords()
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
  return {
    added,
    skipped
  };
}
