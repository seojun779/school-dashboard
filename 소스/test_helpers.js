// 시험용 가짜 chrome. test_retry.js, test_stins.js 가 같이 써요.
// 확장 프로그램 코드(bg_src.js)를 읽어서, 저장소·탭·알람이 가짜인 환경에서 돌려요.
const fs = require('fs'), path = require('path');

module.exports = function load() {
  const src = fs.readFileSync(path.join(__dirname, 'bg_src.js'), 'utf8');
  const mem = (o = {}) => ({
    get: async (k) => { const r = {}; (Array.isArray(k) ? k : [k]).forEach((x) => { if (x in o) r[x] = JSON.parse(JSON.stringify(o[x])); }); return r; },
    set: async (v) => { Object.assign(o, JSON.parse(JSON.stringify(v))); },
    remove: async (k) => { delete o[k]; },
  });
  const listeners = {}, created = [], removed = [], notes = [], calls = { script: 0 };
  const ev = (name) => ({ addListener: (fn) => { listeners[name] = fn; } });
  let nextId = 100;
  const state = { scripts: [] };   // 시험이 executeScript 가 돌려줄 값을 차례로 넣어요
  const chrome = new Proxy({
    storage: { session: mem(), local: mem() },
    tabs: {
      onUpdated: ev('updated'), onRemoved: ev('removed'),
      create: async (o) => { const t = { id: nextId++, url: o.url }; created.push(t); return t; },
      remove: async (id) => { removed.push(id); },
      update: async () => { },
      sendMessage: () => Promise.resolve(),
    },
    scripting: { executeScript: async () => { calls.script++; return state.scripts.length > 1 ? state.scripts.shift() : state.scripts[0]; } },
    windows: { update: async () => { } },
    alarms: { onAlarm: ev('alarm'), get: async () => null, create: async () => { }, clear: async () => { } },
    runtime: { onConnect: ev('connect'), onMessage: ev('message'), getManifest: () => ({ version: 'test' }) },
    notifications: { onClicked: ev('notif'), create: async (id, o) => { notes.push(Object.assign({ id }, o)); } },
  }, { get: (t, p) => (p in t ? t[p] : new Proxy(function () { }, { get: () => ev('x'), apply: () => Promise.resolve() })) });
  // setTimeout 을 바로 실행으로 바꿔서 기다리는 시간을 없애요
  const api = new Function('chrome', 'setTimeout', src + '; return { getJob, setJob, L, S, newItems, notifyNew };')(chrome, (fn) => { fn(); return 0; });
  return { api, chrome, listeners, created, removed, notes, calls, state };
};
