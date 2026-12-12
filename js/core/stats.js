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

// 한국 날짜 기준 월간 달력과 운동 기록 요약을 만든다.
export function monthCalendar(records, routines, year, month, now = new Date()) {
  const instant = new Date(now);
  const today = dateKey(Number.isFinite(+instant) ? instant : new Date());
  const valid = Number.isInteger(year) && year >= 1 && year <= 9998
    && Number.isInteger(month) && month >= 1 && month <= 12;
  if (!valid) {
    year = Number(today.slice(0, 4));
    month = Number(today.slice(5, 7));
  }
  // UTC 날짜 객체를 달력 좌표로만 사용해 실행 환경의 시간대 영향을 없앤다.
  const first = new Date(0);
  first.setUTCFullYear(year, month - 1, 1);
  first.setUTCHours(0, 0, 0, 0);
  const next = new Date(first);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const cursor = new Date(first);
  cursor.setUTCDate(cursor.getUTCDate() - (cursor.getUTCDay() + 6) % 7);
  const routineMap = new Map((Array.isArray(routines) ? routines : [])
    .filter(r => r && typeof r.id === 'string').map(r => [r.id, r]));
  const grouped = new Map();
  const rows = valid && Array.isArray(routines) ? list(records) : [];
  // 종료 시각 순서로 정렬하고 날짜별 표시 데이터를 구성한다.
  for (const s of (Array.isArray(rows) ? rows : []).filter(s =>
    s && Number.isFinite(Date.parse(s.endedAt))).slice().sort((a, b) =>
    Date.parse(a.endedAt) - Date.parse(b.endedAt))) {
    const date = dateKey(new Date(s.endedAt));
    const r = routineMap.get(s.routineId);
    const sessions = grouped.get(date) ?? [];
    sessions.push({
      id: s.id,
      routineId: s.routineId,
      name: r?.name ?? '이전 루틴',
      day: r?.day ?? null,
      kind: r?.kind ?? null,
      startedAt: s.startedAt,
      endedAt: s.endedAt,
      setCount: Array.isArray(s.sets) ? s.sets.length : 0
    });
    grouped.set(date, sessions);
  }
  const summary = { total: 0, strength: 0, cardio: 0, recovery: 0,
    activeDays: 0, longestStreak: 0 };
  const weeks = [];
  let streak = 0;
  // 마지막 주 일요일까지 채우되 월간 통계는 해당 월만 집계한다.
  while (cursor < next) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      const date = cursor.toISOString().slice(0, 10);
      const inMonth = cursor >= first && cursor < next;
      const sessions = grouped.get(date) ?? [];
      week.push({ date, day: cursor.getUTCDate(), inMonth,
        isToday: date === today, isFuture: date > today, sessions });
      if (inMonth) {
        summary.total += sessions.length;
        for (const s of sessions) {
          if (['strength', 'cardio', 'recovery'].includes(s.kind)) summary[s.kind]++;
        }
        if (sessions.length) {
          summary.activeDays++;
          summary.longestStreak = Math.max(summary.longestStreak, ++streak);
        } else streak = 0;
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  }
  return { year, month, weeks, summary };
}
