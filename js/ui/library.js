// 동작 사전 (#/exercises, #/exercise?id=) — 홈트-18 Gemini (UI v3)
import { createGifPlayer, createThumb, createSvgIcon } from './components.js';
import { getTarget, saveTarget, getChoice, saveChoice } from '../core/storage.js';
import { CHOICE_GROUPS, choiceSlotOf, WEEKDAY_SWAPS } from '../core/data.js';
import { createExerciseHistory, createExerciseStats } from './insights.js';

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
  'weight-ball': '토닝볼(0.5·1kg)',
  'ab-straps': '복근 슬링', 'barbell-plate': '원판', bike: '실내자전거', bodyweight: '맨몸',
  dumbbell: '덤벨', 'flat-bench': '평벤치', 'hip-band': '힙업밴드', 'incline-bench': '인클라인 벤치',
  'massage-ball': '마사지볼', mat: '매트', 'pullup-bar': '철봉', 'resistance-band': '저항 밴드',
  'snpe-belt': 'SNPE 벨트', 'stretch-band': '스트레칭 밴드', 'thera-band': '세라밴드',
  'yoga-block': '요가 블럭', 'foam-roller': '폼롤러', 'peanut-ball': '땅콩볼', 'yoga-strap': '요가 스트랩'
};

const PHASE_LABELS = [['start', '시작'], ['active', '동작'], ['peak', '정점'], ['return', '복귀']];

function cleanName(name) {
  return (name || '').replace(/\s*\(.*?\)\s*/g, ' ').trim();
}

export function videoSearchUrl(ex) {
  const q = ex?.media?.videoQuery || VIDEO_QUERIES[ex?.id] || `${cleanName(ex?.name)} 운동 방법`;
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
  const my = getTarget(ex.id);
  if (ex.mode === 'time' && my?.durationSec) {
    const m = Math.floor(my.durationSec / 60), s = my.durationSec % 60;
    return `${side}${m ? `${m}분${s ? ` ${s}초` : ''}` : `${s}초`} (내 목표)`;
  }
  if (ex.mode !== 'time' && my?.reps) return `${side}${my.reps}회 (내 목표)`;
  if (ex.mode === 'time' && d.durationSec) {
    const m = Math.floor(d.durationSec / 60);
    const s = d.durationSec % 60;
    const t = m ? `${m}분${s ? ` ${s}초` : ''}` : `${s}초`;
    return `${side}${t} · ${d.sets || 1}세트`;
  }
  if (Array.isArray(d.reps)) return `${side}${d.reps[0]}–${d.reps[1]}회 · ${d.sets || 1}세트`;
  return '';
}

function createChoicePicker(ex, exercisesById, onPick) {
  const slot = choiceSlotOf(ex.id);
  if (!slot) return null;
  const box = document.createElement('section');
  box.className = 'lib-section lib-choice';
  const h = document.createElement('h2');
  h.className = 'lib-section-title';
  h.textContent = '루틴에서 할 종류';
  const note = document.createElement('p');
  note.className = 'rep-card-caption';
  const list = document.createElement('div');
  list.className = 'lib-choice-list';
  const render = () => {
    const cur = getChoice(slot) || slot;
    list.replaceChildren(...CHOICE_GROUPS[slot].map((id) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = id === cur ? 'lib-choice-btn is-on' : 'lib-choice-btn';
      b.setAttribute('aria-pressed', String(id === cur));
      b.textContent = exercisesById[id]?.name || id;
      b.addEventListener('click', () => { saveChoice(slot, id); render(); if (onPick) onPick(id); });
      return b;
    }));
    const n = exercisesById[cur]?.name || cur;
    const days = CHOICE_DAYS[slot] || '하체 날';
    note.textContent = `${days}에는 '${n}'을 해요. 다음 운동부터 적용돼요.`;
  };
  box.append(h, list, note);
  render();
  return box;
}

// 사용자 요청 예외(Claude, 2026-12-14): 인클라인 벤치는 주말에만 써서 평일엔 대체 동작으로 바뀐다는 안내
function createWeekdaySwapNote(ex, exercisesById) {
  const to = WEEKDAY_SWAPS[ex.id];
  const from = Object.keys(WEEKDAY_SWAPS).find((k) => WEEKDAY_SWAPS[k] === ex.id);
  if (!to && !from) return null;
  const p = document.createElement('p');
  p.className = 'rep-card-caption';
  p.textContent = to
    ? `평일(월~금)에 시작한 운동에서는 '${exercisesById[to]?.name || to}'로 바뀌어요. 주말에만 이 동작을 해요.`
    : `평일(월~금)에 '${exercisesById[from]?.name || from}' 대신 하는 동작이에요.`;
  return p;
}

function createTargetEditor(ex) {
  const isTime = ex.mode === 'time';
  const d = ex.defaults || {};
  const base = isTime ? (d.durationSec || 30) : (Array.isArray(d.reps) ? d.reps[1] : 10);
  const step = isTime ? 5 : 1;
  const min = isTime ? 5 : 1;
  const max = isTime ? 600 : 100;
  const saved = getTarget(ex.id);
  let value = (isTime ? saved?.durationSec : saved?.reps) || base;

  const box = document.createElement('section');
  box.className = 'lib-section lib-target';
  const h = document.createElement('h2');
  h.className = 'lib-section-title';
  h.textContent = '내 목표';
  box.appendChild(h);

  const row = document.createElement('div');
  row.className = 'rep-card-row lib-target-row';
  const num = document.createElement('span');
  num.className = 'rep-card-num';
  const unit = document.createElement('span');
  unit.className = 'rep-card-unit';
  const val = document.createElement('div');
  val.className = 'rep-card-val';
  val.append(num, unit);
  const note = document.createElement('p');
  note.className = 'rep-card-caption';
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'btn-text lib-target-reset';
  reset.textContent = '기본값으로';

  const render = () => {
    const custom = !!getTarget(ex.id);
    if (isTime) {
      const m = Math.floor(value / 60), sec = value % 60;
      num.textContent = m ? `${m}:${String(sec).padStart(2, '0')}` : String(sec);
      unit.textContent = m ? '분' : '초';
    } else {
      num.textContent = String(value);
      unit.textContent = '회';
    }
    note.textContent = custom
      ? `${ex.perSide ? '좌우 각각 · ' : ''}내가 정한 목표예요. 모든 루틴의 이 운동에 다음 운동부터 적용돼요.`
      : `${ex.perSide ? '좌우 각각 · ' : ''}지금은 루틴마다 정해진 기본 목표를 써요. −/+로 바꾸면 저장돼요.`;
    reset.style.display = custom ? '' : 'none';
  };
  const change = (dir) => {
    value = Math.min(max, Math.max(min, value + dir * step));
    saveTarget(ex.id, isTime ? { durationSec: value } : { reps: value });
    render();
  };
  const mk = (label, text, dir) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'rep-round-btn';
    b.setAttribute('aria-label', label);
    b.textContent = text;
    b.addEventListener('click', () => change(dir));
    return b;
  };
  row.append(mk(isTime ? '시간 줄이기' : '횟수 줄이기', '−', -1), val, mk(isTime ? '시간 늘리기' : '횟수 늘리기', '+', 1));
  reset.addEventListener('click', () => {
    saveTarget(ex.id, null);
    value = base;
    render();
  });
  box.append(row, note, reset);
  render();
  return box;
}

// 사용자 요청 예외(Claude, 2026-12-13): 선택 그룹마다 하는 날이 달라 안내 문구를 나눔
const CHOICE_DAYS = {
  ex_56_wall_sit_shallow: '하체 날(2·5일차)',
  ex_60_bodyweight_quadruped_kickback: '하체 A 날(2일차)'
};

const VIDEO_QUERIES = {
  ex_03_standing_squeeze_press: '스벤드 프레스 가슴 운동',
  ex_06_superman_pull_down: '엎드려 맨몸 랫풀다운 슈퍼맨',
  ex_09_dead_bug_hold: '토닝볼 데드버그',
  ex_10_incline_push_up: '벽 푸시업',
  ex_15_prone_bench_kickback: '벤치 엎드려 글루트 킥백',
  ex_59_band_quadruped_kickback: '밴드로 하는 킥백',
  ex_60_bodyweight_quadruped_kickback: '맨몸 글루트 킥백',
  ex_19_seated_thoracic_rotation: '앉아서 흉추 회전 스트레칭',
  ex_20_standing_hip_circle: '서서 고관절 돌리기 스트레칭',
  ex_24_massage_ball_upper_back: '땅콩볼 흉추 마사지',
  ex_61_peanut_ball_neck_release: '땅콩볼 목 마사지',
  ex_62_flat_bench_db_press: '덤벨 벤치프레스',
  ex_63_bench_supported_one_arm_row: '원암 덤벨 로우',
  ex_64_seated_bent_over_reverse_fly: '시티드 벤트오버 리버스 플라이',
  ex_65_flat_bench_arnold_press: '시티드 아놀드 프레스 덤벨',
  ex_66_prone_y_raise: '엎드려 Y 레이즈',
  ex_25_supine_heel_slide: '힐 슬라이드 운동',
  ex_27_band_terminal_knee_extension: 'TKE 밴드 무릎 운동',
  ex_31_strap_hanging_knee_raise: '앱 스트랩 행잉 니 레이즈',
  ex_39_massage_ball_glute: '마사지볼 엉덩이 풀기',
  ex_40_block_pelvic_tilt: '요가블럭 펠빅 틸트',
  ex_41_block_supported_bridge: '요가블럭 서포티드 브릿지',
  ex_42_block_chest_opener: '폼롤러 가슴 열기 스트레칭',
  ex_43_strap_supine_leg_open: '요가 스트랩 누워서 다리 옆으로 스트레칭',
  ex_44_strap_behind_back_chest_open: '요가 스트랩 가슴 열기 스트레칭',
  ex_45_band_seated_no_money: '밴드 노머니 운동',
  ex_46_snpe_belt_bridge: 'SNPE 벨트 브릿지',
  ex_47_snpe_prone_leg_lift: 'SNPE 엎드려 다리 들기',
  ex_48_snpe_chair_pose: 'SNPE 의자 자세',
  ex_49_snpe_wall_posture_hold: 'SNPE 벽 바른자세',
  ex_50_snpe_spine_rock: 'SNPE 구르기',
  ex_51_standing_bicycle_crunch: '스탠딩 바이시클 크런치',
  ex_52_knee_up_under_clap: '니업 언더클랩',
  ex_53_knee_up_arms_up: '니업 만세 동작',
  ex_54_overhead_knee_up: '오버헤드 니업',
  ex_55_floor_push_up: '푸시업 정자세',
  ex_56_wall_sit_shallow: '벽 스쿼트 하프',
  ex_57_wall_slide_squat: '월 슬라이드 스쿼트',
  ex_58_wall_sit_90: '월싯 벽 스쿼트'
};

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

  const rootBody = document.createElement('div');
  rootBody.className = 'lib-body';
  layout.appendChild(rootBody);
  container.appendChild(layout);
  if (!ex) return;

  const muscles = (ex.muscles?.primary || []).map((k) => MUSCLE_LABELS[k] || k).join(' · ');
  const equip = (ex.equipment || []).map((k) => EQUIP_LABELS[k] || k).join(' · ');
  const metaText = [targetText(ex), muscles && `주로 ${muscles}`, equip].filter(Boolean).join('  |  ');

  // 1) 설명 탭용 큰 GIF 영역
  const heroMedia = document.createElement('div');
  heroMedia.className = 'lib-hero-media';
  heroMedia.appendChild(createGifPlayer({
    gifUrl: ex.media?.gifUrl,
    posterUrl: ex.media?.posterUrl,
    alt: ex.media?.alt,
    exerciseName: ex.name
  }));
  const meta = document.createElement('p');
  meta.className = 'lib-meta';
  meta.textContent = metaText;
  heroMedia.appendChild(meta);

  // 2) 나의 기록·통계 탭용 72px 컴팩트 헤더 (내용이 위로 올라오게)
  const compactMedia = document.createElement('div');
  compactMedia.className = 'lib-compact-header';
  compactMedia.hidden = true;
  compactMedia.appendChild(createThumb(ex, 'lib-compact-thumb'));
  const compactInfo = document.createElement('div');
  compactInfo.className = 'lib-compact-info';
  const compactName = document.createElement('span');
  compactName.className = 'lib-compact-name';
  compactName.textContent = ex.name;
  const compactSub = document.createElement('span');
  compactSub.className = 'lib-compact-sub';
  compactSub.textContent = [targetText(ex), equip].filter(Boolean).join(' · ');
  compactInfo.append(compactName, compactSub);
  compactMedia.appendChild(compactInfo);

  rootBody.append(heroMedia, compactMedia);

  // 설명 · 나의 기록 · 통계 탭
  const TABS = [['desc', '설명'], ['log', '나의 기록'], ['stats', '통계']];
  const tabRow = document.createElement('div');
  tabRow.className = 'lib-tabs';
  tabRow.setAttribute('role', 'tablist');
  const panels = {};
  const tabBtns = {};

  const showTab = (key) => {
    const isDesc = key === 'desc';
    heroMedia.hidden = !isDesc;
    compactMedia.hidden = isDesc;

    TABS.forEach(([k]) => {
      const on = k === key;
      tabBtns[k].classList.toggle('is-on', on);
      tabBtns[k].setAttribute('aria-selected', on ? 'true' : 'false');
      panels[k].hidden = !on;
    });
    if (key === 'log' && !panels.log.childElementCount) {
      panels.log.appendChild(createExerciseHistory(ex.id));
    }
    if (key === 'stats' && !panels.stats.childElementCount) {
      panels.stats.appendChild(createExerciseStats(ex.id));
    }
  };

  TABS.forEach(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lib-tab';
    b.setAttribute('role', 'tab');
    b.textContent = label;
    b.addEventListener('click', () => showTab(k));
    tabBtns[k] = b;
    tabRow.appendChild(b);

    const panel = document.createElement('div');
    panel.className = 'lib-panel';
    panel.setAttribute('role', 'tabpanel');
    panels[k] = panel;
  });

  rootBody.appendChild(tabRow);
  rootBody.append(panels.desc, panels.log, panels.stats);

  const descBody = panels.desc;

  // 항목 바로가기 버튼
  const jumps = document.createElement('div');
  jumps.className = 'lib-jumps';
  descBody.appendChild(jumps);
  const addJump = (label, target) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lib-jump';
    b.textContent = label;
    b.addEventListener('click', () => target.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    jumps.appendChild(b);
  };

  const picker = createChoicePicker(ex, data.exercisesById);
  if (picker) descBody.appendChild(picker);
  const swapNote = createWeekdaySwapNote(ex, data.exercisesById);
  if (swapNote) descBody.appendChild(swapNote);
  descBody.appendChild(createTargetEditor(ex));

  const setup = section('준비');
  setup.appendChild(listItems(ex.guide?.setup || []));
  descBody.appendChild(setup);
  addJump('준비', setup);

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
  descBody.appendChild(steps);
  addJump('동작 순서', steps);

  if (ex.guide?.keyCues?.length) {
    const cues = section('핵심');
    cues.appendChild(listItems(ex.guide.keyCues));
    descBody.appendChild(cues);
    addJump('핵심', cues);
  }
  if (ex.guide?.mistakes?.length) {
    const mis = section('이렇게 하지 마세요');
    mis.appendChild(listItems(ex.guide.mistakes));
    descBody.appendChild(mis);
    addJump('주의사항', mis);
  }
  const pain = (ex.painModifications || []).map((p) => p.action).filter(Boolean);
  if (pain.length) {
    const ps = section('불편할 때');
    ps.appendChild(listItems(pain));
    descBody.appendChild(ps);
    addJump('불편할 때', ps);
  }

  const video = section('참고 영상');
  video.appendChild(createVideoLink(ex));
  const note = document.createElement('p');
  note.className = 'lib-note';
  note.textContent = '유튜브 검색 결과가 새 창으로 열려요. 영상마다 방법이 조금씩 달라요. 무릎 꿇기, 깊게 앉기, 손가락으로 세게 쥐기처럼 내 몸에 맞지 않는 부분은 이 앱의 안내를 따르세요.';
  video.appendChild(note);
  descBody.appendChild(video);
  addJump('영상', video);

  showTab('desc');
}
