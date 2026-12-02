// 사용법: node 소스\test_merge.js  — 대시보드의 학교 일정 합치기(mergeSchool)가 기대한 대로 합치는지 확인해요
// 대시보드 코드를 그대로 꺼내서, 가짜 저장소·가짜 시계로 돌려 봐요.
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'dashboard_template.html'), 'utf8');
const a = src.indexOf('(function mergeSchool(){'), b = src.indexOf('})();', a) + 5;
const iife = src.slice(a, b);
const baseSrc = src.slice(src.indexOf('var SCHOOL_BASE=['), a);   // 실제 적어 둔 일정 목록

const NOW = Date.UTC(2026, 11, 2, 3, 0, 0);   // 2026-12-02 로 고정
class FakeDate extends Date { constructor(...x) { x.length ? super(...x) : super(NOW); } static now() { return NOW; } }

function run({ store = {}, D = { schedule: [] }, base }) {
  const ls = (k, def) => (k in store ? store[k] : def), lsSet = (k, v) => { store[k] = v; };
  const win = {};
  const code = (base ? 'var SCHOOL_BASE=' + JSON.stringify(base) + ';' : baseSrc) + iife + ';return D;';
  const out = new Function('ls', 'lsSet', 'D', 'window', 'Date', code)(ls, lsSet, D, win, FakeDate);
  return { D: out || win.MY_DATA, store };
}
const titles = (r) => r.D.schedule.map((e) => e.d + ' ' + (e.t || '-') + ' ' + e.title);
const V = { '학교일정_버전': 3 };

// 1) 학교에서 읽은 값이 없으면, 적어 둔 일정이 그대로 보여요
let r = run({ store: { ...V } });
assert(titles(r).includes('2026-12-08 10:00 [학교] 겨울학기 본 수강신청 시작'));

// 2) 학교에서 읽은 값(시각 없음)은 같은 날짜의 시각·이름을 가져오고, 같은 날짜 일정이 두 번 나오지 않아요
r = run({ store: { ...V, '학교일정_추가': [{ d: '2026-12-08', t: '', title: '[학교] 겨울학기 수강신청 기간 시작', p: '종합정보시스템 학사일정' }] } });
let day = titles(r).filter((t) => t.startsWith('2026-12-08'));
assert.deepStrictEqual(day, ['2026-12-08 10:00 [학교] 겨울학기 본 수강신청 시작']);

// 3) 적어 둔 값이 없는 날짜는 읽은 값 그대로 (시각 없음)
r = run({ store: { ...V, '학교일정_추가': [{ d: '2026-12-30', t: '', title: '[학교] 새 일정', p: 'x' }] } });
assert(titles(r).includes('2026-12-30 - [학교] 새 일정'));

// 3-2) 적어 둔 값에 시각이 없으면, 읽은 값이 있는 날짜의 적어 둔 값은 쓰지 않아요 (같은 날 두 번 나오지 않게)
r = run({ base: [['2026-12-06', '', '적어 둔 이름', 'p', 'etc']], store: { ...V, '학교일정_추가': [{ d: '2026-12-06', t: '', title: '[학교] 읽은 이름', p: 'x' }] } });
assert.deepStrictEqual(titles(r), ['2026-12-06 - [학교] 읽은 이름']);

// 4) 같은 날 일정이 둘이면 적어 둔 값을 하나씩 짝지어요
const base2 = [['2026-12-05', '09:00', '가', 'p', 'etc'], ['2026-12-05', '13:00', '나', 'p', 'etc']];
r = run({ base: base2, store: { ...V, '학교일정_추가': [{ d: '2026-12-05', t: '', title: 'x', p: 'x' }, { d: '2026-12-05', t: '', title: 'y', p: 'y' }] } });
assert.deepStrictEqual(titles(r), ['2026-12-05 09:00 [학교] 가', '2026-12-05 13:00 [학교] 나']);

// 5) 30일 넘게 지난 적어 둔 일정은 숨겨요 (2026-11-23 은 아직 30일 안, 2026-10-01 은 지남)
r = run({ base: [['2026-10-01', '', '아주 옛날', 'p', 'etc'], ['2026-11-23', '', '최근', 'p', 'etc']], store: { ...V } });
assert.deepStrictEqual(titles(r), ['2026-11-23 - [학교] 최근']);

// 6) 옛 저장 형식(버전이 다름)은 비우고 새로 시작해요
r = run({ store: { '학교일정_버전': 1, '학교일정_추가': [{ d: '2026-12-08', t: '', title: '[학교] 본 수강신청', p: 'x' }] } });
assert(!titles(r).some((t) => t.includes('본 수강신청 ') && t.includes('[학교] 본 수강신청') && !t.includes('겨울학기')));
assert.strictEqual(r.store['학교일정_버전'], 3);

// 7) 대시보드 데이터가 아직 없어도(null) 학교 일정은 보여요
r = run({ D: null, store: { ...V } });
assert(r.D && r.D.schedule.length > 0);

console.log('OK');
