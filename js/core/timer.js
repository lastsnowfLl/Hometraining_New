// 종료 시각 기반으로 계산하여 백그라운드 지연을 누적하지 않는다.
// 종료 시각 기반 타이머를 생성한다.
export function createTimer({ onTick = () => {
}, onDone = () => {
} } = {}) {
  let endsAt = null, remaining = 0, paused = false, handle = null, active = false;
  // 실행 중인 인터벌을 해제한다.
  const clear = () => {
    if (handle !== null)
      clearInterval(handle);
    handle = null;
  };
  // 현재 남은 시간을 계산한다.
  const left = () => active && !paused ? Math.max(0, endsAt - Date.now()) : remaining;
  // 남은 시간을 전달하고 종료 여부를 확인한다.
  const tick = () => {
    if (!active || paused)
      return;
    remaining = left();
    onTick(remaining);
    if (active && !paused && left() === 0) {
      clear();
      active = false;
      endsAt = null;
      onDone();
    }
  };
  return {
    // 지정된 시간으로 타이머를 시작한다.
    start(ms) {
      clear();
      remaining = Math.max(0, Number(ms) || 0);
      endsAt = Date.now() + remaining;
      active = true;
      paused = false;
      handle = setInterval(tick, 250);
      tick();
    },
    // 남은 시간을 보관하고 타이머를 일시정지한다.
    pause() {
      if (!active || paused)
        return;
      remaining = left();
      paused = true;
      endsAt = null;
      clear();
    },
    // 보관된 시간부터 타이머를 재개한다.
    resume() {
      if (!active || !paused)
        return;
      paused = false;
      endsAt = Date.now() + remaining;
      handle = setInterval(tick, 250);
      tick();
    },
    // 남은 시간에 지정된 초를 더한다.
    add(sec) {
      if (!active)
        return;
      const ms = Number(sec) * 1000;
      if (!Number.isFinite(ms))
        return;
      if (paused)
        remaining = Math.max(0, remaining + ms);
      else {
        endsAt = Math.max(Date.now(), endsAt + ms);
        tick();
      }
    },
    // 타이머를 정지하고 상태를 초기화한다.
    stop() {
      clear();
      active = false;
      paused = false;
      remaining = 0;
      endsAt = null;
    },
    // 현재 타이머 상태를 반환한다.
    state() {
      return {
        remainingMs: left(),
        endsAt,
        paused,
        active
      };
    }
  };
}
