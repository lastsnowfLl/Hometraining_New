// 화면 모음 (홈트-13, 2026-12-13): 화면별 파일로 나눔. app.js는 이 파일에서 그대로 가져온다.
// 화면 코드는 home.js · run.js · done.js · history.js · calendar.js, 공통 날짜 함수는 common.js.
export { renderHomeView } from './home.js';
export { renderRunView } from './run.js';
export { renderDoneView } from './done.js';
export { renderHistoryView } from './history.js';
export { renderCalendarView } from './calendar.js';
