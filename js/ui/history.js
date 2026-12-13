// 기록 화면 (홈트-13에서 views.js에서 옮김, 이후 담당: 홈트-18 Gemini)
import { openConfirmSheet } from './components.js';
import { toKstDateString } from './common.js';
import { createMuscleRadar } from './insights.js';

// ---------------------------------------------------------------------
// 4. 기록 화면 (#/history)
// ---------------------------------------------------------------------
export function renderHistoryView(container, { core, data, focusRecordId = null, onStartFirst, onResetAll }) {
  container.innerHTML = '';

  const layout = document.createElement('div');
  layout.className = 'history-layout';

  // 상단 헤더 + 백업 버튼
  const header = document.createElement('header');
  header.className = 'history-header';

  const title = document.createElement('h1');
  title.className = 'history-title';
  title.textContent = '기록';

  const actions = document.createElement('div');
  actions.className = 'history-backup-actions';

  const statusBox = document.createElement('div');
  statusBox.className = 'status-message';
  statusBox.style.display = 'none';

  const showStatus = (msg) => {
    statusBox.textContent = msg;
    statusBox.style.display = 'block';
  };

  // v2.4.1(Claude): 초기화 — 기록 화면 위쪽에 늘 보임, 두 번 확인
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn-secondary-compact history-reset-btn';
  resetBtn.textContent = '초기화';
  resetBtn.addEventListener('click', () => {
    const n = (core.getRecords() || []).length;
    openConfirmSheet({
      title: '모든 기록을 지울까요?',
      body: `운동 기록 ${n}개와 진행 중인 운동이 모두 지워지고 되돌릴 수 없어요. 필요하면 먼저 '내보내기'로 백업하세요.`,
      confirmLabel: '다음',
      danger: true,
      onConfirm: () => openConfirmSheet({
        title: '정말 초기화할까요?',
        body: '마지막 확인입니다. 소리·진동 설정은 남습니다.',
        confirmLabel: '모두 지우기',
        danger: true,
        onConfirm: () => onResetAll && onResetAll()
      })
    });
  });

  const exportBtn = document.createElement('button');
  exportBtn.type = 'button';
  exportBtn.className = 'btn-secondary-compact';
  exportBtn.textContent = '내보내기';
  exportBtn.addEventListener('click', () => {
    const blob = core.exportBackup();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const today = toKstDateString(new Date()).replace(/-/g, '');
    a.href = url;
    a.download = `ht-backup-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/json';
  fileInput.style.display = 'none';
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    try {
      const res = await core.importBackup(file);
      renderHistoryView(container, { core, data, onStartFirst });
      alert(`${res.added}개 추가, ${res.skipped}개 건너뜀`);
    } catch (_) {
      showStatus('백업 파일 형식이 다릅니다. 이 앱에서 내보낸 .json 파일을 골라 주세요.');
    }
  });

  const importBtn = document.createElement('button');
  importBtn.type = 'button';
  importBtn.className = 'btn-secondary-compact';
  importBtn.textContent = '가져오기';
  importBtn.addEventListener('click', () => fileInput.click());

  actions.append(exportBtn, importBtn, resetBtn, fileInput);
  header.append(title, actions);
  layout.append(header, statusBox);

  const records = core.getRecords();
  if (!records || records.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'history-empty';
    empty.dataset.day = '1';

    const msg = document.createElement('p');
    msg.className = 'history-empty-text';
    msg.textContent = '첫 운동을 끝내면 여기에 쌓입니다.';

    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'btn-primary';
    startBtn.textContent = 'Day 1 시작';
    startBtn.addEventListener('click', onStartFirst);

    empty.append(msg, startBtn);
    layout.appendChild(empty);
    // v2.11.1: 기록이 없어도 사용 근육 그래프 틀을 보여 준다(사용자 화면에서 안 보여 혼동).
    layout.appendChild(createMuscleRadar(data.exercisesById));
    container.appendChild(layout);
    return;
  }

  // v2.11: 사용 근육 그래프 (사용자 요청)
  layout.appendChild(createMuscleRadar(data.exercisesById));

  const list = document.createElement('section');
  list.className = 'history-list';

  // 홈트-12(B1·B2): 최신 기록이 위로, 날짜는 한국 시간 끝난 날
  const recTime = (r) => Date.parse(r.endedAt || r.startedAt) || 0;
  records.map((r, i) => [r, i]).sort((x, y) => recTime(y[0]) - recTime(x[0]) || y[1] - x[1]).map(([r]) => r).forEach((rec) => {
    const routine = data.routines.find((r) => r.id === rec.routineId);
    const dayNum = routine ? routine.day : 1;
    const dateStr = (rec.endedAt || rec.startedAt) ? toKstDateString(new Date(rec.endedAt || rec.startedAt)) : '';
    const durMin =
      rec.startedAt && rec.endedAt
        ? Math.max(1, Math.round((new Date(rec.endedAt) - new Date(rec.startedAt)) / 60000))
        : 0;
    const painSum = rec.pain
      ? (rec.pain.finger || 0) + (rec.pain.rightKnee || 0) + (rec.pain.toe || 0) + (rec.pain.shoulder || 0)
      : 0;

    const wrap = document.createElement('div');
    wrap.className = 'history-row-wrap';
    wrap.dataset.day = String(dayNum);

    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'history-row';
    row.innerHTML = `
      <span class="history-day-num">${dayNum}</span>
      <div class="history-main">
        <span class="history-routine-name">${routine ? routine.name : rec.routineId}</span>
        <span class="history-date">${dateStr}</span>
      </div>
      <div class="history-side">
        <span>${durMin ? `${durMin}분` : `${(rec.sets || []).length}세트`}</span>
        <span>통증 ${painSum}</span>
      </div>
    `;

    const detail = document.createElement('div');
    detail.className = 'history-detail';
    (rec.sets || []).forEach((s) => {
      const ex = data.exercisesById[s.exerciseId];
      const line = document.createElement('div');
      const loadStr = s.weightKg ? `${s.weightKg}kg ` : '';
      const valStr = s.reps ? `${s.reps}회` : `${s.durationSec || 0}초`;
      line.textContent = `${ex ? ex.name : s.exerciseId} ${s.setIndex}세트 ${loadStr}${valStr}`;
      detail.appendChild(line);
    });
    if (rec.memo) {
      const memoEl = document.createElement('div');
      memoEl.textContent = `메모: ${rec.memo}`;
      detail.appendChild(memoEl);
    }

    row.addEventListener('click', () => {
      detail.classList.toggle('open');
    });

    if (focusRecordId && rec.id === focusRecordId) {
      detail.classList.add('open');
      requestAnimationFrame(() => {
        wrap.scrollIntoView({ block: 'center' });
      });
    }

    wrap.append(row, detail);
    list.appendChild(wrap);
  });

  layout.appendChild(list);

  container.appendChild(layout);
}
