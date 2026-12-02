// 사용법: node 소스\test_stins.js  — 종합정보시스템 화면을 읽는 단계가 "일정 글이 늦게 나타나도" 읽는지 확인해요
const assert = require('assert');
const load = require('./test_helpers.js');

const FUT = new Date().getFullYear() + 1;   // 지난 일정으로 걸러지지 않게 내년 날짜를 써요
const EMPTY = [{ result: { welcome: true, text: '홈' } }, { result: { welcome: false, text: '' } }];   // 처음엔 일정 화면이 비어 있어요
const FULL = [{ result: { welcome: true, text: '홈' } }, { result: { welcome: false, text: `${FUT}-12-08 ~ ${FUT}-12-09\n겨울학기 수강신청 기간` } }];

async function run(scripts, queue = ['claude']) {
  const h = load();
  h.state.scripts = scripts;
  await h.api.setJob({ t: Date.now(), queue, cur: 'stins', tabId: 7, stage: 'load' });
  await h.listeners.updated(7, { status: 'complete' }, { id: 7, url: 'https://stins.shinhan.ac.kr/irj/portal' });
  const { outbox = [] } = await h.api.L.get('outbox');
  const { health = {} } = await h.api.L.get('health');
  return { h, outbox, health };
}

(async () => {
  // 1) 일정 글이 두 번째 읽을 때 나타나도 읽어요
  let r = await run([EMPTY, FULL]);
  const sc = r.outbox.find((m) => m.type === 'sh-school');
  assert(sc, '일정을 대시보드로 보내야 해요');
  assert.deepStrictEqual(sc.items.map((x) => x.title), ['[학교] 겨울학기 수강신청 기간 시작', '[학교] 겨울학기 수강신청 기간 마감']);
  assert.strictEqual(r.h.calls.script, 2, '비어 있으면 한 번 더 읽어야 해요');
  assert.strictEqual(r.health.stins.ok, true);

  // 2) 끝까지 비어 있으면 실패로 기록하고, 몇 번 읽었는지 알려요 (무한 반복하지 않아요)
  r = await run([EMPTY]);
  assert(!r.outbox.some((m) => m.type === 'sh-school'), '보낼 일정이 없어야 해요');
  assert.strictEqual(r.health.stins.ok, false);
  assert(/날짜 줄 0개/.test(r.health.stins.msg), '실패 이유를 알려야 해요: ' + r.health.stins.msg);
  assert.strictEqual(r.h.calls.script, 10, '최대 10번까지만 읽어요');

  // 3) 로그인 안 된 화면(환영 문구 없음)이면 일정을 보내지 않고 로그인 창으로 보내요
  r = await run([[{ result: { welcome: false, text: '로그인' } }]]);
  assert(!r.outbox.some((m) => m.type === 'sh-school'));
  const job = await r.h.api.getJob();
  assert.strictEqual(job.stage, 'login');

  console.log('OK');
})().catch((e) => { console.error(e); process.exit(1); });
