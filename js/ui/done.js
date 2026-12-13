// 완료 화면 (홈트-13에서 views.js에서 옮김, 이후 담당: 홈트-17 Gemini)
import { createPlateBar, formatElapsed } from './components.js';

// ---------------------------------------------------------------------
// 3. 완료 화면 (#/done)
// ---------------------------------------------------------------------
export function renderDoneView(container, { data, session, elapsedMs, onSaved }) {
  container.innerHTML = '';

  const routine = data.routines.find((r) => r.id === session?.routineId);
  const dayNum = routine ? routine.day : 1;

  const appRoot = document.getElementById('app-container');
  if (appRoot) appRoot.dataset.day = String(dayNum);

  // B2 수정: session.completedSets() 함수 호출 지원
  const completedList =
    session && typeof session.completedSets === 'function'
      ? session.completedSets()
      : Array.isArray(session?.completedSets)
        ? session.completedSets
        : [];

  const layout = document.createElement('div');
  layout.className = 'done-layout';
  layout.dataset.day = String(dayNum);

  const scroll = document.createElement('div');
  scroll.className = 'done-scroll';

  // 총 시간 + 완료 세트 수
  const summary = document.createElement('section');
  summary.className = 'done-summary';
  summary.innerHTML = `
    <span class="done-heading">${routine ? routine.name : '운동 완료'}</span>
    <span class="done-time-num">${formatElapsed(elapsedMs)}</span>
    <span class="done-sets-sub">완료한 세트 ${completedList.length}세트</span>
  `;
  scroll.appendChild(summary);

  // 오늘 끼운 원판 (종목별 PlateBar)
  if (completedList.length > 0) {
    const setsSection = document.createElement('section');
    setsSection.className = 'done-section';
    setsSection.innerHTML = '<h2 class="done-section-title">완료한 종목</h2>';

    const countsByEx = new Map();
    completedList.forEach((s) => {
      countsByEx.set(s.exerciseId, (countsByEx.get(s.exerciseId) || 0) + 1);
    });

    countsByEx.forEach((cnt, exId) => {
      const ex = data.exercisesById[exId];
      const row = document.createElement('div');
      row.className = 'done-ex-row';

      const nm = document.createElement('span');
      nm.className = 'done-ex-name';
      nm.textContent = ex ? ex.name : exId;

      row.append(
        nm,
        createPlateBar({
          completed: cnt,
          total: cnt,
          showCurrent: false,
          showCount: true
        })
      );
      setsSection.appendChild(row);
    });
    scroll.appendChild(setsSection);
  }

  // 통증 체크 4줄 (4칸 분절 버튼)
  const painState = { finger: 0, rightKnee: 0, toe: 0, shoulder: 0 };
  const painAreas = [
    { key: 'finger', name: '손가락' },
    { key: 'rightKnee', name: '오른쪽 무릎' },
    { key: 'toe', name: '발가락' },
    { key: 'shoulder', name: '어깨' }
  ];
  const levelLabels = ['0 없음', '1 약간', '2 보통', '3 심함'];

  const painSection = document.createElement('section');
  painSection.className = 'done-section';
  painSection.innerHTML = '<h2 class="done-section-title">통증 체크</h2>';

  painAreas.forEach(({ key, name }) => {
    const row = document.createElement('div');
    row.className = 'pain-row';

    const areaLbl = document.createElement('span');
    areaLbl.className = 'pain-area-name';
    areaLbl.textContent = name;

    const seg = document.createElement('div');
    seg.className = 'pain-segment';

    levelLabels.forEach((lbl, lvl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = lvl === 0 ? 'pain-seg-btn selected' : 'pain-seg-btn';
      btn.textContent = lbl;
      btn.addEventListener('click', () => {
        painState[key] = lvl;
        seg.querySelectorAll('.pain-seg-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
      });
      seg.appendChild(btn);
    });

    row.append(areaLbl, seg);
    painSection.appendChild(row);
  });
  scroll.appendChild(painSection);

  // 메모
  const memoSection = document.createElement('section');
  memoSection.className = 'done-section';
  memoSection.innerHTML = '<h2 class="done-section-title">메모</h2>';
  const textarea = document.createElement('textarea');
  textarea.className = 'memo-input';
  textarea.placeholder = '오늘 컨디션이나 특이사항을 적어 두세요.';
  memoSection.appendChild(textarea);
  scroll.appendChild(memoSection);

  // 하단 고정 [저장]
  const sticky = document.createElement('div');
  sticky.className = 'sticky-bottom-bar';
  const saveBtn = document.createElement('button');
  saveBtn.type = 'button';
  saveBtn.className = 'btn-primary';
  saveBtn.textContent = '저장';
  saveBtn.addEventListener('click', () => {
    if (session) {
      session.finish({ pain: painState, memo: textarea.value.trim() });
    }
    onSaved();
  });
  sticky.appendChild(saveBtn);

  layout.append(scroll, sticky);
  container.appendChild(layout);
}
