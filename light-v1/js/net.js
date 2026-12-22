// 連線層：正式版用 Firebase Realtime Database；網址加 ?demo=1 時改用「離線示範模式」
// （同一台電腦不同分頁，用 localStorage 存資料、BroadcastChannel 通知變化，不連網路）。
// 兩種後端提供同一組函式，index.html／teacher.html 不需要知道背後是哪一種。
//
// 資料結構（rooms/{code}）：
//   teacherHash          教師密碼雜湊（開房時寫一次；規則禁止任何人讀取）
//   proof/{teacherHash}  教師每次控制時一起寫入的伺服器時間戳；規則用它確認「這次寫入的人知道密碼」
//   control              {status:'lobby'|'running'|'paused'|'ended', thumbs:true|false, createdAt, startedAt, endedAt, ts}
//   players/{seat}       學生狀態（見 index.html 的 record()）
//   thumbs/{seat}        學生畫面小縮圖（data:image/jpeg;base64,…，< 20000 字）
//   big                  {seat, img} 老師點開放大的那位學生的清晰畫面（control.focus 指定座號，約每 1.5 秒一張，< 150000 字）
import { firebaseConfig } from '../firebase-config.js';

export const DEMO = new URLSearchParams(location.search).get('demo') === '1';
export const NOW = { __now: 1 };                 // 代表「伺服器時間」的記號
export const FIREBASE_VERSION = '10.12.2';
export function configured() { return !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.apiKey !== 'FILL_ME' && firebaseConfig.databaseURL && !/FILL_ME/.test(firebaseConfig.databaseURL)); }

export async function getBackend() {
  if (DEMO) return demoBackend();
  if (!configured()) throw new Error('NOT_CONFIGURED');
  return fbBackend();
}

/* ---------------- Firebase ---------------- */
async function fbBackend() {
  const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
  const { initializeApp } = await import(base + 'firebase-app.js');
  const D = await import(base + 'firebase-database.js');
  const { getDatabase, ref, set, update, get, onValue, onDisconnect, serverTimestamp, goOffline, goOnline } = D;
  const db = getDatabase(initializeApp(firebaseConfig));
  let offset = 0; onValue(ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  const R = p => ref(db, p);
  const conv = v => (v === NOW ? serverTimestamp() : v);
  const proof = (code, hash) => ({ [`rooms/${code}/proof/${hash}`]: serverTimestamp() });
  const snapVal = cb => s => cb(s.val());
  return {
    kind: 'firebase', staleMs: 45000,
    now: () => Date.now() + offset,
    async createRoom(code, hash) {
      try { await set(R(`rooms/${code}/teacherHash`), hash); } catch (e) { return false; }   // 已存在 → 規則拒絕
      await update(R('/'), { ...proof(code, hash), [`rooms/${code}/control`]: { status: 'lobby', thumbs: true, createdAt: serverTimestamp(), ts: serverTimestamp() } });
      return true;
    },
    async verifyTeacher(code, hash) {
      try { await update(R('/'), { ...proof(code, hash), [`rooms/${code}/control/ts`]: serverTimestamp() }); return true; } catch (e) { return false; }
    },
    async setControl(code, hash, obj) {
      const u = { ...proof(code, hash), [`rooms/${code}/control/ts`]: serverTimestamp() };
      for (const k in obj) u[`rooms/${code}/control/${k}`] = conv(obj[k]);
      await update(R('/'), u);
    },
    async removePlayer(code, hash, seat) {
      await update(R('/'), { ...proof(code, hash), [`rooms/${code}/players/${seat}`]: null, [`rooms/${code}/thumbs/${seat}`]: null });
    },
    async roomExists(code) { return (await get(R(`rooms/${code}/control`))).exists(); },
    async getPlayer(code, seat) { return (await get(R(`rooms/${code}/players/${seat}`))).val(); },
    async claimPlayer(code, seat, data) {
      try { await set(R(`rooms/${code}/players/${seat}`), { ...data, online: true, lastSeen: serverTimestamp() }); return true; } catch (e) { return false; }
    },
    updatePlayer(code, seat, partial) {
      const u = { lastSeen: serverTimestamp() }; for (const k in partial) u[k] = conv(partial[k]);
      return update(R(`rooms/${code}/players/${seat}`), u).catch(e => console.warn('updatePlayer', e));
    },
    setThumb(code, seat, data) { return set(R(`rooms/${code}/thumbs/${seat}`), data).catch(e => console.warn('setThumb', e)); },
    setBig(code, seat, data) { return set(R(`rooms/${code}/big`), { seat, img: data }).catch(e => console.warn('setBig', e)); },
    onBig(code, cb) { return onValue(R(`rooms/${code}/big`), snapVal(cb)); },
    presence(code, seat, cb) {
      return onValue(R('.info/connected'), s => {
        const on = !!s.val(); cb && cb(on);
        if (on) {
          onDisconnect(R(`rooms/${code}/players/${seat}`)).update({ online: false, lastSeen: serverTimestamp() });
          update(R(`rooms/${code}/players/${seat}`), { online: true, lastSeen: serverTimestamp() }).catch(() => { });
        }
      });
    },
    onConnected(cb) { return onValue(R('.info/connected'), s => cb(!!s.val())); },
    onControl(code, cb) { return onValue(R(`rooms/${code}/control`), snapVal(cb)); },
    onPlayers(code, cb) { return onValue(R(`rooms/${code}/players`), snapVal(cb)); },
    onThumbs(code, cb) { return onValue(R(`rooms/${code}/thumbs`), snapVal(cb)); },
    leave(code, seat) { return update(R(`rooms/${code}/players/${seat}`), { online: false, lastSeen: serverTimestamp() }).catch(() => { }); },
  };
}

/* ---------------- 離線示範模式 ---------------- */
function demoBackend() {
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel('optics-escape-demo') : null;
  const P = 'optics-demo:';
  const K = (code, p) => `${P}${code}:${p}`;
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const subs = new Set();
  const fire = k => subs.forEach(s => { if (k.startsWith(s.prefix)) s.run(); });
  const write = (k, v) => {
    if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v));
    if (bc) bc.postMessage({ k }); fire(k);
  };
  if (bc) bc.onmessage = e => e.data && e.data.k && fire(e.data.k);
  const now = () => Date.now();
  const conv = v => (v === NOW ? now() : v);
  const collect = prefix => {
    const o = {}; let any = false;
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(prefix)) { o[k.slice(prefix.length)] = read(k); any = true; } }
    return any ? o : null;
  };
  function sub(prefix, getter, cb) {
    let t = null; const s = { prefix, run: () => { if (t) return; t = setTimeout(() => { t = null; cb(getter()); }, 30); } };
    subs.add(s); s.run(); return () => subs.delete(s);
  }
  const hashOK = (code, hash) => read(K(code, 'teacherHash')) === hash;
  return {
    kind: 'demo', staleMs: 12000, now,
    async createRoom(code, hash) {
      if (read(K(code, 'teacherHash'))) return false;
      write(K(code, 'teacherHash'), hash);
      write(K(code, 'control'), { status: 'lobby', thumbs: true, createdAt: now(), ts: now() });
      return true;
    },
    async verifyTeacher(code, hash) { return hashOK(code, hash); },
    async setControl(code, hash, obj) {
      if (!hashOK(code, hash)) throw new Error('PERMISSION_DENIED');
      const c = read(K(code, 'control')) || {}; for (const k in obj) c[k] = conv(obj[k]); c.ts = now(); write(K(code, 'control'), c);
    },
    async removePlayer(code, hash, seat) {
      if (!hashOK(code, hash)) throw new Error('PERMISSION_DENIED');
      write(K(code, 'player:' + seat), null); write(K(code, 'thumb:' + seat), null);
    },
    async roomExists(code) { return !!read(K(code, 'control')); },
    async getPlayer(code, seat) { return read(K(code, 'player:' + seat)); },
    async claimPlayer(code, seat, data) {
      const old = read(K(code, 'player:' + seat));
      if (old && old.sid !== data.sid && old.online !== false && now() - (old.lastSeen || 0) < 12000) return false;
      write(K(code, 'player:' + seat), { ...data, online: true, lastSeen: now() }); return true;
    },
    async updatePlayer(code, seat, partial) {
      const p = read(K(code, 'player:' + seat)) || {}; for (const k in partial) p[k] = conv(partial[k]); p.lastSeen = now();
      write(K(code, 'player:' + seat), p);
    },
    async setThumb(code, seat, data) { if (typeof data === 'string' && data.length < 20000) write(K(code, 'thumb:' + seat), data); },
    async setBig(code, seat, data) { if (typeof data === 'string' && data.length < 150000) write(K(code, 'big'), { seat, img: data }); },
    onBig(code, cb) { return sub(K(code, 'big'), () => read(K(code, 'big')), cb); },
    presence(code, seat, cb) {
      cb && cb(true);
      const beat = setInterval(() => { const p = read(K(code, 'player:' + seat)); if (p) { p.online = true; p.lastSeen = now(); write(K(code, 'player:' + seat), p); } }, 4000);
      addEventListener('pagehide', () => { const p = read(K(code, 'player:' + seat)); if (p) { p.online = false; p.lastSeen = now(); write(K(code, 'player:' + seat), p); } });
      return () => clearInterval(beat);
    },
    onConnected(cb) { cb(true); return () => { }; },
    onControl(code, cb) { return sub(K(code, 'control'), () => read(K(code, 'control')), cb); },
    onPlayers(code, cb) { return sub(K(code, 'player:'), () => collect(K(code, 'player:')), cb); },
    onThumbs(code, cb) { return sub(K(code, 'thumb:'), () => collect(K(code, 'thumb:')), cb); },
    leave(code, seat) { const p = read(K(code, 'player:' + seat)); if (p) { p.online = false; write(K(code, 'player:' + seat), p); } },
  };
}
