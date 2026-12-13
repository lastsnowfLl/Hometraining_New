// 달력 화면 (홈트-13에서 views.js에서 옮김, 홈트-18에서도 손대지 않음)
import { WEEKDAY_LABELS, toKstDateString } from './common.js';

// ---------------------------------------------------------------------
// 5. 월간 달력 화면 (#/calendar) — T15-G (v2.2)
// ---------------------------------------------------------------------
function getKstYearMonth(date = new Date()) {
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return {
    year: kst.getUTCFullYear(),
    month: kst.getUTCMonth() + 1
  };
}

function formatKstTimeHM(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  if (Number.isNaN(d.getTime())) return '';
  const kst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
  const hh = String(kst.getUTCHours()).padStart(2, '0');
  const mm = String(kst.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatDateHeadingKo(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  return `${m}월 ${d}일 (${dayNames[dt.getUTCDay()]})`;
}

function createChevronSvg(dir) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('class', 'icon-svg');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', dir === 'left' ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6');
  svg.appendChild(path);
  return svg;
}

function openCalendarDaySheet({ dateStr, sessions, onSelectSession }) {
  const appRoot = document.getElementById('app-container') || document.body;

  const backdrop = document.createElement('div');
  backdrop.className = 'sheet-backdrop';

  const panel = document.createElement('div');
  panel.className = 'sheet-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', `${dateStr} 운동 기록`);

  const closeSheet = () => {
    panel.classList.remove('open');
    setTimeout(() => {
      backdrop.remove();
      panel.remove();
    }, 180);
  };

  backdrop.addEventListener('click', closeSheet);

  const header = document.createElement('div');
  header.className = 'sheet-header';

  const title = document.createElement('h2');
  title.className = 'sheet-title';
  title.textContent = formatDateHeadingKo(dateStr);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-text';
  closeBtn.textContent = '닫기';
  closeBtn.addEventListener('click', closeSheet);

  header.append(title, closeBtn);

  const list = document.createElement('div');
  list.className = 'cal-sheet-list';

  sessions.forEach((sess) => {
    const itemBtn = document.createElement('button');
    itemBtn.type = 'button';
    itemBtn.className = 'cal-sheet-item';
    if (sess.day != null) {
      itemBtn.dataset.day = String(sess.day);
    }

    const dayEl = document.createElement('span');
    dayEl.className = sess.day != null ? 'cal-sheet-day' : 'cal-sheet-day legacy';
    dayEl.textContent = sess.day != null ? String(sess.day) : '·';

    const mainEl = document.createElement('div');
    mainEl.className = 'cal-sheet-main';

    const nameEl = document.createElement('span');
    nameEl.className = 'cal-sheet-name';
    nameEl.textContent = sess.name || sess.routineId || '운동';

    const metaEl = document.createElement('span');
    metaEl.className = 'cal-sheet-meta';
    const timeStr = formatKstTimeHM(sess.endedAt);
    const setsStr = `세트 ${sess.setCount || 0}개`;
    metaEl.textContent = timeStr ? `${timeStr} · ${setsStr}` : setsStr;

    mainEl.append(nameEl, metaEl);
    itemBtn.append(dayEl, mainEl);

    itemBtn.addEventListener('click', () => {
      closeSheet();
      if (typeof onSelectSession === 'function') {
        onSelectSession(sess.id);
      }
    });

    list.appendChild(itemBtn);
  });

  panel.append(header, list);
  appRoot.append(backdrop, panel);

  requestAnimationFrame(() => {
    panel.classList.add('open');
  });
}

// core.monthCalendar가 없을 때를 대비한 안전 폴백
function fallbackMonthCalendar(records, routines, year, month) {
  const todayStr = toKstDateString(new Date());
  const byDate = new Map();
  const routineMap = new Map((routines || []).map((r) => [r.id, r]));

  (records || []).forEach((rec) => {
    const dStr = (rec.endedAt || rec.startedAt) ? toKstDateString(new Date(rec.endedAt || rec.startedAt)) : '';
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

  const firstDay = new Date(Date.UTC(year, month - 1, 1));
  const lastDay = new Date(Date.UTC(year, month, 0));
  const startOffset = (firstDay.getUTCDay() + 6) % 7; // 월=0 .. 일=6
  const startMs = Date.UTC(year, month - 1, 1 - startOffset);
  const totalDaysInGrid = Math.ceil((startOffset + lastDay.getUTCDate()) / 7) * 7;

  const weeks = [];
  let total = 0;
  let strength = 0;
  let cardio = 0;
  let recovery = 0;
  let activeDays = 0;
  let longestStreak = 0;
  let curStreak = 0;

  for (let i = 0; i < totalDaysInGrid; i += 7) {
    const week = [];
    for (let j = 0; j < 7; j++) {
      const dt = new Date(startMs + (i + j) * 86400000);
      const dStr = dt.toISOString().slice(0, 10);
      const inMonth = dt.getUTCMonth() === month - 1 && dt.getUTCFullYear() === year;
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
    year,
    month,
    weeks,
    summary: { total, strength, cardio, recovery, activeDays, longestStreak }
  };
}

export function renderCalendarView(container, { core, data, initialYear, initialMonth, onGoHome, onOpenHistory }) {
  const nowYM = getKstYearMonth(new Date());
  let viewYear = initialYear || nowYM.year;
  let viewMonth = initialMonth || nowYM.month;

  function draw() {
    container.innerHTML = '';

    const records = core.getRecords();
    const cal =
      typeof core.monthCalendar === 'function'
        ? core.monthCalendar(records, data.routines, viewYear, viewMonth)
        : fallbackMonthCalendar(records, data.routines, viewYear, viewMonth);

    const isCurrentMonth = viewYear === nowYM.year && viewMonth === nowYM.month;

    const layout = document.createElement('div');
    layout.className = 'calendar-layout';

    // 1. 머리: 이전 달 / 제목(누르면 이번 달) / 다음 달
    const header = document.createElement('header');
    header.className = 'calendar-header';

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'calendar-nav-btn';
    prevBtn.setAttribute('aria-label', '이전 달');
    prevBtn.appendChild(createChevronSvg('left'));
    prevBtn.addEventListener('click', () => {
      if (viewMonth === 1) {
        viewYear -= 1;
        viewMonth = 12;
      } else {
        viewMonth -= 1;
      }
      draw();
    });

    const titleBtn = document.createElement('button');
    titleBtn.type = 'button';
    titleBtn.className = 'calendar-month-btn';
    titleBtn.textContent = `${viewYear}년 ${viewMonth}월`;
    titleBtn.addEventListener('click', () => {
      if (!isCurrentMonth) {
        viewYear = nowYM.year;
        viewMonth = nowYM.month;
        draw();
      }
    });

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'calendar-nav-btn';
    nextBtn.setAttribute('aria-label', '다음 달');
    nextBtn.disabled = isCurrentMonth;
    nextBtn.appendChild(createChevronSvg('right'));
    nextBtn.addEventListener('click', () => {
      if (isCurrentMonth) return;
      if (viewMonth === 12) {
        viewYear += 1;
        viewMonth = 1;
      } else {
        viewMonth += 1;
      }
      draw();
    });

    header.append(prevBtn, titleBtn, nextBtn);
    layout.appendChild(header);

    // 2. 이 달 요약 한 줄 (또는 빈 달 문구)
    const sum = cal.summary || { total: 0, strength: 0, cardio: 0, recovery: 0, activeDays: 0, longestStreak: 0 };
    if (sum.total === 0) {
      const emptyBar = document.createElement('div');
      emptyBar.className = 'calendar-empty-bar';

      const msg = document.createElement('p');
      msg.textContent = '이번 달 기록이 아직 없어요. 오늘 할 차례부터 시작해 보세요.';

      const homeLink = document.createElement('button');
      homeLink.type = 'button';
      homeLink.className = 'btn-text';
      homeLink.textContent = '홈으로 가기';
      homeLink.addEventListener('click', () => {
        if (typeof onGoHome === 'function') onGoHome();
      });

      emptyBar.append(msg, homeLink);
      layout.appendChild(emptyBar);
    } else {
      const summaryEl = document.createElement('div');
      summaryEl.className = 'calendar-summary';
      summaryEl.innerHTML = `
        <span class="cal-summary-item"><span class="cal-summary-num">${sum.total}</span><span>회</span></span>
        <span class="cal-summary-sep">·</span>
        <span class="cal-summary-item"><span>근력</span><span class="cal-summary-num">${sum.strength}</span></span>
        <span class="cal-summary-sep">·</span>
        <span class="cal-summary-item"><span>유산소</span><span class="cal-summary-num">${sum.cardio}</span></span>
        <span class="cal-summary-sep">·</span>
        <span class="cal-summary-item"><span>회복</span><span class="cal-summary-num">${sum.recovery}</span></span>
        <span class="cal-summary-sep">·</span>
        <span class="cal-summary-item"><span>최장 연속</span><span class="cal-summary-num">${sum.longestStreak}</span><span>일</span></span>
      `;
      layout.appendChild(summaryEl);
    }

    // 3. 요일 머리 (월~일)
    const weekdaysRow = document.createElement('div');
    weekdaysRow.className = 'calendar-weekdays';
    WEEKDAY_LABELS.forEach((lbl) => {
      const span = document.createElement('span');
      span.className = 'calendar-weekday';
      span.textContent = lbl;
      weekdaysRow.appendChild(span);
    });
    layout.appendChild(weekdaysRow);

    // 4. 날짜 칸 (7열)
    const grid = document.createElement('div');
    grid.className = 'calendar-grid';

    (cal.weeks || []).forEach((week) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'calendar-week-row';

      week.forEach((cell) => {
        const hasSessions = cell.sessions && cell.sessions.length > 0;
        const cellEl = document.createElement(hasSessions ? 'button' : 'div');
        if (hasSessions) {
          cellEl.type = 'button';
          cellEl.setAttribute('aria-label', `${cell.date} 운동 기록 ${cell.sessions.length}개`);
        }

        const cls = ['calendar-cell'];
        if (!cell.inMonth) cls.push('out-month');
        if (cell.isToday) cls.push('is-today');
        cellEl.className = cls.join(' ');

        const dayNum = Number(cell.date.slice(8, 10));
        const numEl = document.createElement('span');
        numEl.className = 'calendar-date-num';
        numEl.textContent = String(dayNum);

        const slot = document.createElement('div');
        slot.className = 'calendar-plate-slot';

        if (hasSessions) {
          const last = cell.sessions[cell.sessions.length - 1];
          const plate = document.createElement('span');
          if (last.day != null) {
            plate.className = 'calendar-plate';
            plate.dataset.day = String(last.day);
          } else {
            plate.className = 'calendar-plate legacy';
          }
          slot.appendChild(plate);

          if (cell.sessions.length >= 2) {
            const cnt = document.createElement('span');
            cnt.className = 'calendar-plate-count';
            cnt.textContent = String(cell.sessions.length);
            slot.appendChild(cnt);
          }

          cellEl.addEventListener('click', () => {
            openCalendarDaySheet({
              dateStr: cell.date,
              sessions: cell.sessions,
              onSelectSession: (recId) => {
                if (typeof onOpenHistory === 'function') onOpenHistory(recId);
              }
            });
          });
        } else if (cell.isToday) {
          const emptyPlate = document.createElement('span');
          emptyPlate.className = 'calendar-plate today-empty';
          slot.appendChild(emptyPlate);
        }

        cellEl.append(numEl, slot);
        rowEl.appendChild(cellEl);
      });

      grid.appendChild(rowEl);
    });

    layout.appendChild(grid);

    // 5. 범례 한 줄: 빨강 상체 · 파랑 하체 · 노랑 유산소 · 초록 회복
    const legend = document.createElement('div');
    legend.className = 'calendar-legend';
    const legendItems = [
      { day: '1', label: '상체' },
      { day: '2', label: '하체' },
      { day: '3', label: '유산소' },
      { day: '7', label: '회복' }
    ];
    legendItems.forEach((it) => {
      const span = document.createElement('span');
      span.className = 'calendar-legend-item';
      const dot = document.createElement('span');
      dot.className = 'calendar-legend-dot';
      dot.dataset.day = it.day;
      const txt = document.createElement('span');
      txt.textContent = it.label;
      span.append(dot, txt);
      legend.appendChild(span);
    });
    layout.appendChild(legend);

    container.appendChild(layout);
  }

  draw();
}
