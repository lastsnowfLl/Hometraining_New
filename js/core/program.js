// v2.10 (2026-12-13, 사용자 요청 예외로 Claude 작성)
// 목표 페이지: 2주마다 넣는 인바디 수치를 분석하고, 12주(2주 × 6주기) 증가 계획을 알려 준다.
// 모든 계산은 이 기기에서만 하고, 체성분 수치는 저장소에 올리지 않는다.

// 복근이 보이기 시작하는 체지방률(남성 일반 범위 10~12%의 위쪽 값).
export const ABS_FAT_PCT = 12;
// v3.1 (2026-12-15): 목표 페이지를 축분할 12주(사이클 3개 × 4주)에 맞췄다. 시작일은 루틴과 같은 settings.axisStart.
// 어깨 운동. 사이드 레터럴(사용자 요청, 부상 위험)과 아놀드 프레스(오른쪽 어깨 앞 통증)는 루틴에서 뺐다.
// 축분할 루틴에 있는 리버스 플라이(뒤 삼각근)와 엎드려 Y자 팔 들기(아래 승모·어깨 뒤)로 어깨 라인을 만든다.
export const SHOULDER_IDS = [
  "ex_05_incline_reverse_fly",
  "ex_66_prone_y_raise"
];
// 평일에는 인클라인 리버스 플라이 대신 앉아서 숙여 하는 리버스 플라이를 한다(같은 목표로 본다).
export const SHOULDER_ALIASES = { ex_05_incline_reverse_fly: ["ex_64_seated_bent_over_reverse_fly"] };
export const PUSH_IDS = ["ex_55_floor_push_up"];
// 집에 있는 덤벨 무게 단계.
export const DB_STEPS = [5, 7, 10];
// 12주 목표: 리버스 플라이 7kg으로 15회를 바른 자세로.
export const SHOULDER_GOAL = { kg: 7, reps: 15 };

// 축분할 사이클 3개(4주씩). 각 사이클 = 1주 스트렝스 → 2주 볼륨 → 3주 30회 채우기 → 4주 디로딩.
// reps·apply는 쓰지 않는다(횟수는 루틴이 주차마다 정한다). 화면 호환을 위해 필드는 남긴다.
export const CYCLES = [
  {
    n: 1, weeks: "1~4주", title: "기준 잡기 (RPE 7)",
    train: [
      "1주 스트렝스(6~8회, 내리기 3~4초) → 2주 볼륨(8~12회) → 3주 30회 채우기 → 4주 디로딩(세트 줄이고 자전거 필수).",
      "RPE 7: 세트마다 2~3회 더 할 수 있을 만큼 남겨요.",
      "리버스 플라이·Y자 들기·푸시업의 무게와 횟수를 기록해 기준을 잡아요."
    ],
    food: "1~2주는 먹는 양 그대로, 단백질만 하루 100g. 3주부터 하루 300kcal 덜 먹어요(간식·음료 하나 줄이기).",
    reps: 0, apply: []
  },
  {
    n: 2, weeks: "5~8주", title: "무게 올리기 (RPE 8)",
    train: [
      "같은 순서를 RPE 8로 해요: 세트마다 1~2회만 남겨요.",
      "5주(스트렝스)에 모든 세트에서 8회를 채운 덤벨 운동은 한 단계 올려요(5→7kg, 7→10kg).",
      "8주 디로딩은 세트를 줄이고 천천히 회복해요."
    ],
    food: "하루 300kcal 덜 먹기 유지. 근육이 줄면 200kcal로 줄여요. 체지방률이 2주에 0.3%p도 안 줄면 200kcal 더 줄여요.",
    reps: 0, apply: []
  },
  {
    n: 3, weeks: "9~12주", title: "끝까지 밀기 (RPE 9)",
    train: [
      "RPE 9: 세트마다 0~1회만 남겨요. 자세가 무너지면 거기서 멈춰요.",
      "어깨가 불편하면 무게를 올리지 말고 횟수만 늘려요.",
      "12주는 완전히 쉬는 주예요. 끝에 인바디를 재고 같은 자리·조명에서 사진을 찍어 처음과 비교해요."
    ],
    food: "단백질 100g·줄인 양 유지. 12주차는 먹는 양을 원래대로 돌려도 돼요.",
    reps: 0, apply: []
  }
];

const DAY = 86400000;
const toDate = s => new Date(`${s}T00:00:00`);

// 이번 주 월요일(한국 시간). 루틴의 axisMonday와 같은 값.
export function thisMonday(now = new Date()) {
  const day = new Date(+now + 9 * 3600000).toISOString().slice(0, 10), t = Date.parse(`${day}T00:00:00Z`);
  return new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY).toISOString().slice(0, 10);
}
// 축분할 시작 월요일(settings.axisStart, YYYY-MM-DD)과 오늘(한국 시간)로 주차·사이클을 구한다.
// 루틴(data.js axisPosition)과 같은 계산이지만, 12주가 지나면 다시 1주차로 돌지 않고 done으로 알린다.
export function programPosition(startDate, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate ?? "")) return null;
  const kst = new Date(+today + 9 * 3600000).toISOString().slice(0, 10);
  const days = Math.floor((Date.parse(`${kst}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / DAY);
  const week = Math.max(1, Math.floor(days / 7) + 1);
  const cycle = Math.min(3, Math.ceil(Math.min(week, 12) / 4));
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
