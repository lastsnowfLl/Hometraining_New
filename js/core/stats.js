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
    // v3.1: 축분할은 필수 4일(D1~D4), D5·D6은 선택이라 주간 목표를 4로 둔다.
    target: 4,
    rate: Math.min(1, days.length / 4),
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

// v2.11(사용자 요청, Claude): 부위별 사용량·종목별 기록/통계.
// 부위 6개(등·어깨·팔·가슴·하체·코어). 세트 수로 센다: 주 근육 부위 1, 보조 근육 부위 0.5(같은 부위면 1만).
export const BODY_PARTS = [
  ["back", "등"], ["shoulders", "어깨"], ["arms", "팔"],
  ["chest", "가슴"], ["legs", "하체"], ["core", "코어"]
];
const PART_OF = {
  back: "back", shoulders: "shoulders", "rear-delts": "shoulders", triceps: "arms", biceps: "arms",
  chest: "chest", glutes: "legs", hamstrings: "legs", quads: "legs", core: "core"
};
function setWeights(ex) {
  const w = {};
  for (const m of ex?.muscles?.secondary ?? []) if (PART_OF[m]) w[PART_OF[m]] = 0.5;
  for (const m of ex?.muscles?.primary ?? []) if (PART_OF[m]) w[PART_OF[m]] = 1;
  return w;
}
function emptyParts() { return Object.fromEntries(BODY_PARTS.map(([k]) => [k, 0])); }
function addSets(out, sets, exercisesById, from, to) {
  for (const x of sets) {
    const t = Date.parse(x.completedAt);
    if (!Number.isFinite(t) || (from != null && t < from) || (to != null && t >= to)) continue;
    const w = setWeights(exercisesById[x.exerciseId]);
    for (const k in w) out[k] += w[k];
  }
  return out;
}
const allSets = records => list(records).flatMap(s => (s.sets ?? []).map(x => ({ ...x, completedAt: x.completedAt ?? s.endedAt })));
const kstMidnight = d => Date.parse(`${dateKey(d)}T00:00:00+09:00`);

// days: 7·30·90 또는 null(전체). 오늘을 포함한 최근 days일.
export function muscleUsage(records, exercisesById, days = 7, now = new Date()) {
  const n = new Date(now);
  const from = days ? kstMidnight(n) - (days - 1) * 86400000 : null;
  return addSets(emptyParts(), allSets(records), exercisesById, from, +n + 1);
}

// 한 종목의 기록을 날짜별로 묶는다(최근 날짜가 앞).
export function exerciseHistory(records, exerciseId) {
  const byDate = new Map();
  for (const x of allSets(records)) {
    if (x.exerciseId !== exerciseId) continue;
    const t = Date.parse(x.completedAt);
    if (!Number.isFinite(t)) continue;
    const d = dateKey(new Date(t));
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d).push({ weightKg: x.weightKg ?? null, reps: x.reps ?? null, durationSec: x.durationSec ?? null, t });
  }
  return [...byDate.entries()]
    .map(([date, sets]) => ({ date, sets: sets.sort((a, b) => a.t - b.t).map(({ t, ...s }) => s) }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

// 종목 통계. series: 날짜별 대표값(오래된 날짜가 앞). 대표값 = 최고 무게(kg) → 없으면 최고 횟수 → 최고 시간(초).
export function exerciseStats(records, exerciseId) {
  const days = exerciseHistory(records, exerciseId).reverse();
  let totalSets = 0, volumeKg = 0, bestKg = null, bestReps = null, bestSec = null;
  for (const d of days) for (const s of d.sets) {
    totalSets++;
    if (s.weightKg && s.reps) volumeKg += s.weightKg * s.reps;
    if (s.weightKg != null && (bestKg == null || s.weightKg > bestKg)) bestKg = s.weightKg;
    if (s.reps != null && (bestReps == null || s.reps > bestReps)) bestReps = s.reps;
    if (s.durationSec != null && (bestSec == null || s.durationSec > bestSec)) bestSec = s.durationSec;
  }
  const metric = bestKg ? "kg" : bestReps ? "reps" : bestSec ? "sec" : null;
  const pick = s => metric === "kg" ? s.weightKg : metric === "reps" ? s.reps : s.durationSec;
  const series = metric ? days.map(d => ({ date: d.date, value: Math.max(...d.sets.map(s => pick(s) ?? 0)) })) : [];
  return { days: days.length, totalSets, volumeKg: Math.round(volumeKg), bestKg, bestReps, bestSec, metric, series };
}

// 단계 번호가 없는 예전 기록은 순서대로 한 번씩만 매칭한다.
export function doneSummary(sets, steps) {
  const totals = { warmup: 0, main: 0, cooldown: 0 };
  const counts = new Map();
  let cursor = 0;
  for (const set of sets) {
    const match = s => s && (s.exerciseId === set.exerciseId || s.exerciseId === set.swappedFrom)
      && (set.setIndex == null || s.setIndex === set.setIndex);
    let i = set.stepIndex;
    if (!Number.isInteger(i) || i < cursor || !match(steps[i]))
      i = steps.findIndex((s, j) => j >= cursor && match(s));
    if (i < 0) continue;
    cursor = i + 1;
    const type = steps[i].blockType;
    totals[type === "warmup" || type === "cooldown" ? type : "main"]++;
    counts.set(set.exerciseId, (counts.get(set.exerciseId) ?? 0) + 1);
  }
  return { ...totals, exercises: Array.from(counts, ([exerciseId, sets]) => ({ exerciseId, sets })) };
}

// 한국 날짜별 최고 횟수. 사용 일수가 같으면 최근 사용한 무게를 우선한다.
export function sameWeightSeries(records, exerciseId) {
  const byWeight = {}, recent = new Map();
  let defaultWeight = null;
  for (const { date, sets } of exerciseHistory(records, exerciseId).reverse()) {
    const best = new Map();
    for (const { weightKg: kg, reps } of sets) {
      if (!Number.isFinite(kg) || kg <= 0 || !Number.isFinite(reps) || reps <= 0) continue;
      best.set(kg, Math.max(best.get(kg) ?? 0, reps));
      recent.delete(kg);
      recent.set(kg, true);
      defaultWeight = kg;
    }
    for (const [kg, maxReps] of best)
      (byWeight[kg] ??= []).push({ date, maxReps });
  }
  const weights = [...recent.keys()].reverse().sort((a, b) => byWeight[b].length - byWeight[a].length);
  return { weights, defaultWeight, byWeight };
}

// 월요일을 시작점으로 삼아 월말과 연말에도 일곱 칸을 구성한다.
export function weekStrip(records, now = new Date()) {
  const today = dateKey(new Date(now));
  const monday = new Date(today + "T00:00:00Z");
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(+monday + i * 86400000);
    const date = d.toISOString().slice(0, 10);
    return { date, dayOfMonth: d.getUTCDate(), isToday: date === today, routineIds: [] };
  });
  for (const s of list(records).filter(s => Number.isFinite(Date.parse(s?.endedAt)))
    .sort((a, b) => Date.parse(a.endedAt) - Date.parse(b.endedAt))) {
    const date = dateKey(new Date(s.endedAt));
    days.find(d => d.date === date)?.routineIds.push(s.routineId);
  }
  return days;
}
