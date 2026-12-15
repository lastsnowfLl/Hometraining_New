#!/usr/bin/env node
// HT2 데이터 검사기 — docs/ARCHITECTURE.md 4-4의 검사 규칙 12개를 확인한다(v2.5).
// 사용법:
//   node tools/validate.mjs                      → data/exercises.json, data/routines.json 전체 검사
//   node tools/validate.mjs --partial a.json b.json → 일부만 담긴 파일(샘플) 검사: 16종 전체 여부는 건너뜀
// 결과: 통과하면 종료 코드 0, 문제가 있으면 1.
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const partial = args.includes('--partial');
const files = args.filter((a) => !a.startsWith('--'));
const exPath = files[0] ?? 'data/exercises.json';
const rtPath = files[1] ?? 'data/routines.json';

const IDS = [
  'ex_01_floor_press', 'ex_02_close_grip_floor_press', 'ex_03_standing_squeeze_press',
  'ex_04_bent_over_band_row', 'ex_05_incline_reverse_fly', 'ex_06_superman_pull_down',
  'ex_07_seated_arnold_press', 'ex_08_alternating_lateral_raise', 'ex_09_dead_bug_hold',
  'ex_10_incline_push_up', 'ex_11_banded_plate_hip_thrust', 'ex_12_banded_glute_bridge',
  'ex_13_single_leg_glute_bridge', 'ex_14_banded_clamshell', 'ex_15_prone_bench_kickback',
  'ex_16_stationary_bike', 'ex_17_band_pull_apart', 'ex_18_band_external_rotation',
  'ex_19_seated_thoracic_rotation', 'ex_20_standing_hip_circle', 'ex_21_supine_figure4_stretch',
  'ex_22_supine_hamstring_band_stretch', 'ex_23_wall_chest_stretch', 'ex_24_massage_ball_upper_back',
  'ex_25_supine_heel_slide', 'ex_26_band_good_morning', 'ex_27_band_terminal_knee_extension',
  'ex_28_seated_band_lat_pulldown', 'ex_29_band_curl', 'ex_30_band_pallof_press', 'ex_31_strap_hanging_knee_raise',
  'ex_32_incline_db_press', 'ex_33_chest_supported_db_row', 'ex_34_lying_db_triceps_extension',
  'ex_35_seated_db_hammer_curl', 'ex_36_db_romanian_deadlift', 'ex_37_side_plank',
  'ex_38_supine_spinal_twist', 'ex_39_massage_ball_glute',
  // v2.5 소도구(요가 블럭·요가 스트랩·스트레칭 밴드)·SNPE 벨트
  'ex_40_block_pelvic_tilt',
  'ex_41_block_supported_bridge',
  'ex_42_block_chest_opener',
  'ex_43_strap_supine_leg_open',
  'ex_44_strap_behind_back_chest_open',
  'ex_45_band_seated_no_money',
  'ex_46_snpe_belt_bridge',
  'ex_47_snpe_prone_leg_lift',
  'ex_48_snpe_chair_pose',
  'ex_49_snpe_wall_posture_hold',
  'ex_50_snpe_spine_rock', // v2.7 사용자 요청: SNPE 구르기 변형(작게 흔들기)
  'ex_51_standing_bicycle_crunch',
  'ex_52_knee_up_under_clap',
  'ex_53_knee_up_arms_up',
  'ex_54_overhead_knee_up', // v2.8 사용자 평소 니업 4종
  'ex_55_floor_push_up', 'ex_56_wall_sit_shallow', 'ex_57_wall_slide_squat', 'ex_58_wall_sit_90', 'ex_59_band_quadruped_kickback', 'ex_60_bodyweight_quadruped_kickback', 'ex_61_peanut_ball_neck_release', 'ex_62_flat_bench_db_press', 'ex_63_bench_supported_one_arm_row', 'ex_64_seated_bent_over_reverse_fly', 'ex_65_flat_bench_arnold_press', 'ex_66_prone_y_raise', // v2.9 / v2.12 …
  // v3.0 축분할 12주 새 종목 8개
  'ex_67_db_goblet_box_squat', 'ex_68_seated_band_leg_extension', 'ex_69_band_shrug', 'ex_70_prone_band_leg_curl',
  'ex_71_incline_db_curl', 'ex_72_mat_reverse_crunch', 'ex_73_wall_single_leg_db_rdl', 'ex_74_seated_band_leg_curl', // v2.9 / v2.12 바닥 킥백 푸시업·벽 스쿼트 3종
];
const WARMUP_IDS = [...IDS.slice(16, 20), 'ex_25_supine_heel_slide']; // 준비운동
const LOWER_PREP = ['ex_25_supine_heel_slide', 'ex_20_standing_hip_circle'];   // 바이크보다 먼저 할 하체 준비
const UPPER_PREP = ['ex_17_band_pull_apart', 'ex_66_prone_y_raise', 'ex_19_seated_thoracic_rotation']; // v2.15 어깨 앞 통증: 외회전(ex_18) → 엎드려 Y 들기
const COOLDOWN_IDS = [...IDS.slice(20, 24), 'ex_41_block_supported_bridge', 'ex_42_block_chest_opener', 'ex_43_strap_supine_leg_open']; // 마무리운동(v2.5: 블럭·스트랩 스트레칭 3종 추가)
const SNPE_IDS = ['ex_46_snpe_belt_bridge', 'ex_47_snpe_prone_leg_lift', 'ex_48_snpe_chair_pose', 'ex_49_snpe_wall_posture_hold', 'ex_50_snpe_spine_rock']; // v2.5, v2.7
const PROP_IDS = IDS.slice(39); // v2.5 새 종목 ex_40~ex_49
const BANNED_WORDS = ['큐브바이크', '큐바이크', '엑사이더', '커프', '스퀀즈'];
// v3.0 (2026-12-15 사용자 선택): 7일 순환 → 축분할 D1~D6(D5·D6 선택). 주차 유형별 blocks는 weekBlocks에 있다.
const ROUTINE_IDS = ['axis_d1', 'axis_d2', 'axis_d3', 'axis_d4', 'axis_d5', 'axis_d6'];
const KIND_OF = { axis_d1: 'strength', axis_d2: 'strength', axis_d3: 'strength', axis_d4: 'strength', axis_d5: 'recovery', axis_d6: 'strength' };
const WEEK_TYPES = ['volume', 'effective', 'deload'];
const ENUM = {
  category: ['warmup', 'strength', 'conditioning', 'cooldown'],
  pattern: ['push-horizontal', 'push-vertical', 'pull-horizontal', 'pull-vertical', 'raise', 'curl', 'bridge', 'hinge', 'knee-extension', 'hip-abduction', 'hip-extension', 'core', 'anti-rotation', 'cardio', 'mobility', 'stretch', 'release'],
  muscle: ['chest', 'back', 'shoulders', 'rear-delts', 'triceps', 'biceps', 'glutes', 'hamstrings', 'quads', 'core', 'cardio'],
  equipment: ['dumbbell', 'barbell-plate', 'ez-bar', 'flat-bench', 'incline-bench', 'pullup-bar', 'pushup-bar', 'pullup-band', 'resistance-band', 'thera-band', 'hip-band', 'massage-ball', 'bike', 'mat', 'ab-straps', 'bodyweight', 'yoga-block', 'foam-roller', 'peanut-ball', 'yoga-strap', 'stretch-band', 'snpe-belt', 'weight-ball'],
  loadType: ['dumbbell-pair', 'dumbbell-single', 'plate', 'band', 'bodyweight', 'none'],
  finger: ['none', 'low', 'medium'],
  knee: ['none', 'shallow', 'moderate'],
  shoulder: ['none', 'caution'],
  area: ['finger', 'rightKnee', 'toe', 'shoulder'],
  blockType: ['warmup', 'main', 'finisher', 'cooldown'],
  format: ['straight', 'superset'],
};
const TOE_REQUIRED = ['ex_10_incline_push_up', 'ex_16_stationary_bike', 'ex_55_floor_push_up'];
const TOE_ALLOWED = ['ex_55_floor_push_up', 'ex_59_band_quadruped_kickback', 'ex_60_bodyweight_quadruped_kickback', 'ex_70_prone_band_leg_curl']; // v3.0 엎드려 레그 컬도 발가락 세워 짚기 // v2.9 사용자: '푸쉬업 다 가능해' / v2.16 엄지발가락은 아래로 꺾을 때만 아픔(위로는 괜찮음) → 킥백은 발가락 세워 짚기

const errors = [];
const warns = [];
const err = (where, msg) => errors.push(`✗ [${where}] ${msg}`);
const warn = (where, msg) => warns.push(`! [${where}] ${msg}`);

function load(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    console.error(`✗ ${path}: 파일을 읽거나 JSON으로 해석할 수 없습니다 — ${e.message}`);
    process.exit(1);
  }
}
const inEnum = (where, field, value, list) => {
  if (!list.includes(value)) err(where, `${field} 값 "${value}"는 허용 목록에 없습니다 (${list.join(', ')})`);
};
const isRange = (r) => Array.isArray(r) && r.length === 2 && r.every(Number.isInteger) && r[0] > 0 && r[0] <= r[1];
const len = (s) => [...(s ?? '')].length;

// ---------- 종목 ----------
const exData = load(exPath);
const exercises = exData.exercises ?? [];
const byId = new Map();
if (exData.schemaVersion !== 1) err('exercises', 'schemaVersion은 1이어야 합니다');

for (const ex of exercises) {
  const w = ex.id ?? '(id 없음)';
  if (byId.has(ex.id)) err(w, 'id가 중복됩니다');
  byId.set(ex.id, ex);
  if (!IDS.includes(ex.id)) err(w, '매핑표(58종)에 없는 id입니다');
  if (WARMUP_IDS.includes(ex.id) && ex.category !== 'warmup') err(w, 'ex_17~ex_20, ex_25는 category가 warmup이어야 합니다');
  if (COOLDOWN_IDS.includes(ex.id) && ex.category !== 'cooldown') err(w, 'ex_21~ex_24는 category가 cooldown이어야 합니다');
  const text = JSON.stringify(ex);
  for (const word of BANNED_WORDS) if (text.includes(word)) err(w, `쓰지 않기로 한 말 "${word}"가 들어 있습니다`);                                   // 규칙 1
  for (const f of ['name', 'nameEn', 'category', 'pattern', 'mode', 'load', 'defaults', 'tempo', 'phaseCues', 'safety', 'painModifications', 'guide', 'media']) {
    if (ex[f] === undefined) err(w, `필수 필드 ${f}가 없습니다`);
  }
  if (ex.media) {                                                                                     // 규칙 2
    if (ex.media.gifUrl !== `assets/gifs/${ex.id}.gif`) err(w, `media.gifUrl은 assets/gifs/${ex.id}.gif 이어야 합니다`);
    if (ex.media.posterUrl !== `assets/gifs/${ex.id}.jpg`) err(w, `media.posterUrl은 assets/gifs/${ex.id}.jpg 이어야 합니다`);
    if (!ex.media.alt) err(w, 'media.alt(이미지 설명)가 비어 있습니다');
  }
  inEnum(w, 'category', ex.category, ENUM.category);                                                  // 규칙 3
  inEnum(w, 'pattern', ex.pattern, ENUM.pattern);
  for (const m of [...(ex.muscles?.primary ?? []), ...(ex.muscles?.secondary ?? [])]) inEnum(w, 'muscles', m, ENUM.muscle);
  if (!ex.muscles?.primary?.length) err(w, 'muscles.primary가 비어 있습니다');
  for (const q of ex.equipment ?? []) inEnum(w, 'equipment', q, ENUM.equipment);
  inEnum(w, 'load.type', ex.load?.type, ENUM.loadType);
  const s = ex.safety ?? {};
  inEnum(w, 'safety.finger', s.finger, ENUM.finger);
  inEnum(w, 'safety.knee', s.knee, ENUM.knee);
  inEnum(w, 'safety.shoulder', s.shoulder, ENUM.shoulder);
  if (s.impact !== false) err(w, 'safety.impact는 false여야 합니다 (충격 동작 금지)');               // 규칙 4
  if (s.toeLoad !== false && !(TOE_ALLOWED.includes(ex.id) && s.toeLoad === true)) err(w, 'safety.toeLoad는 false여야 합니다 (발끝 지지 금지)');
  const areas = new Set((ex.painModifications ?? []).map((p) => p.area));                             // 규칙 5
  for (const p of ex.painModifications ?? []) {
    inEnum(w, 'painModifications.area', p.area, ENUM.area);
    if (!p.action) err(w, `painModifications(${p.area})의 action이 비어 있습니다`);
  }
  if (s.finger && s.finger !== 'none' && !areas.has('finger')) err(w, 'finger 부담이 있으니 finger 대처법이 필요합니다');
  if (s.knee && s.knee !== 'none' && !areas.has('rightKnee')) err(w, 'knee 부담이 있으니 rightKnee 대처법이 필요합니다');
  if (s.shoulder === 'caution' && !areas.has('shoulder')) err(w, 'shoulder caution이니 shoulder 대처법이 필요합니다');
  if (TOE_REQUIRED.includes(ex.id) && !areas.has('toe')) err(w, 'toe 대처법이 필요합니다');
  const d = ex.defaults ?? {};                                                                        // 규칙 6
  if (ex.mode === 'reps') {
    if (!isRange(d.reps)) err(w, 'mode가 reps면 defaults.reps는 [최소, 최대]여야 합니다');
    if (d.durationSec !== null) err(w, 'mode가 reps면 defaults.durationSec는 null이어야 합니다');
  } else if (ex.mode === 'time') {
    if (!(d.durationSec > 0)) err(w, 'mode가 time이면 defaults.durationSec가 필요합니다');
    if (d.reps !== null) err(w, 'mode가 time이면 defaults.reps는 null이어야 합니다');
  } else err(w, 'mode는 reps 또는 time이어야 합니다');
  if (!(d.sets > 0)) err(w, 'defaults.sets가 필요합니다');
  if (!(d.restSec >= 0)) err(w, 'defaults.restSec가 필요합니다');
  const kg = ex.load?.suggestedKg;                                                                    // 규칙 7
  const lt = ex.load?.type ?? '';
  if (lt.startsWith('dumbbell') && ![5, 7, 10].includes(kg)) err(w, '덤벨 suggestedKg는 5, 7, 10 중 하나여야 합니다');
  else if (lt === 'plate' && ![5, 10, 20].includes(kg)) err(w, '원판 suggestedKg는 5, 10, 20 중 하나여야 합니다');
  else if (!lt.startsWith('dumbbell') && lt !== 'plate' && kg !== null) err(w, `${lt}의 suggestedKg는 null이어야 합니다`);
  const t = ex.tempo ?? {};                                                                           // 규칙 8
  const sum = (t.startHoldSec ?? 0) + (t.activeSec ?? 0) + (t.peakHoldSec ?? 0) + (t.returnSec ?? 0);
  const loop = ex.media?.loopDurationSec;
  if (typeof loop !== 'number' || Math.abs(loop - sum) > 0.5) err(w, `loopDurationSec(${loop})는 tempo 합계(${sum})와 같아야 합니다`);
  if (!(loop >= 2 && loop <= 8)) err(w, 'loopDurationSec는 2~8초여야 합니다');
  for (const k of ['start', 'active', 'peak', 'return']) {                                           // 규칙 9
    const c = ex.phaseCues?.[k];
    if (!c) err(w, `phaseCues.${k}가 없습니다`);
    else if (len(c) > 60) err(w, `phaseCues.${k}가 60자를 넘습니다 (${len(c)}자)`);
  }
  if (ex.shortName === undefined) warn(w, 'shortName(8자 이내 짧은 이름)이 없습니다(v2.3)');
  else if (typeof ex.shortName !== 'string' || len(ex.shortName) < 1 || len(ex.shortName) > 8) err(w, 'shortName은 1~8자입니다');
  if (ex.progression !== undefined && (typeof ex.progression !== 'string' || len(ex.progression) > 120)) err(w, 'progression은 120자 이내 문장이어야 합니다');
  if (ex.id === 'ex_11_banded_plate_hip_thrust' && !/EZ/.test(ex.progression ?? '')) err(w, 'ex_11 progression에 EZ바 단계가 필요합니다');
  // 풀업바에 매달리는 종목은 반드시 암 슬링(팔꿈치 걸기)으로, 대체 종목과 어깨 대처법 필수
  if (ex.id === 'ex_31_strap_hanging_knee_raise') {
    if (!(ex.equipment ?? []).includes('ab-straps')) err(w, '암 슬링(ab-straps) 장비가 필요합니다');
    if (s.finger !== 'none') err(w, '암 슬링을 쓰므로 safety.finger는 none이어야 합니다');
    if (s.shoulder !== 'caution') err(w, '매달리는 동작이므로 safety.shoulder는 caution이어야 합니다');
    if (!/뛰/.test(JSON.stringify(ex))) err(w, '뛰어오르거나 뛰어내리지 말라는 안내가 필요합니다');
    if (!(ex.painModifications ?? []).some((p) => p.area === 'shoulder' && p.alternativeId)) err(w, '어깨 통증 시 대체 종목(alternativeId)이 필요합니다');
  }
  if (ex.id === 'ex_48_snpe_chair_pose' && s.knee !== 'shallow') err(w, '의자 자세는 무릎 45° 이하(knee shallow)로 합니다');
  if (PROP_IDS.includes(ex.id) && /깍지|무릎\s*꿇/.test(JSON.stringify(ex))) err(w, '깍지 끼기·무릎 꿇기는 신체 제약 때문에 쓰지 않습니다(스트랩·누운 자세로 대체)');
  const g = ex.guide ?? {};
  const between = (arr, a, b) => Array.isArray(arr) && arr.length >= a && arr.length <= b;
  if (!between(g.setup, 1, 2)) err(w, 'guide.setup은 1~2개여야 합니다');
  if (!between(g.keyCues, 1, 3)) err(w, 'guide.keyCues는 1~3개여야 합니다');
  if (!between(g.mistakes, 1, 2)) err(w, 'guide.mistakes는 1~2개여야 합니다');
}
if (!partial) {
  for (const id of IDS) if (!byId.has(id)) err('exercises', `${id}가 빠져 있습니다`);
}
const knownId = (id) => byId.has(id) || (partial && IDS.includes(id));
for (const ex of exercises) {                                                                         // 규칙 10 (대체 종목)
  for (const p of ex.painModifications ?? []) {
    if (p.alternativeId != null && !knownId(p.alternativeId)) err(ex.id, `alternativeId ${p.alternativeId}가 없는 종목입니다`);
  }
}

// ---------- 루틴 ----------
const rtData = load(rtPath);
const routines = rtData.routines ?? [];
if (rtData.schemaVersion !== 1) err('routines', 'schemaVersion은 1이어야 합니다');
if (!partial) {
  for (const id of ROUTINE_IDS) if (!routines.some((r) => r.id === id)) err('routines', `${id}가 빠져 있습니다`);
}

// 예상 시간 계산 (규격서 4-4)
function workSec(ex, item) {
  const d = ex.defaults;
  const side = ex.perSide ? 2 : 1;
  if (ex.mode === 'time') return (item.durationSec ?? d.durationSec) * side;
  const r = item.reps ?? d.reps;
  const t = ex.tempo;
  return ((r[0] + r[1]) / 2) * (t.activeSec + t.peakHoldSec + t.returnSec) * side;
}
function estimate(r) {
  let total = 0;
  let warmupSec = 0;
  let lastSec = 0;
  r.blocks.forEach((b, bi) => {
    let blockSec = 0;
    if (bi > 0) blockSec += 20; // 블록이 바뀔 때
    if (b.format === 'straight') {
      b.items.forEach((it, ii) => {
        const ex = byId.get(it.exerciseId);
        const sets = it.sets ?? ex.defaults.sets;
        const rest = it.restSec ?? ex.defaults.restSec;
        if (ii > 0) blockSec += 20; // 종목이 바뀔 때
        blockSec += sets * workSec(ex, it) + sets * rest;
      });
    } else {
      for (let round = 0; round < b.rounds; round++) {
        b.items.forEach((it, ii) => {
          const ex = byId.get(it.exerciseId);
          const last = ii === b.items.length - 1;
          blockSec += workSec(ex, it) + (last ? (b.restAfterRoundSec ?? 0) : (it.restSec ?? ex.defaults.restSec));
        });
      }
    }
    if (bi === 0) warmupSec = blockSec;
    lastSec = blockSec - (bi > 0 ? 20 : 0);
    total += blockSec;
  });
  const m = (s) => Math.round((s / 60) * 10) / 10;
  return { minutes: m(total), warmupMin: m(warmupSec), cooldownMin: m(lastSec) };
}

const report = [];
// v3.0: 루틴 하나에 주차 유형별 blocks가 있으면 각각을 따로 검사한다.
const variants = [];
for (const r of routines) {
  variants.push({ ...r, variant: '' });
  for (const [k, b] of Object.entries(r.weekBlocks ?? {})) {
    if (!WEEK_TYPES.includes(k)) err(r.id, `weekBlocks.${k}는 volume·effective·deload 중 하나여야 합니다`);
    variants.push({ ...r, blocks: b, variant: k });
  }
  for (const b of [r.blocks, ...Object.values(r.weekBlocks ?? {})]) for (const blk of b ?? []) for (const it of blk.items ?? []) {
    if (it.weekdayAlt && !knownId(it.weekdayAlt)) err(r.id, `weekdayAlt ${it.weekdayAlt}가 없는 종목입니다`);
    if (it.rpe !== undefined && !(Number.isInteger(it.rpe) && it.rpe >= 1 && it.rpe <= 10)) err(r.id, 'rpe는 1~10 정수입니다');
    if (it.fill !== undefined && !(Array.isArray(it.reps) && it.reps[0] === it.fill && it.reps[1] === it.fill)) err(r.id, `fill(${it.fill})과 reps가 같아야 합니다`);
  }
}
for (const r of variants) {
  const w = (r.id ?? '(루틴 id 없음)') + (r.variant ? `/${r.variant}` : '');
  const recovery = r.kind === 'recovery';
  if (!ROUTINE_IDS.includes(r.id)) err(w, '정해진 루틴 id가 아닙니다');
  else {
    if (r.day !== ROUTINE_IDS.indexOf(r.id) + 1) err(w, `day는 ${ROUTINE_IDS.indexOf(r.id) + 1}이어야 합니다`);
    if (r.kind !== KIND_OF[r.id]) err(w, `kind는 ${KIND_OF[r.id]}이어야 합니다`);
    if (!(Number.isInteger(r.targetMinutes) && r.targetMinutes >= 20)) err(w, 'targetMinutes는 20 이상 정수입니다');
  }
  if (/day\s*\d|·/i.test(r.name ?? '')) err(w, 'name에 "Day n ·"를 붙이지 않습니다');
  if (len(r.focus) > 14) warn(w, `focus가 14자를 넘습니다 (${len(r.focus)}자)`);
  if (!Array.isArray(r.blocks) || !r.blocks.length) { err(w, 'blocks가 비어 있습니다'); continue; }
  if (r.blocks[0].type !== 'warmup') err(w, '첫 블록은 warmup이어야 합니다');
  const last = r.blocks[r.blocks.length - 1];
  if (last.type !== 'cooldown') err(w, '마지막 블록은 cooldown이어야 합니다');
  const kinds = (b, list) => new Set((b.items ?? []).map((i) => i.exerciseId).filter((id) => list.includes(id))).size;
  const warm = (r.blocks[0].items ?? []).map((i) => i.exerciseId);
  for (const id of LOWER_PREP) if (!warm.includes(id)) err(w, `준비 블록에 ${id}가 필요합니다`);
  const bikeAt = warm.indexOf('ex_16_stationary_bike');
  const lowerLast = Math.max(...LOWER_PREP.map((id) => warm.indexOf(id)));
  if (bikeAt !== -1 && lowerLast > bikeAt) err(w, '하체 준비(ex_25, ex_20)는 바이크보다 먼저 와야 합니다');
  if ([1, 4, 6].includes(r.day) && !warm.some((id, i) => UPPER_PREP.includes(id) && i > bikeAt)) err(w, '상체 날은 바이크 뒤에 어깨·등 준비(ex_17~ex_19) 1종 이상이 필요합니다');
  // v3.0 축분할: 매 운동 뒤 존2 실내자전거 20분이 원본 처방이라 근력 날에도 finisher 블록으로 넣는다.
  if (r.blocks.some((b) => b.type !== 'finisher' && b.type !== 'warmup' && (b.items ?? []).some((i) => i.exerciseId === 'ex_16_stationary_bike'))) err(w, '실내자전거는 준비 또는 마무리 유산소(finisher) 블록에만 넣습니다');
  if (kinds(last, COOLDOWN_IDS) < 2) err(w, '마무리 블록에 마무리 종목(ex_21~ex_24, ex_41~ex_43) 중 2종 이상이 필요합니다');
  const ids = (r.blocks ?? []).flatMap((b) => (b.items ?? []).map((i) => i.exerciseId));                // 규칙 12 (v2.5)
  if (r.kind !== 'recovery' && !ids.some((id) => SNPE_IDS.includes(id))) err(w, '근력·유산소 날은 SNPE 종목(ex_46~ex_49) 1종 이상이 필요합니다');
  if (r.kind === 'recovery' && new Set(ids.filter((id) => PROP_IDS.includes(id))).size < 5) err(w, '스트레칭과 회복 날은 새 소도구·SNPE 종목(ex_40~ex_49) 5종 이상이 필요합니다');
  if (/큐브바이크|큐바이크|엑사이더/.test(JSON.stringify(r))) err(w, '쓰지 않기로 한 자전거 상표 이름이 들어 있습니다');                         // 규칙 11
  let complete = true;
  for (const [bi, b] of r.blocks.entries()) {
    const bw = `${w} 블록${bi + 1}`;
    inEnum(bw, 'type', b.type, ENUM.blockType);
    inEnum(bw, 'format', b.format, ENUM.format);
    if (b.format === 'superset' && !(b.rounds > 0)) err(bw, 'superset에는 rounds가 필요합니다');
    for (const it of b.items ?? []) {
      if (!knownId(it.exerciseId)) err(bw, `exerciseId ${it.exerciseId}가 없는 종목입니다`);          // 규칙 10
      if (!byId.has(it.exerciseId)) complete = false;
    }
  }
  if (complete) {
    const e = estimate(r);
    report.push(`  ${w}: 약 ${e.minutes}분 (준비 ${e.warmupMin}분, 마무리 ${e.cooldownMin}분)`);
    // v2.8 사용자 요청 '시간에 너무 제한을 두지마': 시간 범위는 오류가 아니라 참고 알림만. 너무 짧은 루틴만 막는다.
    const [lo, hi] = [r.targetMinutes - 15, r.targetMinutes + 5];
    if (e.minutes < 20) err(w, `예상 시간 ${e.minutes}분 — 너무 짧습니다`);
    else if (e.minutes < lo || e.minutes > hi) warn(w, `예상 시간 ${e.minutes}분 (참고 범위 ${lo}~${hi}분, 사용자 요청으로 제한 없음)`);
    if (e.warmupMin < 4) err(w, `준비운동이 ${e.warmupMin}분 — 4분 이상이어야 합니다`);
    if (e.cooldownMin < 3) err(w, `마무리운동이 ${e.cooldownMin}분 — 3분 이상이어야 합니다`);
  } else {
    report.push(`  ${w}: 종목 데이터가 일부만 있어 시간 계산을 건너뜀`);
  }
}

// 모든 종목은 적어도 한 루틴에서 쓰여야 한다(전체 검사일 때)
if (!partial) {
  const slingDays = routines.filter((r) => (r.blocks ?? []).some((b) => (b.items ?? []).some((i) => i.exerciseId === 'ex_31_strap_hanging_knee_raise'))).length;
  if (slingDays > 3) err('ex_31_strap_hanging_knee_raise', `주 ${slingDays}회 — 어깨 보호를 위해 주 3회까지입니다`);
  const used = new Set(variants.flatMap((r) => (r.blocks ?? []).flatMap((b) => (b.items ?? []).flatMap((i) => [i.exerciseId, i.weekdayAlt].filter(Boolean)))));
  // v2.7 (2026-12-13): 사용자 요청으로 루틴에서 뺀 종목. '동작' 탭에서는 계속 볼 수 있다.
  const EXCLUDED_FROM_ROUTINES = ['ex_49_snpe_wall_posture_hold', 'ex_08_alternating_lateral_raise', 'ex_15_prone_bench_kickback', 'ex_18_band_external_rotation', 'ex_45_band_seated_no_money', 'ex_07_seated_arnold_press']; // v2.10 / v2.12 벤치가 낮아 바닥 킥백으로 사용자: 사레레 부상 위험으로 뺌
  // v2.9 루틴에 직접 없어도 되는 종목: 바닥 푸시업이 아플 때 바꾸는 인클라인 푸시업, 벽 스쿼트 선택지(사용자가 고름)
  const OPTIONAL_IN_ROUTINES = ['ex_10_incline_push_up', 'ex_35_seated_db_hammer_curl', 'ex_57_wall_slide_squat', 'ex_58_wall_sit_90', 'ex_59_band_quadruped_kickback', 'ex_62_flat_bench_db_press', 'ex_63_bench_supported_one_arm_row', 'ex_64_seated_bent_over_reverse_fly', 'ex_65_flat_bench_arnold_press'];
  // v3.0: 축분할로 바꾸며 쓰지 않게 된 옛 종목은 '동작' 탭에 남기므로 오류가 아니라 알림으로만 보여 준다.
  for (const id of IDS) if (!used.has(id) && !EXCLUDED_FROM_ROUTINES.includes(id) && !OPTIONAL_IN_ROUTINES.includes(id)) warn(id, '어느 루틴에도 쓰이지 않습니다(동작 탭에만 있음)');
  for (const id of EXCLUDED_FROM_ROUTINES) if (used.has(id)) err(id, '사용자 요청으로 루틴에서 뺀 종목입니다');
}

// ---------- 결과 ----------
console.log(`검사: ${exPath} (${exercises.length}종), ${rtPath} (${routines.length}개 루틴)${partial ? ' — 부분 검사' : ''}`);
if (report.length) console.log('루틴 예상 시간\n' + report.join('\n'));
if (warns.length) console.log('\n주의\n' + warns.join('\n'));
if (errors.length) {
  console.log(`\n문제 ${errors.length}개\n` + errors.join('\n'));
  process.exit(1);
}
console.log('\n통과: 검사 규칙을 모두 지켰습니다.');
