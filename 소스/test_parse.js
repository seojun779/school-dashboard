// 사용법: node 소스\test_parse.js  — 학교 일정 읽기(parseSchedule)가 기대한 값을 내는지 확인해요
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'bg_src.js'), 'utf8');
const a = src.indexOf('function parseSchedule'), b = src.indexOf('chrome.tabs.onUpdated');
const parseSchedule = new Function(src.slice(a, b) + '; return parseSchedule;')();
const y = new Date().getFullYear() + 1;   // 지나지 않은 날짜를 쓰려고 내년으로 시험
const r1 = parseSchedule(`${y}-12-08 ~ ${y}-12-09 [1학년]겨울학기 본 수강신청\n${y}-11-19 ~ ${y}-12-19 [3/4]군휴학 성적인정기간`);
assert.deepStrictEqual(r1.map(x => x.title), ['[학교] 겨울학기 본 수강신청 시작', '[학교] 겨울학기 본 수강신청 마감']);
const r2 = parseSchedule(`2026년도 겨울학기 수강신청\n예비수강신청\n${y}.12.01.(화) 10:00~17:30`);
assert.strictEqual(r2[0].title, '[학교] 겨울학기 예비수강신청');
// 실제 종합정보시스템 홈 위젯 형식: 날짜 줄 다음 줄에 제목
const r3 = parseSchedule(`${y}-11-19 ~ ${y}-12-19
[3/4]군휴학 성적인정기간
${y}-12-01 ~ ${y}-12-01
예비 수강신청기간
${y}-12-08 ~ ${y}-12-09
[1학년]겨울학기 수강신청 기간
${y}-12-08 ~ ${y}-12-09
[2학년]겨울학기 수강신청 기간`);
assert.deepStrictEqual(r3.map(x => x.d + ' ' + x.title), [`${y}-12-01 [학교] 예비 수강신청기간`, `${y}-12-08 [학교] 겨울학기 수강신청 기간 시작`, `${y}-12-09 [학교] 겨울학기 수강신청 기간 마감`]);
console.log('OK');
