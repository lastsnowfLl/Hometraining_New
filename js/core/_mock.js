// 모듈 연결 규격 (HT2_SPEC_v1.md)에 맞춘 임시 Mock 모듈
export async function loadData() {
  return { exercises, exercisesById, routines };
}

export function flattenRoutine(routine, exercisesById, lastSetOfFn) {
  const steps = [];
  let index = 0;

  routine.blocks.forEach(block => {
    if (block.format === 'straight') {
      block.items.forEach(item => {
        const ex = exercisesById[item.exerciseId];
        const setsCount = item.sets || ex.defaults.sets;
        for (let s = 1; s <= setsCount; s++) {
          const lastSet = lastSetOfFn ? lastSetOfFn(item.exerciseId) : null;
          const weight = item.weightKg !== undefined ? item.weightKg : (lastSet ? lastSet.weightKg : (ex.load.suggestedKg || null));
          steps.push({
            index: index++,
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
            restAfterSec: s === setsCount ? item.restSec : (ex.defaults.restSec || 60),
            autoStart: false
          });
        }
      });
    } else if (block.format === 'superset') {
      const rounds = block.rounds;
      for (let r = 1; r <= rounds; r++) {
        block.items.forEach((item, idx) => {
          const ex = exercisesById[item.exerciseId];
          const lastSet = lastSetOfFn ? lastSetOfFn(item.exerciseId) : null;
          const weight = item.weightKg !== undefined ? item.weightKg : (lastSet ? lastSet.weightKg : (ex.load.suggestedKg || null));
          const isLastItem = idx === block.items.length - 1;
          const rest = isLastItem ? (block.restAfterRoundSec ?? 60) : item.restSec;
          steps.push({
            index: index++,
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
  steps.forEach(step => {
    const ex = exercisesById[step.exerciseId];
    if (step.mode === 'reps') {
      const avgReps = step.reps ? (step.reps[0] + step.reps[1]) / 2 : 12;
      const tempoSum = ex.tempo ? (ex.tempo.activeSec + ex.tempo.peakHoldSec + ex.tempo.returnSec) : 4;
      let setSec = avgReps * tempoSum;
      if (step.perSide) setSec *= 2;
      totalSec += setSec;
    } else {
      totalSec += step.durationSec || 0;
    }
    totalSec += step.restAfterSec || 0;
  });
  return Math.round((totalSec / 60) * 10) / 10;
}

// 타이머 Mock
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

// 세션 상태 클래스 Mock
class MockSession {
  constructor(routineId) {
    this.routineId = routineId;
    this.routine = routines.find(r => r.id === routineId);
    this.steps = flattenRoutine(this.routine, exercisesById, (exId) => lastSetOf(mockRecords, exId));
    this.currentStepIndex = 0;
    this.phase = 'ready'; // ready, work, rest, done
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
      this.listeners[event].forEach(cb => cb(data));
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
    this.restTimeLeftMs = (step.durationSec || 30) * 1000;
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

// 스토리지 Mock
let mockRecords = [
  {
    id: "s-20261210-0730",
    routineId: "day1_upper_a",
    startedAt: "2026-12-10T07:30:00+09:00",
    endedAt: "2026-12-10T08:11:00+09:00",
    sets: [
      { exerciseId: "ex_01_floor_press", setIndex: 1, weightKg: 7, reps: 12, completedAt: "2026-12-10T07:35:00+09:00" },
      { exerciseId: "ex_01_floor_press", setIndex: 2, weightKg: 7, reps: 11, completedAt: "2026-12-10T07:37:00+09:00" }
    ],
    pain: { finger: 0, rightKnee: 0, toe: 0, shoulder: 1 },
    memo: "어깨 약간 뻐근했으나 플로어 프레스 안전하게 수행"
  }
];

let mockActive = null;
let mockSettings = { sound: true, vibrate: true, weeklyTarget: 4 };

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

export async function importBackup(file) {
  return { added: 0, skipped: 1 };
}

// 통계 Mock
export function weeklyProgress(records, weeklyTarget, now = new Date()) {
  const target = weeklyTarget || 4;
  return {
    done: records.length,
    target,
    rate: Math.min(100, Math.round((records.length / target) * 100)),
    days: records.map(r => ({ date: r.startedAt.split('T')[0], routineId: r.routineId }))
  };
}

export function lastPerformed(records, routineId) {
  const match = records.find(r => r.routineId === routineId);
  return match ? new Date(match.endedAt) : null;
}

export function lastSetOf(records, exerciseId) {
  for (const r of records) {
    const found = r.sets.find(s => s.exerciseId === exerciseId);
    if (found) return { weightKg: found.weightKg, reps: found.reps };
  }
  return null;
}

// 테스트용 데이터 정의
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
      { area: "shoulder", action: "가동 범위를 줄이고 팔꿈치를 바닥에 가볍게 대기", alternativeId: null },
      { area: "finger", action: "덤벨 무게를 5kg으로 낮추고 손바닥 밑동으로 받쳐 밀기", alternativeId: null }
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
    painModifications: [
      { area: "rightKnee", action: "무릎 각도 90도 유지, 통증 시 원판 제외 또는 브릿지로 교체", alternativeId: "ex_12_banded_glute_bridge" },
      { area: "finger", action: "원판은 쥐지 말고 손바닥으로 위에서 눌러 고정만 한다.", alternativeId: null }
    ]
  },
  {
    id: "ex_12_banded_glute_bridge",
    name: "힙업밴드 글루트 브릿지",
    category: "strength",
    mode: "reps",
    perSide: false,
    load: { type: "band", suggestedKg: null },
    defaults: { sets: 3, reps: [15, 20], durationSec: null, restSec: 45 },
    phaseCues: {
      start: "매트에 누워 무릎을 90도로 세우고 발바닥 전체를 붙인다.",
      active: "발바닥으로 바닥을 밀며 골반을 들어 올린다.",
      peak: "어깨-골반-무릎 일직선에서 엉덩이를 1초 조인다.",
      return: "천천히 골반을 매트로 내린다."
    },
    media: {
      gifUrl: "assets/gifs/ex_12_banded_glute_bridge.gif",
      posterUrl: "assets/gifs/ex_12_banded_glute_bridge.jpg"
    },
    painModifications: [
      { area: "rightKnee", action: "발 위치를 조정해 무릎 각도를 편안하게 맞춘다.", alternativeId: null }
    ]
  },
  {
    id: "ex_16_stationary_bike",
    name: "실내자전거",
    category: "cardio",
    mode: "time",
    perSide: false,
    load: { type: "none", suggestedKg: null },
    defaults: { sets: 1, reps: null, durationSec: 240, restSec: 30 },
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
    painModifications: [
      { area: "rightKnee", action: "안장을 높여 무릎 굽힘 최소화", alternativeId: null },
      { area: "toe", action: "페달을 발끝이 아닌 발바닥 중앙으로 밟기", alternativeId: null },
      { area: "finger", action: "손잡이는 쥐지 말고 손바닥만 가볍게 얹기", alternativeId: null }
    ]
  }
];

export const exercisesById = exercises.reduce((acc, ex) => ({ ...acc, [ex.id]: ex }), {});

export const routines = [
  {
    id: "day1_upper_a",
    day: 1,
    name: "Day 1 · 상체 A",
    focus: "가슴·등·어깨 + 바이크 피니셔",
    targetMinutes: 40,
    blocks: [
      { type: "warmup", format: "straight", items: [{ exerciseId: "ex_16_stationary_bike", sets: 1, durationSec: 240, restSec: 30, label: "가볍게" }] },
      { type: "main", format: "superset", rounds: 4, restAfterRoundSec: 60, items: [{ exerciseId: "ex_01_floor_press", reps: [10, 12], restSec: 15 }, { exerciseId: "ex_11_banded_plate_hip_thrust", reps: [10, 12], restSec: 0 }] }
    ]
  }
];
