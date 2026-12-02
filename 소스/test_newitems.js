// 사용법: node 소스\test_newitems.js  — 새 자료·새 공지 알림이 "새로 생긴 것만, 처음엔 조용히" 동작하는지 확인해요
const assert = require('assert');
const load = require('./test_helpers.js');

const course = (items) => ({ id: '1', name: '시험과목 (001)', folder: '시험과목', mat: [{ k: '1주차', items }] });
const f = (n) => ({ n, h: 'https://x/' + n, kind: '파일' });
const data = (items, posts = []) => ({ courses: [course(items)], posts });

(async () => {
  const h = load(), { api, notes } = h;

  // 1) 처음 읽을 때는 기록만 하고 알리지 않아요
  await api.notifyNew(data([f('a.pdf'), f('b.pdf')]));
  assert.strictEqual(notes.length, 0, '처음에는 알리면 안 돼요');
  const { seenItems } = await api.L.get('seenItems');
  assert.strictEqual(Object.keys(seenItems).length, 2);

  // 2) 같은 내용이면 알리지 않아요
  await api.notifyNew(data([f('a.pdf'), f('b.pdf')]));
  assert.strictEqual(notes.length, 0);

  // 3) 새 자료 1개 + 새 공지 1개가 생기면 알림 하나로 묶어서 알려요
  await api.notifyNew(data([f('a.pdf'), f('b.pdf'), f('c.pdf')], [{ c: '시험과목', t: '기말 안내', h: 'https://x/p1' }]));
  assert.strictEqual(notes.length, 1, '알림은 한 번만 와야 해요');
  assert(/자료 1개/.test(notes[0].title) && /공지 1개/.test(notes[0].title), notes[0].title);
  assert(/c\.pdf/.test(notes[0].message) && /기말 안내/.test(notes[0].message));

  // 4) 방금 알린 것은 다음 업데이트에서 또 알리지 않아요
  await api.notifyNew(data([f('a.pdf'), f('b.pdf'), f('c.pdf')], [{ c: '시험과목', t: '기말 안내', h: 'https://x/p1' }]));
  assert.strictEqual(notes.length, 1);

  // 5) 목록에서 잠깐 빠졌다가(읽기 실패) 다시 나타난 자료는 새 자료로 세지 않아요
  await api.notifyNew(data([f('a.pdf')]));
  await api.notifyNew(data([f('a.pdf'), f('b.pdf'), f('c.pdf')], [{ c: '시험과목', t: '기말 안내', h: 'https://x/p1' }]));
  assert.strictEqual(notes.length, 1, '다시 나타난 자료로 또 알리면 안 돼요');

  // 6) 알림을 꺼 두면 알리지 않지만, 기록은 해 둬요 (켠 뒤 옛것이 한꺼번에 오지 않게)
  await api.L.set({ notifyOn: false });
  await api.notifyNew(data([f('a.pdf'), f('b.pdf'), f('c.pdf'), f('d.pdf')]));
  assert.strictEqual(notes.length, 1);
  await api.L.set({ notifyOn: true });
  await api.notifyNew(data([f('a.pdf'), f('b.pdf'), f('c.pdf'), f('d.pdf')]));
  assert.strictEqual(notes.length, 1, '꺼 둔 동안 생긴 자료는 켠 뒤에도 알리지 않아요');

  // 7) 4개 이상이면 3개만 보여 주고 나머지는 개수로 알려요
  await api.notifyNew(data(['e', 'f', 'g', 'h', 'a.pdf', 'b.pdf', 'c.pdf', 'd.pdf'].map((n) => (n.endsWith('.pdf') ? f(n) : f(n + '.pdf')))));
  assert.strictEqual(notes.length, 2);
  assert(/…외 1개/.test(notes[1].message), notes[1].message);
  assert(!/h\.pdf/.test(notes[1].message.split('…외')[0]), '4번째 자료 이름은 보여 주지 않아요');

  console.log('OK');
})().catch((e) => { console.error(e); process.exit(1); });
