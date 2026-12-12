// 모듈 연결 규격 (HT2_SPEC_v2.0)에 맞춘 임시 Mock 모듈
export async function loadData() {
  return { exercises, exercisesById, routines };
}

export function flattenRoutine(routine, exercisesById, lastSetOfFn) {
  const steps = [];
  let index = 0;

  routine.blocks.forEach((block, blockIndex) => {
    if (block.format === 'straight') {
      block.items.forEach((item) => {
        const ex = exercisesById[item.exerciseId];
        if (!ex) return;
        const setsCount = item.sets || ex.defaults.sets;
        for (let s = 1; s <= setsCount; s++) {
          const lastSet = lastSetOfFn ? lastSetOfFn(item.exerciseId) : null;
          const weight = item.weightKg !== undefined ? item.weightKg : (lastSet ? lastSet.weightKg : (ex.load.suggestedKg || null));
          steps.push({
            index: index++,
            blockIndex,
            exerciseId: item.exerciseId,
            blockType: block.type,
            label: item.label || '',
            setIndex: s,
            setTotal: setsCount,
            mode: ex.mode,
            reps: item.reps || ex.defaults.reps,
            durationSec: item.durationSec || ex.defaults.durationSec,
            weightKg: weight,
            perSide: ex.perSide,
            restAfterSec: s === setsCount ? (item.restSec ?? 0) : (item.restSec ?? ex.defaults.restSec ?? 60),
            autoStart: false
          });
        }
      });
    } else if (block.format === 'superset') {
      const rounds = block.rounds;
      for (let r = 1; r <= rounds; r++) {
        block.items.forEach((item, idx) => {
          const ex = exercisesById[item.exerciseId];
          if (!ex) return;
          const lastSet = lastSetOfFn ? lastSetOfFn(item.exerciseId) : null;
          const weight = item.weightKg !== undefined ? item.weightKg : (lastSet ? lastSet.weightKg : (ex.load.suggestedKg || null));
          const isLastItem = idx === block.items.length - 1;
          const rest = isLastItem ? (block.restAfterRoundSec ?? 60) : (item.restSec ?? 0);
          steps.push({
            index: index++,
            blockIndex,
            exerciseId: item.exerciseId,
            blockType: block.type,
            label: item.label || '',
            setIndex: r,
            setTotal: rounds,
            mode: ex.mode,
            reps: item.reps || ex.defaults.reps,
            durationSec: item.durationSec || ex.defaults.durationSec,
            weightKg: weight,
            perSide: ex.perSide,
            restAfterSec: rest,
            autoStart: (idx > 0 && block.items[idx - 1].restSec === 0 && ex.mode === 'time')
          });
        });
      }
    }
  });

  if (steps.length > 0) {
    steps[steps.length - 1].restAfterSec = 0;
  }
  return steps;
}

export function estimateMinutes(steps, exercisesById) {
  let totalSec = 0;
  steps.forEach((step) => {
    const ex = exercisesById[step.exerciseId];
    if (step.mode === 'reps') {
      const avgReps = step.reps ? (step.reps[0] + step.reps[1]) / 2 : 12;
      const tempoSum = ex?.tempo ? (ex.tempo.activeSec + ex.tempo.peakHoldSec + ex.tempo.returnSec) : 4;
      let setSec = avgReps * tempoSum;
      if (step.perSide) setSec *= 2;
      totalSec += setSec;
    } else {
      totalSec += (step.durationSec || 0) * (step.perSide ? 2 : 1);
    }
    totalSec += step.restAfterSec || 0;
  });
  return Math.round((totalSec / 60) * 10) / 10;
}

export function createTimer({ onTick, onDone }) {
  let timerId = null;
  let endsAt = 0;
  let remaining = 0;
  let isPaused = false;

  return {
    start(ms) {
      endsAt = Date.now() + ms;
      remaining = ms;
      isPaused = false;
      if (timerId) clearInterval(timerId);
      timerId = setInterval(() => {
        if (isPaused) return;
        remaining = Math.max(0, endsAt - Date.now());
        onTick(remaining);
        if (remaining <= 0) {
          clearInterval(timerId);
          onDone();
        }
      }, 250);
    },
    pause() {
      isPaused = true;
      remaining = Math.max(0, endsAt - Date.now());
    },
    resume() {
      isPaused = false;
      endsAt = Date.now() + remaining;
    },
    add(sec) {
      endsAt += sec * 1000;
      remaining += sec * 1000;
      onTick(remaining);
    },
    stop() {
      if (timerId) clearInterval(timerId);
    },
    state() {
      return { remainingMs: remaining, isPaused };
    }
  };
}

class MockSession {
  constructor(routineId) {
    this.routineId = routineId;
    this.routine = routines.find((r) => r.id === routineId) || routines[0];
    this.steps = flattenRoutine(this.routine, exercisesById, (exId) => lastSetOf(mockRecords, exId));
    this.currentStepIndex = 0;
    this.phase = 'ready';
    this.completedSets = [];
    this.listeners = {};
    this.timer = null;
    this.restTimeLeftMs = 0;
    this.lastBeepSec = null;
  }

  current() {
    return {
      step: this.steps[this.currentStepIndex],
      phase: this.phase,
      remainingMs: this.restTimeLeftMs,
      progress: { done: this.currentStepIndex, total: this.steps.length },
      next: this.steps[this.currentStepIndex + 1] || null
    };
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach((cb) => cb(data));
    }
  }

  on(event, callback) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(callback);
  }

  completeSet({ weightKg, reps, durationSec }) {
    const step = this.steps[this.currentStepIndex];
    this.completedSets.push({
      exerciseId: step.exerciseId,
      setIndex: step.setIndex,
      weightKg,
      reps,
      durationSec,
      swappedFrom: step.swappedFrom || null,
      completedAt: new Date().toISOString()
    });

    if (step.restAfterSec > 0) {
      this.phase = 'rest';
      this.restTimeLeftMs = step.restAfterSec * 1000;
      this.lastBeepSec = null;
      this.emit('change');
      this.timer = createTimer({
        onTick: (ms) => {
          this.restTimeLeftMs = ms;
          const sec = Math.ceil(ms / 1000);
          if (sec <= 3 && sec > 0 && sec !== this.lastBeepSec) {
            this.lastBeepSec = sec;
            this.emit('beep');
          }
          this.emit('tick');
        },
        onDone: () => {
          this.nextStep();
        }
      });
      this.timer.start(this.restTimeLeftMs);
    } else {
      this.nextStep();
    }
  }

  startWork() {
    const step = this.steps[this.currentStepIndex];
    this.phase = 'work';
    const totalSec = step.perSide ? (step.durationSec || 30) * 2 : (step.durationSec || 30);
    this.restTimeLeftMs = totalSec * 1000;
    this.lastBeepSec = null;
    this.emit('change');
    this.timer = createTimer({
      onTick: (ms) => {
        this.restTimeLeftMs = ms;
        const sec = Math.ceil(ms / 1000);
        if (sec <= 3 && sec > 0 && sec !== this.lastBeepSec) {
          this.lastBeepSec = sec;
          this.emit('beep');
        }
        this.emit('tick');
      },
      onDone: () => {
        this.completeSet({ weightKg: null, reps: null, durationSec: step.durationSec });
      }
    });
    this.timer.start(this.restTimeLeftMs);
  }

  addRest(sec) {
    if (this.timer) this.timer.add(sec);
  }

  skipRest() {
    if (this.timer) this.timer.stop();
    this.nextStep();
  }

  skipStep() {
    if (this.timer) this.timer.stop();
    this.nextStep();
  }

  nextStep() {
    if (this.currentStepIndex + 1 < this.steps.length) {
      this.currentStepIndex++;
      this.phase = 'ready';
      this.emit('change');
    } else {
      this.phase = 'done';
      this.emit('done');
    }
  }

  swapExercise(alternativeId) {
    const origId = this.steps[this.currentStepIndex].exerciseId;
    this.steps.forEach((step, idx) => {
      if (idx >= this.currentStepIndex && step.exerciseId === origId) {
        step.exerciseId = alternativeId;
        step.swappedFrom = origId;
      }
    });
    this.emit('change');
  }

  pause() {
    if (this.timer) this.timer.pause();
  }

  resume() {
    if (this.timer) this.timer.resume();
  }

  finish({ pain, memo }) {
    const rec = {
      id: 's-' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12),
      routineId: this.routineId,
      startedAt: new Date(Date.now() - 40 * 60 * 1000).toISOString(),
      endedAt: new Date().toISOString(),
      sets: this.completedSets,
      pain,
      memo
    };
    addRecord(rec);
    clearActive();
    return rec;
  }

  abandon() {
    clearActive();
  }
}

let activeSessionInstance = null;

export async function startSession(routineId) {
  activeSessionInstance = new MockSession(routineId);
  saveActive({ routineId, stepIndex: 0 });
  return activeSessionInstance;
}

export async function resumeSession() {
  const active = getActive();
  if (!active) return null;
  activeSessionInstance = new MockSession(active.routineId);
  activeSessionInstance.currentStepIndex = active.stepIndex;
  return activeSessionInstance;
}

// 이번 달(2026-12) 테스트용 샘플 기록 (같은 날 2개 기록 포함)
let mockRecords = [
  {
    id: "s-20261212-0752",
    routineId: "day3_cardio_core",
    startedAt: "2026-12-12T06:55:00+09:00",
    endedAt: "2026-12-12T07:52:00+09:00",
    sets: Array.from({ length: 18 }, (_, i) => ({
      exerciseId: i < 15 ? "ex_16_stationary_bike" : "ex_31_strap_hanging_knee_raise",
      setIndex: i + 1,
      weightKg: null,
      reps: i < 15 ? null : 12,
      durationSec: i < 15 ? 40 : null,
      completedAt: "2026-12-12T07:50:00+09:00"
    })),
    pain: { finger: 0, rightKnee: 0, toe: 0, shoulder: 0 },
    memo: "유산소와 코어 완료"
  },
  {
    id: "s-20261210-1910",
    routineId: "day7_recovery",
    startedAt: "2026-12-10T18:35:00+09:00",
    endedAt: "2026-12-10T19:10:00+09:00",
    sets: [
      { exerciseId: "ex_23_wall_chest_stretch", setIndex: 1, weightKg: null, reps: null, durationSec: 45, completedAt: "2026-12-10T18:50:00+09:00" },
      { exerciseId: "ex_23_wall_chest_stretch", setIndex: 2, weightKg: null, reps: null, durationSec: 45, completedAt: "2026-12-10T19:05:00+09:00" }
    ],
    pain: { finger: 0, rightKnee: 0, toe: 0, shoulder: 0 },
    memo: "저녁 스트레칭 추가"
  },
  {
    id: "s-20261210-0745",
    routineId: "day2_lower_a",
    startedAt: "2026-12-10T06:48:00+09:00",
    endedAt: "2026-12-10T07:45:00+09:00",
    sets: [
      { exerciseId: "ex_11_banded_plate_hip_thrust", setIndex: 1, weightKg: 10, reps: 12, completedAt: "2026-12-10T07:10:00+09:00" },
      { exerciseId: "ex_11_banded_plate_hip_thrust", setIndex: 2, weightKg: 10, reps: 12, completedAt: "2026-12-10T07:15:00+09:00" },
      { exerciseId: "ex_11_banded_plate_hip_thrust", setIndex: 3, weightKg: 10, reps: 12, completedAt: "2026-12-10T07:20:00+09:00" },
      { exerciseId: "ex_11_banded_plate_hip_thrust", setIndex: 4, weightKg: 10, reps: 12, completedAt: "2026-12-10T07:25:00+09:00" }
    ],
    pain: { finger: 0, rightKnee: 0, toe: 0, shoulder: 0 },
    memo: ""
  },
  {
    id: "s-20261209-0740",
    routineId: "day1_upper_a",
    startedAt: "2026-12-09T06:40:00+09:00",
    endedAt: "2026-12-09T07:40:00+09:00",
    sets: [
      { exerciseId: "ex_01_floor_press", setIndex: 1, weightKg: 7, reps: 12, completedAt: "2026-12-09T07:05:00+09:00" },
      { exerciseId: "ex_01_floor_press", setIndex: 2, weightKg: 7, reps: 12, completedAt: "2026-12-09T07:10:00+09:00" },
      { exerciseId: "ex_01_floor_press", setIndex: 3, weightKg: 7, reps: 11, completedAt: "2026-12-09T07:15:00+09:00" },
      { exerciseId: "ex_01_floor_press", setIndex: 4, weightKg: 7, reps: 10, completedAt: "2026-12-09T07:20:00+09:00" }
    ],
    pain: { finger: 0, rightKnee: 0, toe: 0, shoulder: 1 },
    memo: ""
  }
];
let mockActive = null;
let mockSettings = { sound: true, vibrate: true };

export function getRecords() { return mockRecords; }
export function addRecord(rec) { mockRecords.unshift(rec); }
export function getActive() { return mockActive; }
export function saveActive(a) { mockActive = a; }
export function clearActive() { mockActive = null; }
export function getSettings() { return mockSettings; }
export function saveSettings(s) { mockSettings = { ...mockSettings, ...s }; }

export function exportBackup() {
  return new Blob([JSON.stringify({ schemaVersion: 1, sessions: mockRecords }, null, 2)], { type: 'application/json' });
}

export async function importBackup() {
  return { added: 0, skipped: 1 };
}

// 통계 Mock (v2.0: target 7 고정)
export function weeklyProgress(records = []) {
  const target = 7;
  const sortedAsc = [...records].sort((a, b) => new Date(a.startedAt) - new Date(b.startedAt));
  const days = sortedAsc.map((r) => ({
    date: (r.startedAt || '').slice(0, 10),
    routineId: r.routineId
  }));
  const done = records.length;
  return {
    done,
    target,
    rate: Math.min(1, done / target),
    days
  };
}

export function lastPerformed(records, routineId) {
  const match = records.find((r) => r.routineId === routineId);
  return match ? new Date(match.endedAt) : null;
}

export function lastSetOf(records, exerciseId) {
  for (const r of records) {
    const found = r.sets.find((s) => s.exerciseId === exerciseId);
    if (found) return { weightKg: found.weightKg, reps: found.reps };
  }
  return null;
}

export const exercises = [
  {
    id: "ex_01_floor_press",
    name: "플로어 체스트 프레스",
    progression: "모든 세트에서 12회를 2회 연속 채우면 덤벨을 7kg에서 10kg으로 올립니다.",
    category: "strength",
    mode: "reps",
    perSide: false,
    load: { type: "dumbbell-pair", suggestedKg: 7 },
    defaults: { sets: 4, reps: [10, 12], durationSec: null, restSec: 60 },
    phaseCues: {
      start: "매트에 누워 팔꿈치를 바닥에 댄다.",
      active: "덤벨을 가슴 위로 밀어 올린다.",
      peak: "덤벨을 수직으로 뻗어 가슴을 수축한다.",
      return: "천천히 팔꿈치를 바닥으로 내린다."
    },
    media: {
      gifUrl: "assets/gifs/ex_01_floor_press.gif",
      posterUrl: "assets/frames/ex_01_floor_press/start.png"
    },
    painModifications: [
      { area: "shoulder", action: "가동 범위를 줄이고 팔꿈치를 바닥에 가볍게 대기", alternativeId: null }
    ]
  },
  {
    id: "ex_11_banded_plate_hip_thrust",
    name: "힙업밴드 원판 힙 쓰러스트",
    category: "strength",
    mode: "reps",
    perSide: false,
    load: { type: "plate", suggestedKg: 10 },
    defaults: { sets: 4, reps: [10, 12], durationSec: null, restSec: 60 },
    phaseCues: {
      start: "벤치에 등을 기대고 원판을 골반에 둔다.",
      active: "발바닥으로 바닥을 밀며 엉덩이를 든다.",
      peak: "몸이 수평이 될 때 엉덩이를 쥐어짠다.",
      return: "천천히 엉덩이를 바닥 쪽으로 내린다."
    },
    media: {
      gifUrl: "assets/gifs/ex_11_banded_plate_hip_thrust.gif",
      posterUrl: "assets/frames/ex_11_banded_plate_hip_thrust/start.png"
    },
    painModifications: []
  },
  {
    id: "ex_16_stationary_bike",
    name: "실내자전거",
    category: "cardio",
    mode: "time",
    perSide: false,
    load: { type: "none", suggestedKg: null },
    defaults: { sets: 1, reps: null, durationSec: 300, restSec: 30 },
    phaseCues: {
      start: "안장에 앉아 발바닥 중앙을 페달에 둔다.",
      active: "발을 앞으로 밀어낸다.",
      peak: "페달이 최하단에 갈 때 무릎을 살짝 굽힌다.",
      return: "반대 발을 자연스럽게 굴린다."
    },
    media: {
      gifUrl: "assets/gifs/ex_16_stationary_bike.gif",
      posterUrl: "assets/frames/ex_16_stationary_bike/start.png"
    },
    painModifications: []
  },
  {
    id: "ex_31_strap_hanging_knee_raise",
    name: "암 슬링 행잉 니 레이즈",
    category: "strength",
    mode: "reps",
    perSide: false,
    load: { type: "bodyweight", suggestedKg: null },
    defaults: { sets: 3, reps: [10, 15], durationSec: null, restSec: 60 },
    phaseCues: {
      start: "암 슬링에 위팔을 걸고 다리를 아래로 늘어뜨린다.",
      active: "복근 힘으로 무릎을 굽혀 끌어올린다.",
      peak: "무릎이 배꼽 높이에 올 때 골반을 살짝 만다.",
      return: "천천히 다리를 내린다."
    },
    media: {
      gifUrl: "assets/gifs/ex_31_strap_hanging_knee_raise.gif",
      posterUrl: "assets/frames/ex_31_strap_hanging_knee_raise/start.png"
    },
    painModifications: []
  },
  {
    id: "ex_23_wall_chest_stretch",
    name: "벽 가슴 스트레칭",
    category: "cooldown",
    mode: "time",
    perSide: true,
    load: { type: "none", suggestedKg: null },
    defaults: { sets: 1, reps: null, durationSec: 45, restSec: 15 },
    phaseCues: {
      start: "손바닥을 어깨보다 낮게 벽에 댄다.",
      active: "몸통을 벽 반대쪽으로 천천히 돌린다.",
      peak: "가슴 앞쪽이 부드럽게 늘어나는 지점에서 유지한다.",
      return: "천천히 정면으로 돌아온다."
    },
    media: {
      gifUrl: "assets/gifs/ex_23_wall_chest_stretch.gif",
      posterUrl: "assets/frames/ex_23_wall_chest_stretch/start.png"
    },
    painModifications: []
  }
];

export const exercisesById = exercises.reduce((acc, ex) => ({ ...acc, [ex.id]: ex }), {});

export const routines = [
  {
    id: "day1_upper_a",
    day: 1,
    name: "상체 A",
    kind: "strength",
    focus: "가슴·등·어깨",
    targetMinutes: 60,
    blocks: [
      { type: "warmup", format: "straight", items: [{ exerciseId: "ex_16_stationary_bike", sets: 1, durationSec: 300, restSec: 30, label: "준비" }] },
      { type: "main", format: "straight", items: [{ exerciseId: "ex_01_floor_press", sets: 4, reps: [8, 12], restSec: 60 }] },
      { type: "cooldown", format: "straight", items: [{ exerciseId: "ex_23_wall_chest_stretch", sets: 1, durationSec: 45, restSec: 0 }] }
    ]
  },
  {
    id: "day2_lower_a",
    day: 2,
    name: "하체 A",
    kind: "strength",
    focus: "둔근·허벅지 뒤",
    targetMinutes: 60,
    blocks: [
      { type: "warmup", format: "straight", items: [{ exerciseId: "ex_16_stationary_bike", sets: 1, durationSec: 300, restSec: 30 }] },
      { type: "main", format: "straight", items: [{ exerciseId: "ex_11_banded_plate_hip_thrust", sets: 4, reps: [10, 12], restSec: 60 }] }
    ]
  },
  {
    id: "day3_cardio_core",
    day: 3,
    name: "유산소와 코어",
    kind: "cardio",
    focus: "인터벌·지구력·복근",
    targetMinutes: 60,
    blocks: [
      { type: "warmup", format: "straight", items: [{ exerciseId: "ex_16_stationary_bike", sets: 1, durationSec: 300, restSec: 30, label: "가볍게" }] },
      {
        type: "main",
        format: "superset",
        rounds: 7,
        restAfterRoundSec: 0,
        items: [
          { exerciseId: "ex_16_stationary_bike", durationSec: 40, restSec: 0, label: "강하게" },
          { exerciseId: "ex_16_stationary_bike", durationSec: 80, restSec: 0, label: "가볍게" }
        ]
      },
      {
        type: "main",
        format: "straight",
        items: [
          { exerciseId: "ex_16_stationary_bike", sets: 1, durationSec: 1320, restSec: 60, label: "대화 가능한 강도" },
          { exerciseId: "ex_31_strap_hanging_knee_raise", sets: 3, reps: [10, 15], restSec: 60 }
        ]
      },
      { type: "cooldown", format: "straight", items: [{ exerciseId: "ex_23_wall_chest_stretch", sets: 1, durationSec: 45, restSec: 0 }] }
    ]
  },
  {
    id: "day4_upper_b",
    day: 4,
    name: "상체 B",
    kind: "strength",
    focus: "등·가슴·팔",
    targetMinutes: 60,
    blocks: [
      { type: "main", format: "straight", items: [{ exerciseId: "ex_01_floor_press", sets: 4, reps: [10, 12], restSec: 60 }] }
    ]
  },
  {
    id: "day5_lower_b",
    day: 5,
    name: "하체 B",
    kind: "strength",
    focus: "둔근·무릎 안정",
    targetMinutes: 60,
    blocks: [
      { type: "main", format: "straight", items: [{ exerciseId: "ex_11_banded_plate_hip_thrust", sets: 4, reps: [10, 12], restSec: 60 }] }
    ]
  },
  {
    id: "day6_upper_c",
    day: 6,
    name: "상체 C",
    kind: "strength",
    focus: "어깨·등·가슴",
    targetMinutes: 60,
    blocks: [
      { type: "main", format: "straight", items: [{ exerciseId: "ex_01_floor_press", sets: 4, reps: [10, 12], restSec: 60 }] }
    ]
  },
  {
    id: "day7_recovery",
    day: 7,
    name: "스트레칭과 회복",
    kind: "recovery",
    focus: "전신 이완·가동성",
    targetMinutes: 35,
    blocks: [
      { type: "main", format: "straight", items: [{ exerciseId: "ex_23_wall_chest_stretch", sets: 2, durationSec: 45, restSec: 15 }] }
    ]
  }
];

// 월간 달력 데이터 생성 (v2.2 규격: 월요일 시작)
export function monthCalendar(records = [], routineList = routines, year, month) {
  const kstNow = new Date(Date.now() + 9 * 60 * 60 * 1000);
  const y = year || kstNow.getUTCFullYear();
  const m = month || (kstNow.getUTCMonth() + 1);
  const todayStr = kstNow.toISOString().slice(0, 10);

  const routineMap = new Map((routineList || []).map((r) => [r.id, r]));
  const byDate = new Map();

  (records || []).forEach((rec) => {
    const rawDate = rec.startedAt || rec.endedAt || '';
    const dStr = rawDate.slice(0, 10);
    if (!dStr) return;
    const rt = routineMap.get(rec.routineId);
    const entry = {
      id: rec.id,
      routineId: rec.routineId,
      day: rt ? rt.day : null,
      kind: rt ? (rt.kind || null) : null,
      name: rt ? rt.name : rec.routineId,
      endedAt: rec.endedAt || rec.startedAt,
      setCount: (rec.sets || []).length
    };
    if (!byDate.has(dStr)) byDate.set(dStr, []);
    byDate.get(dStr).push(entry);
  });

  byDate.forEach((arr) => {
    arr.sort((a, b) => new Date(a.endedAt) - new Date(b.endedAt));
  });

  const firstDay = new Date(Date.UTC(y, m - 1, 1));
  const lastDay = new Date(Date.UTC(y, m, 0));
  const startOffset = (firstDay.getUTCDay() + 6) % 7; // 월=0 .. 일=6
  const startMs = Date.UTC(y, m - 1, 1 - startOffset);
  const totalCells = Math.ceil((startOffset + lastDay.getUTCDate()) / 7) * 7;

  const weeks = [];
  let total = 0;
  let strength = 0;
  let cardio = 0;
  let recovery = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let curStreak = 0;

  for (let i = 0; i < totalCells; i += 7) {
    const week = [];
    for (let j = 0; j < 7; j++) {
      const dt = new Date(startMs + (i + j) * 86400000);
      const dStr = dt.toISOString().slice(0, 10);
      const inMonth = dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1;
      const isToday = dStr === todayStr;
      const isFuture = dStr > todayStr;
      const sessions = byDate.get(dStr) || [];

      if (inMonth) {
        if (sessions.length > 0) {
          activeDays++;
          curStreak++;
          if (curStreak > longestStreak) longestStreak = curStreak;
          sessions.forEach((s) => {
            total++;
            if (s.kind === 'strength') strength++;
            else if (s.kind === 'cardio') cardio++;
            else if (s.kind === 'recovery') recovery++;
          });
        } else {
          curStreak = 0;
        }
      }

      week.push({ date: dStr, inMonth, isToday, isFuture, sessions });
    }
    weeks.push(week);
  }

  return {
    year: y,
    month: m,
    weeks,
    summary: { total, strength, cardio, recovery, activeDays, longestStreak }
  };
}
