// 상태 머신: ready(준비) → work(시간형 운동) → rest(휴식) → 다음 ready 또는 done(완료).
// 횟수형은 ready에서 완료를 기록하며, 휴식이 없으면 다음 세트로 바로 이동한다.
// 종료 시각과 진행 상태를 저장하여 새로고침 뒤 복구한다.
import { loadData, flattenRoutine, weekdaySwapOf, axisMonday } from "./data.js";
import { createTimer } from "./timer.js";
import { getRecords, getActive, saveActive, clearActive, addRecord, getTarget, getChoice, getSettings, saveSettings } from "./storage.js";
import { lastSetOf } from "./stats.js";
let live = null;

// 시간과 무관하게 실제 다음 단계로 전환 종류를 판단한다.
export function restInfo(step, next) {
  if (!next) return { kind: "end", round: null, totalRounds: null };
  let kind = "block";
  if (step && step.blockIndex === next.blockIndex) {
    if (step.blockFormat === "straight")
      kind = step.exerciseId === next.exerciseId ? "round" : "block";
    else
      kind = step.setIndex === next.setIndex ? "switch" : "round";
  }
  return { kind, round: next.setIndex, totalRounds: next.setTotal };
}

export function nextPreview(next, exercisesById) {
  const ex = next && exercisesById?.[next.exerciseId];
  if (!ex) return null;
  const equipment = ex.equipment ?? [];
  const weightKg = next.weightKg ?? null;
  const weightLabel = equipment.includes("dumbbell") && weightKg != null ? "한 손"
    : equipment.includes("barbell-plate") || equipment.includes("weight-ball") ? "무게" : null;
  return {
    exerciseId: next.exerciseId, name: ex.name, shortName: ex.shortName || ex.name,
    gifUrl: ex.media?.gifUrl ?? null, posterUrl: ex.media?.posterUrl ?? null,
    mode: next.mode, reps: next.reps ? [...next.reps] : null,
    durationSec: next.durationSec ?? null, perSide: !!next.perSide, weightKg, weightLabel
  };
}

// 현재 시각을 UTC ISO 문자열로 반환한다.
const nowISO = () => new Date().toISOString();
// 한국 시간 기준 세션 ID를 만든다.
const idFor = iso => "s-" + new Date(Date.parse(iso) + 32400000)
  .toISOString()
  .slice(0, 16)
  .replace(/-/g, "")
  .replace("T", "-")
  .replace(":", "");
// 저장된 상태를 바탕으로 세션과 이벤트 처리를 구성한다.
function build(a, by) {
  // 같은 종목이 여러 블록에 있을 때 실제 위치를 기억한다. 저장 레코드는 그대로 둔다.
  const positions = new WeakMap();
  if (a.sets.length && Number.isInteger(a.lastSetStepIndex)) {
    const last = a.sets.at(-1), target = a.steps[a.lastSetStepIndex];
    if (target?.exerciseId === last.exerciseId && target.setIndex === last.setIndex)
      positions.set(last, a.lastSetStepIndex);
  }
  const events = new Map(), beeped = new Set();
  let closed = false, record = null;
  // 등록된 구독자에게 이벤트를 전달한다.
  const emit = (name, value) => {
    for (const cb of [...(events.get(name) || [])])
      cb(value);
  };
  // 종료되지 않은 세션의 상태를 저장한다.
  const persist = () => {
    if (!closed)
      saveActive(a);
  };
  // 현재 실행할 세트를 반환한다.
  const step = () => a.steps[a.stepIndex] ?? null;
  const timer = createTimer({
    // 남은 시간을 전달하고 종료 직전 비프를 발생시킨다.
    onTick(ms) {
      emit("tick", ms);
      const sec = Math.ceil(ms / 1000);
      if (sec >= 1 && sec <= 3 && !beeped.has(sec)) {
        beeped.add(sec);
        emit("beep", sec);
      }
    },
    // 운동 또는 휴식 타이머 종료를 처리한다.
    onDone() {
      a.phaseEndsAt = null;
      if (a.phase === "work")
        complete({
          durationSec: step().durationSec
        });
      else if (!closed && a.phase === "rest")
        advance();
    }
  });
  // 현재 세트와 진행률 및 남은 시간을 반환한다.
  function state() {
    const next = a.steps[a.stepIndex + 1] ?? null;
    return {
      step: step(),
      phase: a.phase,
      remainingMs: a.paused
        ? a.pausedRemainingMs
        : Math.max(0, (a.phaseEndsAt ?? Date.now()) - Date.now()),
      progress: {
        done: a.phase === "done" ? a.steps.length : a.stepIndex + (a.phase === "rest" ? 1 : 0),
        total: a.steps.length
      },
      next,
      restInfo: a.phase === "rest" ? restInfo(step(), next) : null,
      nextPreview: nextPreview(next, by)
    };
  }
  // 상태를 저장하고 변경 이벤트를 전달한다.
  function notify() {
    persist();
    emit("change", state());
  }
  // 타이머와 일시정지 상태를 초기화한다.
  function stop() {
    timer.stop();
    a.phaseEndsAt = null;
    a.paused = false;
    a.pausedRemainingMs = 0;
    beeped.clear();
  }
  // 시간형 운동 또는 휴식 타이머를 시작한다.
  function timed(phase, ms) {
    stop();
    a.phase = phase;
    a.phaseEndsAt = Date.now() + ms;
    notify();
    timer.start(ms);
  }
  // 다음 세트로 이동하고 필요하면 자동 시작한다.
  function advance(auto = true) {
    stop();
    a.stepIndex++;
    a.phase = step() ? "ready" : "done";
    notify();
    if (a.phase === "done")
      emit("done", state());
    else if (auto && step().autoStart)
      startWork();
  }
  // 준비 상태인 시간형 운동을 시작한다.
  function startWork() {
    if (closed || a.paused || a.phase !== "ready" || step()?.mode !== "time")
      return;
    // 좌우 시간형은 각 방향의 시간을 합쳐 실행한다.
    timed("work", step().durationSec * (step().perSide ? 2 : 1) * 1000);
  }
  // 완료 세트를 검증하고 기록한 뒤 휴식 또는 다음 세트로 이동한다.
  function complete(values = {}) {
    if (closed || a.paused || !step() || !["ready", "work"].includes(a.phase))
      return;
    const s = step();
    if (s.mode === "time" && a.phase !== "work")
      return;
    const reps = s.mode === "reps"
      ? (values.reps ?? s.reps[0])
      : null,
      weightKg = s.mode === "reps"
      ? (values.weightKg ?? s.weightKg)
      : null,
      durationSec = s.mode === "time"
      ? (values.durationSec ?? s.durationSec)
      : null;
    if (reps !== null
      && (!Number.isInteger(reps)
      || reps < 0)
      || weightKg !== null
      && (!Number.isFinite(weightKg)
      || weightKg < 0)
      || durationSec !== null
      && (!Number.isFinite(durationSec)
      || durationSec < 0))
      throw new Error("세트 기록 값 오류");
    a.lastSetStepIndex = a.stepIndex;   // 되돌리기용(Claude, v2.4). 기록에는 들어가지 않는다.
    a.sets.push({
      exerciseId: s.exerciseId,
      setIndex: s.setIndex,
      weightKg,
      reps,
      durationSec,
      swappedFrom: s.swappedFrom ?? null,
      completedAt: nowISO()
    });
    positions.set(a.sets.at(-1), a.stepIndex);
    if (s.restAfterSec > 0)
      timed("rest", s.restAfterSec * 1000);
    else
      advance();
  }
  const session = {
    current: state,
    // 홈트-12(B3·B6): 완료 화면과 이어하기용 읽기 전용 값. 저장 형식은 그대로.
    // 사용자 요청 예외(Claude, 2026-12-13): 이어하기 때 걸린 시간을 시작 시각부터 다시 계산하려고 읽기 전용으로 연다.
    get startedAt() {
      return a.startedAt;
    },
    get routineId() {
      return a.routineId;
    },
    isPaused() {
      return !!a.paused;
    },
    // 완료 세트의 복사본을 반환한다.
    completedSets() {
      return a.sets.map(set => {
        const copy = { ...set };
        if (positions.has(set))
          Object.defineProperty(copy, "stepIndex", { value: positions.get(set) });
        return copy;
      });
    },
    steps() {
      return a.steps.map(s => ({ ...s, reps: s.reps ? [...s.reps] : null }));
    },
    completeSet: complete,
    startWork,
    // 방금 완료한 세트를 되돌릴 수 있는지 확인한다(v2.4).
    canUndo() {
      const i = a.lastSetStepIndex;
      if (closed || !a.sets.length || !Number.isInteger(i)) return false;
      return (a.phase === "rest" && a.stepIndex === i)
        || (a.phase === "ready" && a.stepIndex === i + 1);
    },
    // 이전 단계로 갈 수 있는지(v2.4.1). 첫 단계 준비 상태에서는 false.
    canGoBack() {
      if (closed || a.phase === "done") return false;
      return session.canUndo() || a.phase === "rest" || a.stepIndex > 0;
    },
    // 이전 단계로 돌아간다(v2.4.1). 방금 세트가 있으면 그 세트를 되돌리고,
    // 휴식 중이면 그 세트를 지우고 같은 단계로, 아니면 바로 앞 단계 준비로 간다(그 단계의 마지막 기록 세트가 있으면 함께 지운다).
    goBack() {
      if (!session.canGoBack()) return false;
      if (session.canUndo()) return !!session.undoLastSet();
      stop();
      if (a.phase !== "rest") a.stepIndex = Math.max(0, a.stepIndex - 1);
      const s = step(), last = a.sets[a.sets.length - 1];
      if (s && last && last.exerciseId === s.exerciseId && last.setIndex === s.setIndex) a.sets.pop();
      a.lastSetStepIndex = null;
      a.phase = "ready";
      notify();
      return true;
    },
    // 방금 완료한 세트를 지우고 그 세트의 준비 상태로 돌아간다(v2.4).
    undoLastSet() {
      if (!session.canUndo()) return null;
      stop();
      const removed = a.sets.pop();
      a.stepIndex = a.lastSetStepIndex;
      a.lastSetStepIndex = null;
      a.phase = "ready";
      const s = step();
      if (s && s.mode === "reps" && removed.weightKg !== null && removed.weightKg !== undefined) s.weightKg = removed.weightKg;
      notify();
      return { ...removed };
    },
    // 현재 휴식 시간을 연장한다.
    addRest(sec) {
      if (closed || a.phase !== "rest" || !Number.isFinite(sec) || sec <= 0)
        return;
      if (a.paused)
        a.pausedRemainingMs += sec * 1000;
      else
        a.phaseEndsAt += sec * 1000;
      beeped.clear();
      persist();
      timer.add(sec);
      notify();
    },
    // 현재 휴식을 건너뛴다.
    skipRest() {
      if (!closed && a.phase === "rest")
        advance();
    },
    // 현재 세트를 건너뛴다.
    skipStep() {
      if (!closed && ["ready", "work", "rest"].includes(a.phase))
        advance(false);
    },
    // 현재 블록의 남은 동일 종목을 지정된 대체 운동으로 바꾼다.
    swapExercise(alternativeId) {
      const s = step(), e = by[alternativeId];
      if (closed
        || !s
        || !e
        || !["ready", "work"].includes(a.phase)
        || !by[s.exerciseId].painModifications.some(m => m.alternativeId === alternativeId))
        return false;
      stop();
      const original = s.exerciseId;
      for (let i = a.stepIndex; i < a.steps.length; i++) {
        const x = a.steps[i];
        if (x.blockIndex === s.blockIndex && x.exerciseId === original) {
          Object.assign(x, {
            swappedFrom: x.swappedFrom ?? original,
            exerciseId: e.id,
            mode: e.mode,
            perSide: e.perSide,
            reps: e.mode === "reps" ? e.defaults.reps : null,
            durationSec: e.mode === "time" ? e.defaults.durationSec : null,
            weightKg: lastSetOf(getRecords(), e.id)?.weightKg ?? e.load.suggestedKg,
            autoStart: false
          });
        }
      }
      a.phase = "ready";
      notify();
      return true;
    },
    // 남은 시간을 보관하고 세션을 일시정지한다.
    pause() {
      if (closed || a.paused || a.phase === "done")
        return;
      a.pausedRemainingMs = state().remainingMs;
      a.paused = true;
      a.phaseEndsAt = null;
      timer.pause();
      notify();
    },
    // 일시정지된 세션을 재개한다.
    resume() {
      if (closed || !a.paused)
        return;
      const ms = a.pausedRemainingMs;
      a.paused = false;
      a.pausedRemainingMs = 0;
      if (["work", "rest"].includes(a.phase)) {
        a.phaseEndsAt = Date.now() + ms;
        notify();
        if (timer.state().active)
          timer.resume();
        else
          timer.start(ms);
      }
      else
        notify();
    },
    // 통증과 메모를 포함한 완료 기록을 저장한다.
    finish({ pain = {}, memo = "" } = {}) {
      if (record)
        return record;
      if (closed)
        throw new Error("종료된 세션");
      stop();
      const normalized = Object.fromEntries(["finger", "rightKnee", "toe", "shoulder"]
        .map(k => [k, [0, 1, 2, 3].includes(pain[k])
        ? pain[k]
        : 0]));
      record = {
        id: a.id ?? idFor(a.startedAt),
        routineId: a.routineId,
        startedAt: a.startedAt,
        endedAt: nowISO(),
        sets: a.sets,
        pain: normalized,
        memo: String(memo)
      };
      try {
        addRecord(record);
        clearActive();
      }
      catch (e) {
        record = null;
        throw e;
      }
      closed = true;
      a.phase = "done";
      a.stepIndex = a.steps.length;
      if (live === session)
        live = null;
      emit("change", state());
      return record;
    },
    // 진행 중인 세션을 폐기한다.
    abandon() {
      if (closed) return;
      stop();
      closed = true;
      clearActive();
      if (live === session)
        live = null;
    },
    // 이벤트를 구독하고 구독 해제 함수를 반환한다.
    on(name, cb) {
      if (!events.has(name))
        events.set(name, new Set());
      events.get(name).add(cb);
      return () => events.get(name)?.delete(cb);
    },
    // 기존 세션의 타이머를 정지하고 연결을 해제한다.
    _detach() {
      timer.stop();
      closed = true;
    }
  };
  if (["rest", "work"].includes(a.phase) && !a.paused) {
    const ms = (a.phaseEndsAt ?? 0) - Date.now();
    if (ms <= 0) {
      if (a.phase === "rest")
        advance(false);
      else
        complete({
          durationSec: step().durationSec
        });
    }
    else
      timer.start(ms);
  }
  persist();
  return session;
}
// 루틴을 읽고 새 운동 세션을 시작한다.
export async function startSession(routineId) {
  // v3.0: 축분할 첫 운동을 시작한 주의 월요일을 12주 시작일로 저장한다.
  if (!getActive() && !getSettings().axisStart)
    saveSettings({ axisStart: axisMonday() });
  const { routines, exercisesById } = await loadData(), r = routines.find(x => x.id === routineId);
  if (!r)
    throw new Error("루틴을 찾을 수 없음");
  if (getActive())
    throw new Error("진행 중인 운동을 먼저 종료하세요");
  live?._detach();
  const startedAt = nowISO(), base = idFor(startedAt), used = new Set(getRecords().map(s => s.id));
  let id = base, n = 2;
  while (used.has(id))
    id = `${base}-${n++}`;
  live = build({
    id,
    routineId,
    startedAt,
    stepIndex: 0,
    phase: "ready",
    phaseEndsAt: null,
    paused: false,
    pausedRemainingMs: 0,
    steps: flattenRoutine(r, exercisesById, id => lastSetOf(getRecords(), id), getTarget, getChoice, id => weekdaySwapOf(id)),
    sets: []
  }, exercisesById);
  return live;
}
// 저장된 진행 상태를 복구한다.
export async function resumeSession() {
  const a = getActive();
  if (!a) {
    live?._detach();
    live = null;
    return null;
  }
  const { routines, exercisesById } = await loadData();
  if (!routines.some(r => r.id === a.routineId)
    || a.steps.some(step => !Object.hasOwn(exercisesById, step.exerciseId))) {
    discardActive();
    return null;
  }
  live?._detach();
  live = build(a, exercisesById);
  return live;
}

// 진행 중인 운동만 버리고 타이머를 정지한다. 완료 기록은 유지한다.
export function discardActive() {
  live?._detach();
  live = null;
  clearActive();
}
