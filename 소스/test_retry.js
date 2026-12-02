// 사용법: node 소스\test_retry.js  — 읽는 창이 닫혔을 때 "한 번 다시 열고, 두 번째에는 건너뛰는지" 확인해요
// 확장 프로그램 코드(bg_src.js)를 가짜 chrome 으로 돌려 봐요.
const assert = require('assert');
const { api, listeners, created } = require('./test_helpers.js')();

(async () => {
  // gpa 단계 읽는 중에 창(id 5)이 닫힌 상태를 만들어요. 뒤에는 stins, claude 가 남아 있어요.
  await api.setJob({ t: Date.now(), queue: ['stins', 'claude'], cur: 'gpa', tabId: 5, stage: 'run' });

  await listeners.removed(5);   // 1) 첫 번째로 닫힘 → 같은 단계를 다시 열어야 해요
  let job = await api.getJob();
  assert.strictEqual(job.cur, 'gpa', '같은 단계를 다시 해야 해요');
  assert.strictEqual(created.length, 1, '새 창이 하나 열려야 해요');
  assert(/everytime\.kr\/calculator/.test(created[0].url), '학점 계산기 주소를 열어야 해요');
  assert.deepStrictEqual(job.queue, ['stins', 'claude'], '남은 단계는 그대로여야 해요');
  assert.strictEqual(job.retried.gpa, 1);

  await listeners.removed(created[0].id);   // 2) 다시 연 창도 닫힘 → 건너뛰고 다음 단계로
  job = await api.getJob();
  const { health } = await api.L.get('health');
  assert.strictEqual(health.gpa.ok, false);
  assert(/두 번 닫혀서/.test(health.gpa.msg), '두 번째에는 건너뛰었다고 알려야 해요');
  assert.strictEqual(job.cur, 'stins', '다음 단계로 넘어가야 해요');

  await listeners.removed(99999);   // 3) 상관없는 창이 닫혀도 아무 일도 없어야 해요
  assert.strictEqual((await api.getJob()).cur, 'stins');
  console.log('OK');
})().catch((e) => { console.error(e); process.exit(1); });
