// v2.6 동작 사전 (#/exercises, #/exercise?id=) — 운동을 시작하지 않고 동작 그림·설명·참고 영상을 본다.
// 사용자 요청(2026-12-13)으로 Claude 작성. 사용자 데이터가 들어가지 않으므로 textContent만 쓴다.
import { createGifPlayer, createThumb, createSvgIcon } from './components.js';

const CATEGORY_ORDER = [
  ['warmup', '준비 운동'],
  ['strength', '근력'],
  ['conditioning', '유산소'],
  ['cooldown', '마무리 스트레칭']
];

const MUSCLE_LABELS = {
  back: '등', biceps: '이두', cardio: '심폐', chest: '가슴', core: '코어', glutes: '엉덩이',
  hamstrings: '햄스트링', quads: '허벅지 앞', 'rear-delts': '어깨 뒤', shoulders: '어깨', triceps: '삼두'
};

const EQUIP_LABELS = {
  'ab-straps': '복근 슬링', 'barbell-plate': '원판', bike: '실내자전거', bodyweight: '맨몸',
  dumbbell: '덤벨', 'flat-bench': '평벤치', 'hip-band': '힙업밴드', 'incline-bench': '인클라인 벤치',
  'massage-ball': '마사지볼', mat: '매트', 'pullup-bar': '철봉', 'resistance-band': '저항 밴드',
  'snpe-belt': 'SNPE 벨트', 'stretch-band': '스트레칭 밴드', 'thera-band': '세라밴드',
  'yoga-block': '요가 블럭', 'yoga-strap': '요가 스트랩'
};

const PHASE_LABELS = [['start', '시작'], ['active', '동작'], ['peak', '정점'], ['return', '복귀']];

function cleanName(name) {
  return (name || '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
}

// 참고 영상: 특정 영상 대신 유튜브 검색 결과를 연다(영상이 지워져도 링크가 깨지지 않음).
export function videoSearchUrl(ex) {
  const q = ex?.media?.videoQuery || `${cleanName(ex?.name)} 운동 방법`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
}

export function createVideoLink(ex, className = 'btn-secondary') {
  const a = document.createElement('a');
  a.className = `${className} video-link`;
  a.href = videoSearchUrl(ex);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.textContent = '참고 영상 찾기 (유튜브)';
  return a;
}

function targetText(ex) {
  const d = ex.defaults || {};
  const side = ex.perSide ? '좌우 각 ' : '';
  if (ex.mode === 'time' && d.durationSec) {
    const m = Math.floor(d.durationSec / 60);
    const s = d.durationSec % 60;
    const t = m ? `${m}분${s ? ` ${s}초` : ''}` : `${s}초`;
    return `${side}${t} · ${d.sets || 1}세트`;
  }
  if (Array.isArray(d.reps)) return `${side}${d.reps[0]}–${d.reps[1]}회 · ${d.sets || 1}세트`;
  return '';
}

function section(title) {
  const box = document.createElement('section');
  box.className = 'lib-section';
  const h = document.createElement('h2');
  h.className = 'lib-section-title';
  h.textContent = title;
  box.appendChild(h);
  return box;
}

function listItems(items, ordered = false) {
  const ul = document.createElement(ordered ? 'ol' : 'ul');
  ul.className = 'lib-list';
  items.filter(Boolean).forEach((t) => {
    const li = document.createElement('li');
    li.textContent = t;
    ul.appendChild(li);
  });
  return ul;
}

// ---------------------------------------------------------------------
// 동작 목록 (#/exercises)
// ---------------------------------------------------------------------
export function renderExerciseListView(container, { data }) {
  container.innerHTML = '';
  const layout = document.createElement('div');
  layout.className = 'history-layout lib-layout';

  const header = document.createElement('header');
  header.className = 'history-header';
  const title = document.createElement('h1');
  title.className = 'history-title';
  title.textContent = '동작';
  header.appendChild(title);

  const search = document.createElement('input');
  search.type = 'search';
  search.className = 'lib-search';
  search.placeholder = '이름이나 도구로 찾기 (예: 블럭, SNPE)';
  search.setAttribute('aria-label', '동작 찾기');

  const listWrap = document.createElement('div');
  listWrap.className = 'lib-groups';

  const all = Object.values(data.exercisesById || {}).sort((a, b) => a.id.localeCompare(b.id));

  const draw = () => {
    const q = search.value.trim().toLowerCase();
    listWrap.innerHTML = '';
    let shown = 0;
    CATEGORY_ORDER.forEach(([cat, label]) => {
      const items = all.filter((ex) => ex.category === cat).filter((ex) => {
        if (!q) return true;
        const hay = [ex.name, ex.nameEn, ...(ex.equipment || []).map((k) => EQUIP_LABELS[k] || k)]
          .join(' ').toLowerCase();
        return hay.includes(q);
      });
      if (!items.length) return;
      const group = section(`${label} ${items.length}`);
      items.forEach((ex) => {
        const row = document.createElement('a');
        row.className = 'preview-item lib-row';
        row.href = `#/exercise?id=${encodeURIComponent(ex.id)}`;
        row.appendChild(createThumb(ex, 'preview-thumb lib-thumb'));
        const texts = document.createElement('span');
        texts.className = 'lib-row-texts';
        const n = document.createElement('span');
        n.className = 'preview-name';
        n.textContent = ex.name;
        const sub = document.createElement('span');
        sub.className = 'preview-target';
        sub.textContent = (ex.equipment || []).map((k) => EQUIP_LABELS[k] || k).join(' · ');
        texts.append(n, sub);
        const arrow = document.createElement('span');
        arrow.className = 'lib-arrow';
        arrow.setAttribute('aria-hidden', 'true');
        arrow.textContent = '›';
        row.append(texts, arrow);
        group.appendChild(row);
        shown += 1;
      });
      listWrap.appendChild(group);
    });
    if (!shown) {
      const empty = document.createElement('p');
      empty.className = 'lib-empty';
      empty.textContent = '찾는 동작이 없어요.';
      listWrap.appendChild(empty);
    }
  };

  search.addEventListener('input', draw);
  draw();

  const body = document.createElement('div');
  body.className = 'lib-body';
  body.append(search, listWrap);
  layout.append(header, body);
  container.appendChild(layout);
}

// ---------------------------------------------------------------------
// 동작 상세 (#/exercise?id=)
// ---------------------------------------------------------------------
export function renderExerciseDetailView(container, { data, exerciseId, onBack }) {
  container.innerHTML = '';
  const ex = data.exercisesById?.[exerciseId];
  const layout = document.createElement('div');
  layout.className = 'history-layout lib-layout';

  const header = document.createElement('header');
  header.className = 'history-header lib-detail-header';
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'btn-text lib-back';
  back.setAttribute('aria-label', '뒤로');
  back.appendChild(createSvgIcon('back'));
  back.addEventListener('click', onBack);
  const title = document.createElement('h1');
  title.className = 'history-title lib-detail-title';
  title.textContent = ex ? ex.name : '동작을 찾을 수 없어요';
  header.append(back, title);
  layout.appendChild(header);

  const body = document.createElement('div');
  body.className = 'lib-body';
  layout.appendChild(body);
  container.appendChild(layout);
  if (!ex) return;

  body.appendChild(createGifPlayer({
    gifUrl: ex.media?.gifUrl,
    posterUrl: ex.media?.posterUrl,
    alt: ex.media?.alt,
    exerciseName: ex.name
  }));

  const meta = document.createElement('p');
  meta.className = 'lib-meta';
  const muscles = (ex.muscles?.primary || []).map((k) => MUSCLE_LABELS[k] || k).join(' · ');
  const equip = (ex.equipment || []).map((k) => EQUIP_LABELS[k] || k).join(' · ');
  meta.textContent = [targetText(ex), muscles && `주로 ${muscles}`, equip].filter(Boolean).join('  |  ');
  body.appendChild(meta);

  const setup = section('준비');
  setup.appendChild(listItems(ex.guide?.setup || []));
  body.appendChild(setup);

  const steps = section('동작 순서');
  const ol = document.createElement('ol');
  ol.className = 'lib-list lib-steps';
  PHASE_LABELS.forEach(([k, label]) => {
    const text = ex.phaseCues?.[k];
    if (!text) return;
    const li = document.createElement('li');
    const tag = document.createElement('span');
    tag.className = 'cue-phase';
    tag.textContent = label;
    const t = document.createElement('span');
    t.textContent = text;
    li.append(tag, t);
    ol.appendChild(li);
  });
  steps.appendChild(ol);
  body.appendChild(steps);

  if (ex.guide?.keyCues?.length) {
    const cues = section('핵심');
    cues.appendChild(listItems(ex.guide.keyCues));
    body.appendChild(cues);
  }
  if (ex.guide?.mistakes?.length) {
    const mis = section('이렇게 하지 마세요');
    mis.appendChild(listItems(ex.guide.mistakes));
    body.appendChild(mis);
  }
  const pain = (ex.painModifications || []).map((p) => p.action).filter(Boolean);
  if (pain.length) {
    const ps = section('불편할 때');
    ps.appendChild(listItems(pain));
    body.appendChild(ps);
  }

  const video = section('참고 영상');
  video.appendChild(createVideoLink(ex));
  const note = document.createElement('p');
  note.className = 'lib-note';
  note.textContent = '유튜브 검색 결과가 새 창으로 열려요. 영상마다 방법이 조금씩 달라요. 무릎 꿇기, 깊게 앉기, 손가락으로 세게 쥐기처럼 내 몸에 맞지 않는 부분은 이 앱의 안내를 따르세요.';
  video.appendChild(note);
  body.appendChild(video);
}
