// 사용법: node 소스\test_review.js  — 기말 복습 계획(기말 날짜 찾기·주차 모으기·하루 분량)이 맞는지 확인해요
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'modules', 'review.js'), 'utf8');
const a = src.indexOf('/*REVIEW_START*/'), b = src.indexOf('/*REVIEW_END*/');
assert(a > 0 && b > a, '복습 계획 코드 표시를 찾지 못했어요');
const { rvExamDate, rvPlan } = new Function(src.slice(a, b) + '; return { rvExamDate, rvPlan };')();

const wk = (m) => { const x = String(m.wk || '').match(/(\d+)\s*주/); return x ? +x[1] : 98; };   // 주차를 못 읽으면 98 (복습 대상 아님)

// 1) 기말 날짜: 오늘 이후 중 가장 가까운 기말만, 중간고사·지난 기말은 건너뛰어요
const sch = [
  { type: 'exam', title: '2학기 중간고사', d: '2026-10-20' },
  { type: 'exam', title: '2학기 기말고사 마감', d: '2026-12-21' },
  { type: 'exam', title: '2학기 기말고사 시작', d: '2026-12-15' },
  { type: 'notice', title: '기말 안내', d: '2026-12-01' },
  { type: 'exam', title: '퀴즈 시험', d: '2026-12-10' },
  { type: 'exam', title: '1학기 기말', d: '2026-06-20' }
];
assert.strictEqual(rvExamDate(sch, '2026-12-02'), '2026-12-15');
assert.strictEqual(rvExamDate(sch, '2026-12-15'), '2026-12-15', '시험 당일도 아직 기말이에요');
assert.strictEqual(rvExamDate(sch, '2026-12-22'), '', '다 지났으면 빈 값');
assert.strictEqual(rvExamDate(null, '2026-12-02'), '');

// 2) 주차 모으기: 같은 주차는 한 번만, 정렬, 주차 아닌 자료는 제외
const courses = [
  { id: 'A', folder: '과목A', mat: [{ wk: '3주차' }, { wk: '1주차' }, { wk: '1주차' }, { wk: '' }, { wk: '중간고사' }] },
  { id: 'B', folder: '과목B', mat: [{ wk: '2주차' }] },
  { id: 'C', folder: '자료없는과목', mat: [{ wk: '시험' }] }
];
let p = rvPlan(courses, {}, '2026-12-15', '2026-12-02', wk);
assert.deepStrictEqual(p.rows.map((r) => r.name), ['과목A', '과목B'], '주차가 없는 과목은 빼요');
assert.deepStrictEqual(p.rows[0].weeks.map((x) => x.w), [1, 3]);
assert.strictEqual(p.total, 3);
assert.strictEqual(p.days, 13);

// 3) 체크한 주차는 남은 개수에서 빠지고, 다른 과목의 같은 주차는 영향받지 않아요
p = rvPlan(courses, { 'A|1': 1 }, '2026-12-15', '2026-12-02', wk);
assert.strictEqual(p.left, 2);
assert.strictEqual(p.rows[0].left, 1);
assert.strictEqual(p.rows[1].weeks[0].on, false);

// 4) 하루 분량: 남은 주차 ÷ 남은 날짜, 소수 첫째 자리 올림. 시험 당일(0일)이면 남은 개수 그대로
assert.strictEqual(rvPlan(courses, {}, '2026-12-05', '2026-12-02', wk).perDay, 1);       // 3주차 / 3일
assert.strictEqual(rvPlan(courses, {}, '2026-12-15', '2026-12-02', wk).perDay, 0.3);     // 3/13 = 0.23 → 0.3
assert.strictEqual(rvPlan(courses, {}, '2026-12-02', '2026-12-02', wk).perDay, 3);

console.log('OK');
