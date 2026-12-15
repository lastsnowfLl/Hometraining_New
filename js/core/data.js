// 운동 ID와 허용값 및 루틴 실행 순서를 관리한다.
import { getSettings } from "./storage.js";
const ids = "floor_press close_grip_floor_press standing_squeeze_press bent_over_band_row \
incline_reverse_fly superman_pull_down seated_arnold_press \
alternating_lateral_raise dead_bug_hold incline_push_up banded_plate_hip_thrust \
banded_glute_bridge single_leg_glute_bridge banded_clamshell \
prone_bench_kickback \
stationary_bike band_pull_apart band_external_rotation seated_thoracic_rotation \
standing_hip_circle supine_figure4_stretch supine_hamstring_band_stretch \
wall_chest_stretch massage_ball_upper_back supine_heel_slide \
band_good_morning band_terminal_knee_extension seated_band_lat_pulldown \
band_curl band_pallof_press strap_hanging_knee_raise \
incline_db_press chest_supported_db_row lying_db_triceps_extension seated_db_hammer_curl \
db_romanian_deadlift side_plank supine_spinal_twist massage_ball_glute block_pelvic_tilt block_supported_bridge block_chest_opener strap_supine_leg_open strap_behind_back_chest_open band_seated_no_money snpe_belt_bridge snpe_prone_leg_lift snpe_chair_pose snpe_wall_posture_hold snpe_spine_rock standing_bicycle_crunch knee_up_under_clap knee_up_arms_up overhead_knee_up floor_push_up wall_sit_shallow wall_slide_squat wall_sit_90 band_quadruped_kickback bodyweight_quadruped_kickback peanut_ball_neck_release flat_bench_db_press bench_supported_one_arm_row seated_bent_over_reverse_fly flat_bench_arnold_press prone_y_raise \
db_goblet_box_squat seated_band_leg_extension band_shrug prone_band_leg_curl incline_db_curl mat_reverse_crunch wall_single_leg_db_rdl seated_band_leg_curl".split(" ").map((s, i) => `ex_${String(i + 1).padStart(2, "0")}_${s}`);
const allowed = {
  category: "warmup strength conditioning cooldown",
  pattern: "push-horizontal push-vertical pull-horizontal raise bridge hip-abduction hip-extension core cardio mobility stretch release \
pull-vertical curl hinge knee-extension anti-rotation",
  muscles: "chest back shoulders rear-delts triceps biceps glutes hamstrings quads core cardio",
  equipment: "dumbbell barbell-plate ez-bar flat-bench incline-bench pullup-bar pushup-bar \
pullup-band resistance-band thera-band hip-band massage-ball bike mat \
ab-straps bodyweight yoga-block foam-roller peanut-ball yoga-strap stretch-band snpe-belt weight-ball",
  load: "dumbbell-pair dumbbell-single plate band bodyweight none",
  finger: "none low medium",
  knee: "none shallow moderate",
  shoulder: "none caution",
  area: "finger rightKnee toe shoulder",
  type: "warmup main finisher cooldown",
  format: "straight superset"
};
// 조건이 맞지 않으면 데이터 오류를 발생시킨다.
function check(ok, where) {
  if (!ok)
    throw new Error(`데이터 오류: ${where}`);
}
// 필드 값이 허용 목록에 있는지 검사한다.
function one(key, value, where) {
  check(allowed[key].split(" ").includes(value), `${where}.${key}: ${value}`);
}
// 횟수 범위가 양의 정수 두 개로 구성되는지 확인한다.
const range = v => Array.isArray(v)
  && v.length === 2
  && v.every(x => Number.isInteger(x)
  && x > 0)
  && v[0] <= v[1];
// 운동과 루틴 데이터를 읽고 규격에 맞는지 검사한다.
export async function loadData() {
  // 상대 경로에서 JSON을 읽는다.
  const read = async (path) => {
    const r = await fetch(path);
    if (!r.ok)
      throw new Error(`${path}: HTTP ${r.status}`);
    return r.json();
  };
  const [a, b] = await Promise.all([read("data/exercises.json"), read("data/routines.json")]);
  check(a.schemaVersion === 1 && b.schemaVersion === 1, "schemaVersion");
  const { exercises } = a, { routines } = b;
  check(Array.isArray(exercises)
    && exercises.length === ids.length
    && new Set(exercises.map(e => e.id)).size === ids.length
    && ids.every(id => exercises.some(e => e.id === id)), "exercises IDs");
  const exercisesById = Object.fromEntries(exercises.map(e => [e.id, e]));
  for (const e of exercises) {
    const w = e.id;
    for (const k of ["category", "pattern"])
      one(k, e[k], w);
    for (const v of [...e.muscles.primary, ...e.muscles.secondary])
      one("muscles", v, w);
    for (const v of e.equipment)
      one("equipment", v, w);
    one("load", e.load.type, w);
    for (const k of ["finger", "knee", "shoulder"])
      one(k, e.safety[k], w);
    for (const m of e.painModifications) {
      one("area", m.area, w);
      check(m.alternativeId === null || !!exercisesById[m.alternativeId], `${w}.alternativeId`);
    }
    check(e.mode === "reps" ? range(e.defaults.reps)
      && e.defaults.durationSec === null : e.mode === "time"
      && e.defaults.reps === null
      && Number.isFinite(e.defaults.durationSec)
      && e.defaults.durationSec > 0, `${w}.defaults`);
  }
  // v3.0 (2026-12-15 사용자 선택 '7일 루틴을 축분할로 교체'): 축분할 D1~D6. D5·D6은 선택하는 날.
  const routineIds = AXIS_ROUTINE_IDS;
  const kinds = ["strength", "strength", "strength", "strength", "recovery", "strength"];
  check(Array.isArray(routines) && routines.length === routineIds.length
    && new Set(routines.map(r => r.id)).size === routineIds.length, "routine IDs");
  for (const r of routines) {
    const i = routineIds.indexOf(r.id);
    check(i >= 0 && r.day === i + 1 && r.kind === kinds[i], `${r.id}.kind/day`);
  }
  for (const r of routines)
    for (const [w, blocks] of [["", r.blocks], ...Object.entries(r.weekBlocks ?? {})]) {
      check(w === "" || AXIS_WEEK_TYPES.includes(w), `${r.id}.weekBlocks.${w}`);
      for (const b of blocks) {
        one("type", b.type, r.id);
        one("format", b.format, r.id);
        for (const i of b.items)
          check(!!exercisesById[i.exerciseId] && (!i.weekdayAlt || !!exercisesById[i.weekdayAlt]), `${r.id}.${i.exerciseId}`);
      }
    }
  const pos = axisPosition(getSettings().axisStart);
  return {
    exercises,
    exercisesById,
    routines: routines.map(r => resolveAxisRoutine(r, pos)),
    axis: pos
  };
}
// ---------- v3.0 축분할 12주 ----------
// 12주 = (3주 + 디로딩 1주) × 3사이클. 주차 유형은 스트렝스 → 볼륨 → 30회 채우기 → 디로딩.
// 사이클 1·2·3은 종목과 횟수가 같고 RPE만 7·8·9로 오른다(채우기는 늘 RPE 9). 12주차는 완전 휴식 주.
export const AXIS_ROUTINE_IDS = ["axis_d1", "axis_d2", "axis_d3", "axis_d4", "axis_d5", "axis_d6"];
export const AXIS_WEEK_TYPES = ["strength", "volume", "effective", "deload"];
export const AXIS_WEEK_NAMES = { strength: "스트렝스", volume: "볼륨", effective: "30회 채우기", deload: "디로딩" };
const DAY_MS = 86400000;
// 한국 시간 기준 날짜 문자열(YYYY-MM-DD).
function kstDate(d = new Date()) {
  return new Date(+d + 9 * 3600000).toISOString().slice(0, 10);
}
// 그 날짜가 속한 주의 월요일(한국 시간).
export function axisMonday(d = new Date()) {
  const day = kstDate(d), t = Date.parse(`${day}T00:00:00Z`), dow = new Date(t).getUTCDay();
  return new Date(t - ((dow + 6) % 7) * DAY_MS).toISOString().slice(0, 10);
}
// 시작 월요일(axisStart)과 오늘로 12주 중 위치를 구한다. 시작일이 없으면 이번 주가 1주차.
// 12주가 끝나면 1주차부터 다시 시작한다.
export function axisPosition(axisStart, now = new Date()) {
  const start = /^\d{4}-\d{2}-\d{2}$/.test(axisStart ?? "") ? Date.parse(`${axisStart}T00:00:00Z`) : Date.parse(`${axisMonday(now)}T00:00:00Z`);
  const days = Math.floor((Date.parse(`${kstDate(now)}T00:00:00Z`) - start) / DAY_MS);
  const week = (Math.max(0, Math.floor(days / 7)) % 12) + 1;
  const cycle = Math.ceil(week / 4), type = AXIS_WEEK_TYPES[(week - 1) % 4];
  return { week, cycle, type, typeName: AXIS_WEEK_NAMES[type], rest: week === 12, start: axisStart ?? null };
}
// 세트 배지 글자: RPE는 사이클마다 +1(최대 9), 채우기는 'N회 채우기 · RPE 9'.
function axisLabel(i, cycle) {
  const parts = [];
  if (i.fill) parts.push(`${i.fill}회 채우기`);
  if (i.note) parts.push(i.note);
  if (Number.isInteger(i.rpe)) parts.push(`RPE ${i.fill ? 9 : Math.min(9, i.rpe + cycle - 1)}`);
  return parts.join(" · ");
}
// 주차에 맞는 blocks를 고르고 focus 앞에 'N주차 유형'을 붙인다(화면 파일은 그대로 둔다).
export function resolveAxisRoutine(r, pos) {
  if (!r.weekBlocks) return r;
  const { weekBlocks, ...rest } = r;
  const blocks = (weekBlocks[pos.type] ?? r.blocks).map(b => ({
    ...b,
    items: b.items.map(i => {
      const label = axisLabel(i, pos.cycle);
      return label ? { ...i, label } : { ...i };
    })
  }));
  const head = pos.rest ? `${pos.week}주차 쉬는 주` : `${pos.week}주차 ${pos.typeName}`;
  return { ...rest, focus: `${head} · ${r.focus}`, blocks, axis: pos };
}
// 루틴을 실제 실행 순서의 세트 목록으로 펼친다.
// v2.8: targetOf(id)가 {reps} 또는 {durationSec}을 주면 사용자가 정한 목표로 바꾼다.
// v2.9: 루틴의 한 자리에서 사용자가 고를 수 있는 종목들. 키는 루틴에 적힌 기본 종목.
export const CHOICE_GROUPS = {
  ex_56_wall_sit_shallow: ["ex_56_wall_sit_shallow", "ex_57_wall_slide_squat", "ex_58_wall_sit_90"],
  ex_60_bodyweight_quadruped_kickback: ["ex_60_bodyweight_quadruped_kickback", "ex_59_band_quadruped_kickback"] // v2.12 바닥 킥백 맨몸(기본)/밴드
};
// v2.9: 종목이 속한 선택 그룹의 기본 종목 id(없으면 null).
// v2.14: 인클라인 벤치는 주말(토·일)에만 쓸 수 있어, 평일에 시작한 운동은 아래 대체 동작으로 바꾼다(사용자 요청).
export const WEEKDAY_SWAPS = {
  ex_32_incline_db_press: "ex_62_flat_bench_db_press",
  ex_33_chest_supported_db_row: "ex_63_bench_supported_one_arm_row",
  ex_05_incline_reverse_fly: "ex_64_seated_bent_over_reverse_fly",
  ex_07_seated_arnold_press: "ex_65_flat_bench_arnold_press",
  ex_71_incline_db_curl: "ex_35_seated_db_hammer_curl" // v3.0 축분할 D3
};
export function isWeekend(date = new Date()) {
  const d = date.getDay();
  return d === 0 || d === 6;
}
// 평일이면 대체 종목 id, 주말이거나 대체가 없으면 null.
export function weekdaySwapOf(exerciseId, date = new Date()) {
  return isWeekend(date) ? null : (WEEKDAY_SWAPS[exerciseId] ?? null);
}
export function choiceSlotOf(exerciseId) {
  for (const [slot, ids] of Object.entries(CHOICE_GROUPS))
    if (ids.includes(exerciseId)) return slot;
  return null;
}
// v3.1: '내 목표' 횟수와 축분할 처방을 같이 쓴다. 30회 채우기(fill)는 목표를 무시하고,
// RPE가 있는 축분할 항목은 목표를 그 주의 반복 범위 안으로 맞춘다(예: 목표 15, 1주차 6~8 → 8).
function targetReps(tr, i, d) {
  const base = i.reps ?? d.reps;
  if (!(Number.isInteger(tr) && tr > 0) || i.fill) return base;
  if (Number.isInteger(i.rpe) && Array.isArray(base)) {
    const v = Math.min(base[1], Math.max(base[0], tr));
    return [v, v];
  }
  return [tr, tr];
}
export function flattenRoutine(routine, exercisesById, lastSetOf = () => null, targetOf = () => null, choiceOf = () => null, swapOf = () => null) {
  const steps = [];
  // v2.9: 선택형 자리는 사용자가 고른 종목으로 바꾸고, 기본 종목의 횟수·시간 대신 고른 종목의 기본값을 쓴다.
  const pick = i0 => {
    // v2.14: 평일 대체(swapOf)는 루틴의 횟수·세트를 그대로 두고 종목만 바꾼다.
    // v3.0: 루틴 항목에 weekdayAlt가 있으면 평일 대체를 그 종목으로 한다(D4 원암 로우 중복 방지).
    const s0 = swapOf(i0.exerciseId), s = s0 && i0.weekdayAlt ? i0.weekdayAlt : s0;
    const i = s && exercisesById[s] ? { ...i0, exerciseId: s } : i0;
    const c = CHOICE_GROUPS[i.exerciseId] ? choiceOf(i.exerciseId) : null;
    if (!c || c === i.exerciseId || !CHOICE_GROUPS[i.exerciseId].includes(c) || !exercisesById[c]) return i;
    const { reps, durationSec, ...rest } = i;
    return { ...rest, exerciseId: c };
  };
  routine.blocks.forEach((b, blockIndex) => {
    // 기본값과 이전 기록을 적용한 세트를 추가한다.
    const push = (i, setIndex, setTotal, rest) => {
      const e = exercisesById[i.exerciseId];
      check(!!e, i.exerciseId);
      const prev = steps.at(-1);
      const d = e.defaults;
      const t = targetOf(e.id) || {};
      steps.push({
        index: steps.length,
        exerciseId: e.id,
        blockType: b.type,
        label: i.label ?? "",
        setIndex,
        setTotal,
        mode: e.mode,
        reps: e.mode === "reps" ? targetReps(t.reps, i, d) : null,
        durationSec: e.mode === "time" ? (Number.isInteger(t.durationSec) && t.durationSec > 0 ? t.durationSec : (i.durationSec ?? d.durationSec)) : null,
        weightKg: i.weightKg ?? lastSetOf(e.id)?.weightKg ?? e.load.suggestedKg,
        perSide: e.perSide,
        restAfterSec: rest,
        autoStart: !!(prev
          && prev.blockIndex === blockIndex
          && prev.restAfterSec === 0
          && e.mode === "time"),
        blockIndex,
        blockFormat: b.format
      });
    };
    if (b.format === "straight")
      for (const i of b.items.map(pick)) {
        const d = exercisesById[i.exerciseId].defaults, n = i.sets ?? d.sets;
        for (let k = 1; k <= n; k++)
          push(i, k, n, i.restSec ?? d.restSec);
      }
    else
      for (let k = 1; k <= b.rounds; k++)
        b.items.map(pick).forEach((i, j) => push(i, k, b.rounds, j === b.items.length - 1
          ? b.restAfterRoundSec
          : i.restSec ?? exercisesById[i.exerciseId].defaults.restSec));
  });
  if (steps.length)
    steps.at(-1).restAfterSec = 0;
  return steps;
}
// 운동·휴식·전환 시간을 합산해 예상 분을 계산한다.
export function estimateMinutes(steps, exercisesById) {
  let sec = 0;
  for (let j = 0; j < steps.length; j++) {
    const s = steps[j], p = steps[j - 1], t = exercisesById[s.exerciseId].tempo;
    sec += (s.mode === "time"
      ? s.durationSec * (s.perSide ? 2 : 1)
      : (s.reps[0] + s.reps[1]) / 2 * (t.activeSec + t.peakHoldSec + t.returnSec) * (s.perSide
      ? 2
      : 1)) + s.restAfterSec;
    if (p
      && (p.blockIndex !== s.blockIndex
      || (s.blockFormat === "straight"
      && p.exerciseId !== s.exerciseId)))
      sec += 20;
  }
  return Math.round(sec / 6) / 10;
}
