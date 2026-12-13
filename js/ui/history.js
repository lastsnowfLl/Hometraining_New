// 기록 화면 (홈트-18 Gemini — UI v3 "Iron & Chalk 프리미엄")
import { openConfirmSheet } from './components.js';
import { toKstDateString } from './common.js';
import { createMuscleRadar } from './insights.js';

// ---------------------------------------------------------------------
// 4. 기록 화면 (#/history)
// ---------------------------------------------------------------------
export function renderHistoryView(container, {
  core,
  data,
  focusRecordId = null,
  onStartFirst,
  onResetAll,
  initialStatus = ''
}) {
  container.innerHTML = '';

  const layout = document.createElement('div');
  layout.className = 'history-layout';

  // 상단 헤더 + 백업·초기화 버튼 (기존 위치 유지)
  const header = document.createElement('header');
  header.className = 'history-header';

  const title = document.createElement('h1');
  title.className = 'history-title';
  title.textContent = '기록';

  const actions = document.createElement('div');
  actions.className = 'history-backup-actions';

  const statusBox = document.createElement('div');
  statusBox.className = 'status-message';
  statusBox.setAttribute('role', 'status');
  statusBox.setAttribute('aria-live', 'polite');
  statusBox.style.display = initialStatus ? 'block' : 'none';
  if (initialStatus) statusBox.textContent = initialStatus;

  const showStatus = (msg) => {
    statusBox.textContent = msg;
    statusBox.style.display = 'block';
  };

  // 초기화: 두 단계 확인 시트 유지 + UI v3 안내 문구 반영
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'btn-secondary-compact history-reset-btn';
  resetBtn.textContent = '초기화';
  resetBtn.addEventListener('click', () => {
    openConfirmSheet({
      title: '운동 기록을 초기화할까요?',
      body: '운동 기록과 진행 중인 운동이 지워집니다. 인바디와 개인 목표는 유지됩니다.',
      confirmLabel: '다음',
      cancelLabel: '취소',
      danger: true,
      onConfirm: () => openConfirmSheet({
        title: '정말 초기화할까요?',
        body: '운동 기록과 진행 중인 운동이 지워집니다. 인바디와 개인 목표는 유지됩니다.',
        confirmLabel: '모두 지우기',
        cancelLabel: '취소',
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
    showStatus('백업 파일을 저장했어요.');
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
      renderHistoryView(container, {
        core,
        data,
        onStartFirst,
        onResetAll,
        initialStatus: `백업을 가져왔어요. ${res.added}개 추가, ${res.skipped}개 건너뜀.`
      });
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

  const body = document.createElement('div');
  body.className = 'history-body';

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
    body.appendChild(empty);

    // 빈 기록에도 사용 근육 그래프 틀 표시
    body.appendChild(createMuscleRadar(data.exercisesById));
    layout.appendChild(body);
    container.appendChild(layout);
    return;
  }

  // 1) 사용 근육 그래프 카드
  body.appendChild(createMuscleRadar(data.exercisesById));

  // 2) 최근 운동 목록
  const listSection = document.createElement('section');
  listSection.className = 'history-recent-section';

  const listHeader = document.createElement('div');
  listHeader.className = 'history-section-head';

  const listTitle = document.createElement('h2');
  listTitle.className = 'history-section-title';
  listTitle.textContent = '최근 운동';

  const listCount = document.createElement('span');
  listCount.className = 'history-section-count';
  listCount.textContent = `${records.length}회`;

  listHeader.append(listTitle, listCount);
  listSection.appendChild(listHeader);

  const list = document.createElement('div');
  list.className = 'history-list';

  // 최신 기록이 위로, 날짜는 한국 시간 끝난 날 (홈트-12 유지)
  const recTime = (r) => Date.parse(r.endedAt || r.startedAt) || 0;
  records
    .map((r, i) => [r, i])
    .sort((x, y) => recTime(y[0]) - recTime(x[0]) || y[1] - x[1])
    .map(([r]) => r)
    .forEach((rec) => {
      const routine = data.routines.find((r) => r.id === rec.routineId);
      const dayNum = routine ? routine.day : 1;
      const dateStr = (rec.endedAt || rec.startedAt)
        ? toKstDateString(new Date(rec.endedAt || rec.startedAt))
        : '';
      const durMin = rec.startedAt && rec.endedAt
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
      row.setAttribute('aria-expanded', 'false');

      const dayEl = document.createElement('span');
      dayEl.className = 'history-day-num';
      dayEl.textContent = String(dayNum);

      const mainEl = document.createElement('div');
      mainEl.className = 'history-main';

      const nameEl = document.createElement('span');
      nameEl.className = 'history-routine-name';
      nameEl.textContent = routine ? routine.name : (rec.routineId || '이전 루틴');

      const dateEl = document.createElement('span');
      dateEl.className = 'history-date';
      dateEl.textContent = dateStr;

      mainEl.append(nameEl, dateEl);

      const sideEl = document.createElement('div');
      sideEl.className = 'history-side';

      const durEl = document.createElement('span');
      durEl.className = 'history-dur';
      durEl.textContent = durMin ? `${durMin}분` : `${(rec.sets || []).length}세트`;

      const painEl = document.createElement('span');
      painEl.className = painSum > 0 ? 'history-pain has-pain' : 'history-pain';
      painEl.textContent = `통증 ${painSum}`;

      sideEl.append(durEl, painEl);
      row.append(dayEl, mainEl, sideEl);

      const detail = document.createElement('div');
      detail.className = 'history-detail';

      (rec.sets || []).forEach((s) => {
        const ex = data.exercisesById[s.exerciseId];
        const line = document.createElement('div');
        line.className = 'history-detail-line';
        const loadStr = s.weightKg ? `${s.weightKg}kg ` : '';
        const valStr = s.reps ? `${s.reps}회` : `${s.durationSec || 0}초`;
        line.textContent = `${ex ? ex.name : s.exerciseId} ${s.setIndex}세트 ${loadStr}${valStr}`;
        detail.appendChild(line);
      });

      if (rec.memo) {
        const memoEl = document.createElement('div');
        memoEl.className = 'history-detail-memo';
        memoEl.textContent = `메모: ${rec.memo}`;
        detail.appendChild(memoEl);
      }

      row.addEventListener('click', () => {
        const isOpen = detail.classList.toggle('open');
        row.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });

      if (focusRecordId && rec.id === focusRecordId) {
        detail.classList.add('open');
        row.setAttribute('aria-expanded', 'true');
        requestAnimationFrame(() => {
          wrap.scrollIntoView({ block: 'center' });
        });
      }

      wrap.append(row, detail);
      list.appendChild(wrap);
    });

  listSection.appendChild(list);
  body.appendChild(listSection);
  layout.appendChild(body);
  container.appendChild(layout);
}
