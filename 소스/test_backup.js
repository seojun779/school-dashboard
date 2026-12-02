// 사용법: node 소스\test_backup.js  — 내 데이터 백업(내보내기·가져오기)의 파일 만들기·검사가 맞는지 확인해요
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, 'dashboard_template.html'), 'utf8');
const a = src.indexOf('/*BACKUP_START*/'), b = src.indexOf('/*BACKUP_END*/');
assert(a > 0 && b > a, '백업 코드 표시를 찾지 못했어요');
const { backupMake, backupCheck, BACKUP_KEYS } = new Function(src.slice(a, b) + '; return { backupMake, backupCheck, BACKUP_KEYS };')();

// 1) 학교에서 읽어 오는 값(캐시·연동 상태)은 백업에 넣지 않아요
['내데이터_캐시', '연동상태', '확장버전', '학교일정_추가', '학교일정_버전', '대시보드_마지막동기화'].forEach((k) => assert(!BACKUP_KEYS.includes(k), k + ' 는 백업 대상이 아니에요'));

// 2) 저장된 것만 담고, 없는 키는 건너뛰어요
const store = { '과제완료_v1': { x: 1 }, '과제_직접추가_v1': [{ id: 'a', title: '과제' }], '내데이터_캐시': { big: 1 }, '학점_v2': { rows: [] } };
const o = backupMake((k, d) => (k in store ? store[k] : d));
assert.deepStrictEqual(Object.keys(o.data).sort(), ['과제_직접추가_v1', '과제완료_v1', '학점_v2'].sort());
assert.strictEqual(o.app, '나의학교');

// 3) 만든 파일을 다시 읽으면 같은 내용이 나와요 (왕복)
const c = backupCheck(JSON.stringify(o));
assert(!c.error);
assert.deepStrictEqual(c.data['과제_직접추가_v1'], store['과제_직접추가_v1']);
assert.strictEqual(c.keys.length, 3);

// 4) 다른 파일·깨진 파일은 거절해요
assert(backupCheck('이건 json 이 아니에요').error);
assert(backupCheck(JSON.stringify({ app: '다른앱', data: { a: 1 } })).error);
assert(backupCheck(JSON.stringify({ app: '다른앱', data: { '과제완료_v1': {} } })).error, '다른 앱의 파일은 키가 같아도 거절해요');
assert(backupCheck(JSON.stringify({ app: '나의학교', data: [1, 2] })).error);
assert(backupCheck(JSON.stringify({ app: '나의학교', data: {} })).error);

// 5) 허용하지 않은 키는 걸러내요 (파일에 엉뚱한 키가 섞여 있어도 저장하지 않아요)
const c2 = backupCheck(JSON.stringify({ app: '나의학교', data: { '과제완료_v1': {}, '내데이터_캐시': { evil: 1 }, '__proto__x': 1 } }));
assert.deepStrictEqual(c2.keys, ['과제완료_v1']);

console.log('OK');
