const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
// 한국 시간 기준 날짜 문자열을 만든다.
function dateKey(d) {
  const p = Object.fromEntries(fmt.formatToParts(d).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
// 배열 또는 기록 객체에서 세션 목록을 얻는다.
const list = r => Array.isArray(r) ? r : r?.sessions ?? [];
// 한국 시간 기준 이번 주 완료 횟수와 달성률을 계산한다.
export function weeklyProgress(records, now = new Date(), legacyNow = new Date()) {
  // 이전 화면의 숫자 목표 인자는 무시한다.
  if (typeof now === "number") now = legacyNow;
  const n = new Date(now),
    today = dateKey(n),
    mid = new Date(`${today}T00:00:00+09:00`),
    dow = new Date(`${today}T00:00:00Z`).getUTCDay(),
    start = +mid - ((dow + 6) % 7) * 86400000,
    end = start + 7 * 86400000;
  const days = list(records).filter(s => {
    const t = Date.parse(s.endedAt);
    return t >= start && t < end && t <= +n;
  }).sort((a, b) => Date.parse(a.endedAt) - Date.parse(b.endedAt)).map(s => ({
    date: dateKey(new Date(s.endedAt)),
    routineId: s.routineId
  }));
  return {
    done: days.length,
    target: 7,
    rate: days.length / 7,
    days
  };
}
// 해당 루틴의 마지막 완료 시각을 반환한다.
export function lastPerformed(records, routineId) {
  const dates = list(records)
    .filter(s => s.routineId === routineId)
    .map(s => Date.parse(s.endedAt))
    .filter(Number.isFinite);
  return dates.length ? new Date(Math.max(...dates)) : null;
}
// 해당 종목의 최신 중량과 횟수를 반환한다.
export function lastSetOf(records, exerciseId) {
  let latest = null;
  for (const s of list(records))
    for (const x of s.sets ?? [])
      if (x.exerciseId === exerciseId
        && (!latest
        || Date.parse(x.completedAt) >= Date.parse(latest.completedAt)))
        latest = x;
  return latest ? {
    weightKg: latest.weightKg ?? null,
    reps: latest.reps ?? null
  } : null;
}
