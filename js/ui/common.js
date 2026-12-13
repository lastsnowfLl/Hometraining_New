// 화면 공통 도우미 (Claude 소유) — 여러 화면이 함께 쓰는 날짜 함수

export const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];

export const DAY_FULL_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

// 한국 시간 YYYY-MM-DD 문자열
export function toKstDateString(date) {
  const d = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

// 시간(초)을 한글 분/초 표기로 변환 (예: 180 -> 3분, 90 -> 1분 30초, 45 -> 45초)
export function formatDurationKo(sec) {
  const total = Math.max(0, Math.round(sec || 0));
  if (total < 60) return `${total}초`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s === 0 ? `${m}분` : `${m}분 ${s}초`;
}
