// 운동 ID와 허용값 및 루틴 실행 순서를 관리한다.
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
db_romanian_deadlift side_plank supine_spinal_twist massage_ball_glute block_pelvic_tilt block_supported_bridge block_chest_opener strap_supine_leg_open strap_behind_back_chest_open band_seated_no_money snpe_belt_bridge snpe_prone_leg_lift snpe_chair_pose snpe_wall_posture_hold snpe_spine_rock standing_bicycle_crunch knee_up_under_clap knee_up_arms_up overhead_knee_up floor_push_up wall_sit_shallow wall_slide_squat wall_sit_90 band_quadruped_kickback bodyweight_quadruped_kickback peanut_ball_neck_release flat_bench_db_press bench_supported_one_arm_row seated_bent_over_reverse_fly flat_bench_arnold_press prone_y_raise".split(" ").map((s, i) => `ex_${String(i + 1).padStart(2, "0")}_${s}`);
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
  const routineIds = ["day1_upper_a", "day2_lower_a", "day3_cardio_core", "day4_upper_b",
    "day5_lower_b", "day6_upper_c", "day7_stretch"];
  const kinds = ["strength", "strength", "cardio", "strength", "strength", "strength", "recovery"];
  check(Array.isArray(routines) && routines.length === routineIds.length
    && new Set(routines.map(r => r.id)).size === routineIds.length, "routine IDs");
  for (const r of routines) {
    const i = routineIds.indexOf(r.id);
    check(i >= 0 && r.day === i + 1 && r.kind === kinds[i], `${r.id}.kind/day`);
  }
  for (const r of routines)
    for (const b of r.blocks) {
      one("type", b.type, r.id);
      one("format", b.format, r.id);
      for (const i of b.items)
        check(!!exercisesById[i.exerciseId], `${r.id}.${i.exerciseId}`);
    }
  return {
    exercises,
    exercisesById,
    routines
  };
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
  ex_07_seated_arnold_press: "ex_65_flat_bench_arnold_press"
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
export function flattenRoutine(routine, exercisesById, lastSetOf = () => null, targetOf = () => null, choiceOf = () => null, swapOf = () => null) {
  const steps = [];
  // v2.9: 선택형 자리는 사용자가 고른 종목으로 바꾸고, 기본 종목의 횟수·시간 대신 고른 종목의 기본값을 쓴다.
  const pick = i0 => {
    // v2.14: 평일 대체(swapOf)는 루틴의 횟수·세트를 그대로 두고 종목만 바꾼다.
    const s = swapOf(i0.exerciseId);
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
        reps: e.mode === "reps" ? (Number.isInteger(t.reps) && t.reps > 0 ? [t.reps, t.reps] : (i.reps ?? d.reps)) : null,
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
