// v2.11 기록 화면 그래프·동작 상세 기록/통계 (사용자 요청 2026-12-13, Claude 작성).
// 참고: 사용자가 보낸 다른 운동 기록 앱 화면(사용 근육 그래프, 동작별 기록·통계 탭). 주간 부위별 비교는 사용자가 제외.
// 모양·색은 이 앱 디자인 토큰을 쓴다. 사용자 데이터는 textContent로만 넣는다.
import { BODY_PARTS, muscleUsage, exerciseHistory, exerciseStats } from '../core/stats.js';
import { getRecords } from '../core/storage.js';

const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  return el;
}
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
const fmtN = (v) => (Math.round(v * 10) / 10).toString();

// 작은 탭 버튼 줄(기간·주별/월별 고르기)
function segmented(options, current, onPick, label) {
  const row = el('div', 'ins-seg');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', label);
  options.forEach(([value, text]) => {
    const b = el('button', 'ins-seg-btn' + (value === current ? ' is-on' : ''), text);
    b.type = 'button';
    b.setAttribute('aria-pressed', value === current ? 'true' : 'false');
    b.addEventListener('click', () => onPick(value));
    row.appendChild(b);
  });
  return row;
}

// ── 사용 근육(레이더) ─────────────────────────────
export function createMuscleRadar(exercisesById) {
  const card = el('section', 'ins-card');
  card.appendChild(el('h2', 'ins-title', '사용 근육'));
  const PERIODS = [[7, '7일'], [30, '30일'], [90, '90일'], [0, '전체']];
  let period = 7;
  const holder = el('div');
  card.appendChild(holder);

  const draw = () => {
    holder.innerHTML = '';
    holder.appendChild(segmented(PERIODS, period, (p) => { period = p; draw(); }, '기간'));
    const usage = muscleUsage(getRecords(), exercisesById, period || null);
    const max = Math.max(...Object.values(usage));
    const W = 320, H = 300, cx = W / 2, cy = H / 2 + 4, R = 100;
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ins-radar', role: 'img' });
    svg.setAttribute('aria-label', '부위별 세트 수: ' + BODY_PARTS.map(([k, n]) => `${n} ${fmtN(usage[k])}`).join(', '));
    const ang = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / BODY_PARTS.length;
    const pt = (i, r) => [cx + r * Math.cos(ang(i)), cy + r * Math.sin(ang(i))];
    // 눈금(2단계)과 축
    [0.5, 1].forEach((f) => {
      svg.appendChild(svgEl('polygon', {
        points: BODY_PARTS.map((_, i) => pt(i, R * f).join(',')).join(' '),
        class: 'ins-grid'
      }));
    });
    BODY_PARTS.forEach((_, i) => {
      const [x, y] = pt(i, R);
      svg.appendChild(svgEl('line', { x1: cx, y1: cy, x2: x, y2: y, class: 'ins-grid' }));
    });
    if (max > 0) {
      const pts = BODY_PARTS.map(([k], i) => pt(i, (usage[k] / max) * R));
      svg.appendChild(svgEl('polygon', { points: pts.map((p) => p.join(',')).join(' '), class: 'ins-radar-area' }));
      pts.forEach(([x, y]) => svg.appendChild(svgEl('circle', { cx: x, cy: y, r: 4, class: 'ins-radar-dot' })));
    }
    // 축 이름 + 세트 수(직접 표시)
    BODY_PARTS.forEach(([k, name], i) => {
      const [x, y] = pt(i, R + 28);
      const t = svgEl('text', { x, y: y - 4, class: 'ins-axis-name', 'text-anchor': 'middle' });
      t.textContent = name;
      const v = svgEl('text', { x, y: y + 13, class: 'ins-axis-val', 'text-anchor': 'middle' });
      v.textContent = `${fmtN(usage[k])}세트`;
      svg.append(t, v);
    });
    holder.appendChild(svg);
    holder.appendChild(el('p', 'ins-note', max > 0
      ? '세트 수 기준이에요. 주로 쓰는 근육은 1세트, 보조로 쓰는 근육은 0.5세트로 셉니다.'
      : '이 기간에 기록한 근력 운동이 없어요.'));
  };
  draw();
  return card;
}

// ── 동작 상세: 나의 기록 ─────────────────────────
function setText(s) {
  const parts = [];
  if (s.weightKg) parts.push(`${s.weightKg}kg`);
  if (s.reps) parts.push(`${s.reps}회`);
  else if (s.durationSec) parts.push(`${s.durationSec}초`);
  return parts.join(' × ') || '완료';
}

export function createExerciseHistory(exerciseId) {
  const wrap = el('div', 'ins-ex');
  const days = exerciseHistory(getRecords(), exerciseId);
  if (!days.length) {
    wrap.appendChild(el('p', 'ins-note', '아직 이 동작 기록이 없어요. 운동을 끝내면 날짜별로 쌓여요.'));
    return wrap;
  }
  const ul = el('ul', 'ins-ex-list');
  days.slice(0, 30).forEach((d) => {
    const li = el('li', 'ins-ex-row');
    li.appendChild(el('span', 'ins-ex-date', d.date.slice(5).replace('-', '.')));
    li.appendChild(el('span', 'ins-ex-sets', d.sets.map(setText).join(' · ')));
    ul.appendChild(li);
  });
  wrap.appendChild(ul);
  if (days.length > 30) wrap.appendChild(el('p', 'ins-note', '최근 30일치만 보여요. 전체는 기록 탭에 있어요.'));
  return wrap;
}

// ── 동작 상세: 통계 ───────────────────────────
export function createExerciseStats(exerciseId) {
  const wrap = el('div', 'ins-ex');
  const st = exerciseStats(getRecords(), exerciseId);
  if (!st.days) {
    wrap.appendChild(el('p', 'ins-note', '기록이 쌓이면 최고 기록과 변화 그래프가 보여요.'));
    return wrap;
  }
  const tiles = el('div', 'ins-tiles');
  const tile = (label, value) => {
    const t = el('div', 'ins-tile');
    t.append(el('span', 'ins-tile-val', value), el('span', 'ins-tile-label', label));
    tiles.appendChild(t);
  };
  tile('한 날', `${st.days}일`);
  tile('총 세트', `${st.totalSets}`);
  if (st.bestKg) tile('최고 무게', `${st.bestKg}kg`);
  if (st.bestReps) tile('최고 횟수', `${st.bestReps}회`);
  if (!st.bestReps && st.bestSec) tile('최고 시간', `${st.bestSec}초`);
  if (st.volumeKg) tile('총 들어 올린 무게', `${st.volumeKg.toLocaleString('ko-KR')}kg`);
  wrap.appendChild(tiles);

  const unitTxt = { kg: 'kg', reps: '회', sec: '초' }[st.metric];
  const label = { kg: '날짜별 최고 무게', reps: '날짜별 최고 횟수', sec: '날짜별 최고 시간' }[st.metric];
  const series = st.series.slice(-12);
  if (series.length >= 2) {
    wrap.appendChild(el('h3', 'ins-sub', label));
    const W = 320, H = 150, L = 12, Rr = 12, top = 22, base = 118;
    const vals = series.map((p) => p.value);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    const span = hi - lo || 1;
    const x = (i) => L + (i * (W - L - Rr)) / (series.length - 1);
    const y = (v) => (hi === lo ? (top + base) / 2 : base - ((v - lo) / span) * (base - top));
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ins-line', role: 'img' });
    svg.setAttribute('aria-label', series.map((p) => `${p.date} ${p.value}${unitTxt}`).join(', '));
    svg.appendChild(svgEl('line', { x1: L, y1: base, x2: W - Rr, y2: base, class: 'ins-grid' }));
    svg.appendChild(svgEl('polyline', { points: series.map((p, i) => `${x(i)},${y(p.value)}`).join(' '), class: 'ins-line-path' }));
    series.forEach((p, i) => svg.appendChild(svgEl('circle', { cx: x(i), cy: y(p.value), r: 4, class: 'ins-radar-dot' })));
    // 처음·마지막 값과 날짜만 직접 표시
    [0, series.length - 1].forEach((i) => {
      const anchor = i === 0 ? 'start' : 'end';
      const v = svgEl('text', { x: x(i), y: y(series[i].value) - 10, class: 'ins-bar-val', 'text-anchor': anchor });
      v.textContent = `${series[i].value}${unitTxt}`;
      const d = svgEl('text', { x: x(i), y: base + 22, class: 'ins-axis-val', 'text-anchor': anchor });
      d.textContent = series[i].date.slice(5).replace('-', '.');
      svg.append(v, d);
    });
    wrap.appendChild(svg);
  } else {
    wrap.appendChild(el('p', 'ins-note', '두 날 이상 기록하면 변화 그래프가 보여요.'));
  }
  return wrap;
}
