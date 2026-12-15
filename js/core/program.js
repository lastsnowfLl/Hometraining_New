// v2.10 (2026-12-13, 사용자 요청 예외로 Claude 작성)
// 목표 페이지: 2주마다 넣는 인바디 수치를 분석하고, 12주(2주 × 6주기) 증가 계획을 알려 준다.
// 모든 계산은 이 기기에서만 하고, 체성분 수치는 저장소에 올리지 않는다.

// 복근이 보이기 시작하는 체지방률(남성 일반 범위 10~12%의 위쪽 값).
export const ABS_FAT_PCT = 12;
// 12주 핵심 목표 운동. 사이드 레터럴은 사용자 요청(부상 위험)으로 뺐다(2026-12-13).
// 아놀드 프레스는 오른쪽 어깨 앞 통증으로 루틴에서 빠져(2026-12-14) 사용자 선택에 따라
// 리버스 플라이(뒤 어깨) + 벤치 덤벨 프레스(가슴·어깨 앞)로 바꿨다(2026-12-15).
// 평일에는 인클라인 벤치를 못 써서 자동 대체 종목(ex_64, ex_62)이 나오므로 함께 묶는다.
export const SHOULDER_IDS = [
  "ex_05_incline_reverse_fly",
  "ex_64_seated_bent_over_reverse_fly"
];
export const PRESS_IDS = [
  "ex_32_incline_db_press",
  "ex_62_flat_bench_db_press"
];
export const PUSH_IDS = ["ex_55_floor_push_up"];
export const FOCUS_IDS = [...SHOULDER_IDS, ...PRESS_IDS, ...PUSH_IDS];
// 화면에 보여 줄 핵심 목표 묶음(첫 id가 대표).
export const FOCUS_GROUPS = [
  { label: "리버스 플라이", ids: SHOULDER_IDS, why: "뒤 어깨 · 둥근 어깨 펴기" },
  { label: "벤치 덤벨 프레스", ids: PRESS_IDS, why: "가슴 · 어깨 앞(불편하면 무게 유지)" },
  { label: "푸시업", ids: PUSH_IDS, why: "가슴 · 팔 · 몸통 버티기" }
];
// 집에 있는 덤벨 무게 단계.
export const DB_STEPS = [5, 7, 10];

// 2주씩 6주기. reps: 이번 주기에 '내 목표'에 더할 횟수(기본 상한 기준), apply: 적용 버튼 대상.
export const CYCLES = [
  {
    n: 1, weeks: "1~2주", title: "기준 잡기",
    train: ["지금 루틴과 무게 그대로 해요.", "세트마다 2~3회 더 할 수 있을 만큼 여유가 남는지 확인해요."],
    food: "먹는 양은 그대로, 단백질만 하루 100g 정도로 맞춰요.",
    reps: 0, apply: []
  },
  {
    n: 2, weeks: "3~4주", title: "횟수 늘리기",
    train: ["리버스 플라이·벤치 덤벨 프레스·푸시업의 목표를 2회씩 올려요.", "무게는 그대로예요."],
    food: "하루 300kcal 덜 먹어요(간식·음료 하나 줄이기).",
    reps: 2, apply: FOCUS_IDS
  },
  {
    n: 3, weeks: "5~6주", title: "무게 올리기",
    train: ["목표 횟수를 모든 세트에서 채운 덤벨 운동은 한 단계(5→7kg, 7→10kg) 올려요.", "무게를 올린 운동은 횟수를 기본값부터 다시 시작해요(내 목표 '기본값으로')."],
    food: "하루 300kcal 덜 먹기 유지. 근육이 줄면 200kcal로 줄여요.",
    reps: 0, apply: []
  },
  {
    n: 4, weeks: "7~8주", title: "천천히 내리기",
    train: ["리버스 플라이·벤치 프레스는 내릴 때 3초에 걸쳐 천천히 내려요(같은 무게·횟수라도 더 힘들어요).", "푸시업도 내려갈 때 3초."],
    food: "체지방률이 2주에 0.3%p도 안 줄면 하루 200kcal 더 줄여요.",
    reps: 0, apply: []
  },
  {
    n: 5, weeks: "9~10주", title: "다시 횟수 늘리기",
    train: ["올린 무게에서 리버스 플라이·벤치 프레스·푸시업 목표를 2회씩 올려요.", "자세가 무너지거나 오른쪽 어깨 앞이 불편하면 무게를 올리지 말고 횟수만 늘려요."],
    food: "단백질 100g 유지, 줄인 양 유지.",
    reps: 2, apply: FOCUS_IDS
  },
  {
    n: 6, weeks: "11~12주", title: "정리와 회복",
    train: ["11주차는 평소대로 해요.", "12주차는 모든 운동을 한 세트씩 덜 해서 몸을 회복시켜요.", "12주차 끝에 인바디를 재고 같은 자리·조명에서 사진을 찍어 처음과 비교해요."],
    food: "12주차는 먹는 양을 원래대로 돌려도 돼요.",
    reps: 0, apply: []
  }
];

const DAY = 86400000;
const toDate = s => new Date(`${s}T00:00:00`);

// 시작일(YYYY-MM-DD)과 오늘로 주차·주기를 구한다. 12주가 지나면 6주기로 둔다.
export function programPosition(startDate, today = new Date()) {
  if (!startDate) return null;
  const days = Math.floor((new Date(today.getFullYear(), today.getMonth(), today.getDate()) - toDate(startDate)) / DAY);
  const week = Math.max(1, Math.floor(days / 7) + 1);
  const cycle = Math.min(6, Math.ceil(Math.min(week, 12) / 2));
  return { week, cycle, done: week > 12 };
}

// 체지방률 목표까지 빼야 할 지방(kg): 제지방량을 유지한다고 보고 계산한다.
export function fatToLose(entry, goalPct = ABS_FAT_PCT) {
  const lean = entry.weightKg * (1 - entry.fatPct / 100);
  const goalWeight = lean / (1 - goalPct / 100);
  return Math.max(0, entry.weightKg - goalWeight);
}

// 바로 앞 기록과 비교해 2주 변화를 해석한다. 결과는 [{level:'good'|'warn'|'info', text}].
export function analyzeChange(prev, cur) {
  if (!prev || !cur) return [];
  const days = Math.max(1, Math.round((toDate(cur.date) - toDate(prev.date)) / DAY));
  const per14 = v => v * 14 / days;
  const dFat = per14(cur.fatPct - prev.fatPct);
  const dSmm = per14(cur.smmKg - prev.smmKg);
  const dW = per14(cur.weightKg - prev.weightKg);
  const out = [];
  if (dFat <= -0.4) out.push({ level: "good", text: `체지방률이 2주 기준 ${Math.abs(dFat).toFixed(1)}%p 줄었어요. 지금 식단을 유지하세요.` });
  else if (dFat < 0) out.push({ level: "info", text: `체지방률이 조금(${Math.abs(dFat).toFixed(1)}%p) 줄었어요. 더 빠르게 하려면 하루 200kcal 더 줄여 보세요.` });
  else out.push({ level: "warn", text: `체지방률이 줄지 않았어요(+${dFat.toFixed(1)}%p). 간식·음료를 먼저 줄이고 하루 300kcal 덜 먹어 보세요.` });
  if (dSmm >= 0.1) out.push({ level: "good", text: `골격근이 ${dSmm.toFixed(1)}kg 늘었어요. 운동 강도가 잘 맞아요.` });
  else if (dSmm > -0.3) out.push({ level: "info", text: "골격근은 그대로예요. 이번 주기 계획대로 횟수나 무게를 올려 보세요." });
  else out.push({ level: "warn", text: `골격근이 ${Math.abs(dSmm).toFixed(1)}kg 줄었어요. 너무 적게 먹었을 수 있어요. 하루 200kcal 더 먹고 단백질 100g을 챙기세요.` });
  // 선택 칸: 복부지방률(남성 0.90 미만이 표준)·내장지방레벨(낮을수록 좋음)
  if (Number.isFinite(prev.abdRatio) && Number.isFinite(cur.abdRatio)) {
    const d = cur.abdRatio - prev.abdRatio;
    out.push({ level: d < 0 ? "good" : d > 0 ? "warn" : "info", text: `복부지방률 ${prev.abdRatio.toFixed(2)} → ${cur.abdRatio.toFixed(2)}${d < 0 ? ". 배 둘레 지방이 줄고 있어요." : d > 0 ? ". 배 둘레가 늘었어요. 식단부터 점검해요." : " 그대로예요."}${cur.abdRatio < 0.9 ? " 표준(0.90 미만)이에요." : ""}` });
  }
  if (Number.isFinite(prev.visceralLv) && Number.isFinite(cur.visceralLv) && cur.visceralLv !== prev.visceralLv)
    out.push({ level: cur.visceralLv < prev.visceralLv ? "good" : "warn", text: `내장지방레벨 ${prev.visceralLv} → ${cur.visceralLv}.` });
  if (dW < -1.3) out.push({ level: "warn", text: "체중이 2주에 1.3kg 넘게 빠졌어요. 너무 빠르면 근육도 빠지니 조금 더 드세요." });
  if (days < 10) out.push({ level: "info", text: `앞 기록과 ${days}일 차이라 2주로 환산했어요. 2주 간격으로 재면 더 정확해요.` });
  return out;
}

// 다음 측정 권장일(마지막 기록 + 14일).
export function nextMeasureDate(entries) {
  const last = entries.at(-1);
  if (!last) return null;
  const d = new Date(toDate(last.date).getTime() + 14 * DAY);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// ---------------------------------------------------------------------
// v2.16 12주 탭 (2026-12-15, 사용자 요청 예외로 Claude 작성)
// 운동 하나의 '지금'과 '12주 끝 목표'를 CYCLES 규칙으로 계산한다.
//  - 덤벨: 3단계에서 한 단계 무게 올리기. 핵심 운동은 올린 무게로 범위 위쪽~+2회(5단계).
//  - 덤벨이 이미 10kg이면 무게 대신 횟수(+2회).
//  - 푸시업(핵심): 2·5단계에서 +2회씩.
//  - 원판 등 그 밖의 무게 운동: 무게 그대로 범위 위쪽 횟수를 모든 세트에서.
// range: 루틴에 적힌 횟수 범위 [아래, 위], last: 최근 기록 {weightKg, reps} 또는 null.
// ---------------------------------------------------------------------
export function twelveWeekTarget(exercise, range, last = null) {
  const [lo, hi] = range;
  const focus = FOCUS_IDS.includes(exercise.id);
  const type = exercise.load?.type;
  const startKg = Number.isFinite(last?.weightKg) && last.weightKg > 0
    ? last.weightKg : (exercise.load?.suggestedKg ?? null);
  const now = { kg: startKg, reps: [lo, hi], fromRecord: !!last };
  if (type === "dumbbell-pair" || type === "dumbbell-single") {
    const next = DB_STEPS.find(k => k > (startKg ?? 0));
    if (next) return { now, goal: { kg: next, reps: focus ? [hi, hi + 2] : [lo, hi] }, how: "무게 한 단계" };
    return { now, goal: { kg: startKg, reps: [hi + 2, hi + 2] }, how: "덤벨이 10kg까지라 횟수로" };
  }
  if (focus) return { now, goal: { kg: startKg, reps: [hi + 4, hi + 4] }, how: "2주기마다 +2회" };
  return { now, goal: { kg: startKg, reps: [hi, hi] }, how: "모든 세트 위쪽 횟수" };
}

// 12주 시작일·끝날(YYYY-MM-DD).
export function programRange(startDate) {
  if (!startDate) return null;
  const end = new Date(toDate(startDate).getTime() + 83 * DAY);
  return { start: startDate, end: `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(end.getDate()).padStart(2, "0")}` };
}


// 여러 종목(예: 주말 원래 종목과 평일 대체 종목) 중 가장 최근 세트 {weightKg, reps}.
export function lastSetOfAny(records, ids) {
  let latest = null;
  for (const s of Array.isArray(records) ? records : [])
    for (const x of s.sets ?? [])
      if (ids.includes(x.exerciseId)
        && (!latest || Date.parse(x.completedAt) >= Date.parse(latest.completedAt)))
        latest = x;
  return latest ? { weightKg: latest.weightKg ?? null, reps: latest.reps ?? null, exerciseId: latest.exerciseId } : null;
}
