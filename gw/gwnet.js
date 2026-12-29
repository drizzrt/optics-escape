// 格物境 連線層（2026-12-23 第一階段）：教師端 teacher.html 與學生外殼 index.html（連線上課模式）共用。
// 單機模式（沒有房間代碼）完全不載入這個檔，也不連 Firebase。
// 正式版：Firebase Realtime Database（專案 optics-escape），資料放 gwrooms/{代碼}（舊光之學徒用 rooms/，互不影響）。
// 網址加 ?demo=1：離線示範模式（同一個瀏覽器的不同分頁，用 localStorage＋BroadcastChannel 模擬，不連網路）。
//
// gwrooms/{code}
//   teacherHash          教師密碼雜湊（開房時寫一次，之後不能改）
//   proof/{teacherHash}  教師每次寫入時一起寫的伺服器時間；規則用它確認寫入的人知道密碼
//   control              {status:'lobby'|'running'|'paused'|'ended', levels:'light1,light2,light-boss', thumbs:bool, focus:'07'|'', deathMode:'wait'|'full', createdAt, startedAt, endedAt, ts}
//   players/{seat}       學生即時狀態 {name, sid, online, lastSeen, joinedAt, where, region, timeLeft, lvWrongs, wrongs, cleared, assisted, totalTime, state, hp, pot}
//   prog/{seat}          學生進度（換平板重登同座號就接回）{sid, name, seenIntro, cmdN, cleared, bossBeaten, fragments, attempts, sages, assists, hp, hpAt, pot}（12-30 生命值）
//   cmd/{seat}           教師協助指令 {n, cmd:'hint'|'addTime'|'skip'|'heal', lv, ts}（n 遞增，學生做過的記在 prog.cmdN；heal＝回滿血，lv 固定 'hp'）
//   thumbs/{seat}        小畫面 data:image/jpeg;base64,…（< 20000 字）
//   big                  {seat, img} 放大中那位學生的清晰畫面（< 150000 字）
//   座號限 01–60（＝每房最多 60 人）。
import { firebaseConfig } from '../firebase-config.js';

export const DEMO = new URLSearchParams(location.search).get('demo') === '1';
export const NOW = { __now: 1 };
export const ROOT = 'gwrooms';
const FB_V = '10.12.2';

export async function sha256hex(str) {
  const data = new TextEncoder().encode(str);
  if (globalThis.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  // 非 https（例如區網 http）時的純 JS 版
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const l = data.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n); m.set(data); m[l] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(n - 4, l * 8); const w = new Uint32Array(64), r = (x, k) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) { const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0; }
    H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0; H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
export const teacherHash = (code, pw) => sha256hex('gewujing:' + code + ':' + pw);

// 後端：只提供路徑式的 get/set/update/on，房間邏輯寫在下面的 room 函式（兩種後端共用）
export async function getDB() { return DEMO ? demoDB() : fbDB(); }

async function fbDB() {
  const base = `https://www.gstatic.com/firebasejs/${FB_V}/`;
  const { initializeApp } = await import(base + 'firebase-app.js');
  const D = await import(base + 'firebase-database.js');
  const db = D.getDatabase(initializeApp(firebaseConfig, 'gw'));
  let offset = 0; D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { offset = s.val() || 0; });
  const R = p => D.ref(db, p), conv = v => (v === NOW ? D.serverTimestamp() : (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v));
  const convAll = o => { const u = {}; for (const k in o) u[k] = conv(o[k]); return u; };
  return {
    kind: 'firebase', staleMs: 60000, now: () => Date.now() + offset,
    async get(p) { return (await D.get(R(p))).val(); },
    set(p, v) { return D.set(R(p), conv(v)); },
    update(u) { return D.update(R('/'), convAll(u)); },
    on(p, cb) { return D.onValue(R(p), s => cb(s.val()), e => console.warn('on', p, e)); },
    onConnected(cb) { return D.onValue(R('.info/connected'), s => cb(!!s.val())); },
    presence(p, cb) {   // p＝players/{seat}：連上時 online:true、斷線時伺服器自動寫 online:false
      const hb = setInterval(() => D.update(R(p), { lastSeen: D.serverTimestamp() }).catch(() => { }), 25000);
      const un = D.onValue(R('.info/connected'), s => {
        const on = !!s.val(); cb && cb(on);
        if (on) { D.onDisconnect(R(p)).update({ online: false, lastSeen: D.serverTimestamp() }); D.update(R(p), { online: true, lastSeen: D.serverTimestamp() }).catch(() => { }); }
      });
      return () => { clearInterval(hb); un(); };
    },
  };
}

function demoDB() {
  const KEY = 'gw-demo-db', bc = 'BroadcastChannel' in window ? new BroadcastChannel('gw-demo') : null;
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const parts = p => p.split('/').filter(Boolean);
  const at = (t, p) => parts(p).reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), t);
  const put = (t, p, v) => {
    const ks = parts(p); let o = t;
    for (let i = 0; i < ks.length - 1; i++) { if (!o[ks[i]] || typeof o[ks[i]] !== 'object') o[ks[i]] = {}; o = o[ks[i]]; }
    const k = ks[ks.length - 1]; if (v === null || v === undefined) delete o[k]; else o[k] = v;
  };
  const conv = v => (v === NOW ? Date.now() : (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conv(x)])) : v));
  const subs = new Set();
  const notify = () => subs.forEach(s => s());
  if (bc) bc.onmessage = notify;
  addEventListener('storage', e => { if (e.key === KEY) notify(); });
  const commit = t => { localStorage.setItem(KEY, JSON.stringify(t)); if (bc) bc.postMessage(1); setTimeout(notify, 0); };
  const val = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  return {
    kind: 'demo', staleMs: 15000, now: () => Date.now(),
    async get(p) { return val(at(load(), p)); },
    async set(p, v) { const t = load(); put(t, p, conv(v)); commit(t); },
    async update(u) {
      const t = load();
      // 示範模式只檢查教師密碼（proof）：寫 control/cmd/刪除 時必須帶對 proof
      for (const k in u) { const m = k.match(/^gwrooms\/(\d{4})\/proof\/([0-9a-f]{64})$/); if (m && at(t, `gwrooms/${m[1]}/teacherHash`) !== m[2]) throw new Error('PERMISSION_DENIED'); }
      for (const k in u) if (!/\/proof\//.test(k)) put(t, k, conv(u[k]));
      commit(t);
    },
    on(p, cb) { let last; const run = () => { const v = val(at(load(), p)), s = JSON.stringify(v); if (s !== last) { last = s; cb(v); } }; subs.add(run); setTimeout(run, 0); return () => subs.delete(run); },
    onConnected(cb) { cb(true); return () => { }; },
    presence(p, cb) {
      cb && cb(true);
      const beat = () => { const t = load(); if (at(t, p)) { put(t, p + '/online', true); put(t, p + '/lastSeen', Date.now()); commit(t); } };
      beat(); const iv = setInterval(beat, 5000);
      const bye = () => { const t = load(); if (at(t, p)) { put(t, p + '/online', false); commit(t); } };
      addEventListener('pagehide', bye);
      return () => { clearInterval(iv); removeEventListener('pagehide', bye); };
    },
  };
}

/* ---------------- 房間操作（教師） ---------------- */
const rp = (code, p = '') => `${ROOT}/${code}${p ? '/' + p : ''}`;
const proof = (code, hash) => ({ [rp(code, 'proof/' + hash)]: NOW });

export async function createRoom(db, code, hash, levels) {
  if (await db.get(rp(code, 'control'))) return false;
  try { await db.set(rp(code, 'teacherHash'), hash); } catch (e) { return false; }   // 已存在 → 規則拒絕
  await db.update({ ...proof(code, hash), [rp(code, 'control')]: { status: 'lobby', thumbs: false, levels, focus: '', createdAt: NOW, ts: NOW } });
  return true;
}
export async function verifyTeacher(db, code, hash) {
  try { await db.update({ ...proof(code, hash), [rp(code, 'control/ts')]: NOW }); return true; } catch (e) { return false; }
}
export function setControl(db, code, hash, obj) {
  const u = { ...proof(code, hash), [rp(code, 'control/ts')]: NOW };
  for (const k in obj) u[rp(code, 'control/' + k)] = obj[k];
  return db.update(u);
}
export function sendCmd(db, code, hash, seat, n, cmd, lv) {
  return db.update({ ...proof(code, hash), [rp(code, 'cmd/' + seat)]: { n, cmd, lv, ts: NOW } });
}
export function sendCmds(db, code, hash, list) {   // 一次送給多位學生（全班回滿血）：list＝[{seat, n, cmd, lv}]
  const u = { ...proof(code, hash) };
  for (const c of list) u[rp(code, 'cmd/' + c.seat)] = { n: c.n, cmd: c.cmd, lv: c.lv, ts: NOW };
  return db.update(u);
}
export function removeSeat(db, code, hash, seat) {
  return db.update({ ...proof(code, hash), [rp(code, 'players/' + seat)]: null, [rp(code, 'prog/' + seat)]: null, [rp(code, 'thumbs/' + seat)]: null, [rp(code, 'cmd/' + seat)]: null });
}
export function clearRoom(db, code, hash, seats) {   // 規則只允許逐個座號刪除（players/prog/thumbs/cmd 底下）
  const u = { ...proof(code, hash), [rp(code, 'big')]: null,
    [rp(code, 'control/status')]: 'lobby', [rp(code, 'control/startedAt')]: null, [rp(code, 'control/endedAt')]: null, [rp(code, 'control/focus')]: '', [rp(code, 'control/ts')]: NOW };
  for (const s of seats) for (const k of ['players', 'prog', 'thumbs', 'cmd']) u[rp(code, k + '/' + s)] = null;
  return db.update(u);
}

/* ---------------- 學生 ---------------- */
export async function roomControl(db, code) { return db.get(rp(code, 'control')); }
export async function claimSeat(db, code, seat, name, sid) {
  const old = await db.get(rp(code, 'players/' + seat));
  if (old && old.name !== name) return { ok: false, why: 'name', old: old.name };
  if (old && old.sid !== sid && old.online !== false && db.now() - (old.lastSeen || 0) < db.staleMs) return { ok: false, why: 'busy' };
  try {
    await db.update({ [rp(code, 'players/' + seat)]: { ...(old || {}), name, sid, online: true, lastSeen: NOW, joinedAt: (old && old.joinedAt) || NOW } });
  } catch (e) { return { ok: false, why: 'denied', err: e.message }; }
  return { ok: true };
}
export { rp };

// 進度：外殼的 prog（fragments 是陣列）⇄ 資料庫（fragments 是 {id:序號}，Firebase 不存空物件）
export function progToNet(prog, sid, name, legacy) {   // legacy＝Firebase 規則還沒更新到 12-30 版：不送生命值欄位
  const fr = {}; (prog.fragments || []).forEach((id, i) => { fr[id] = i + 1; });
  const clean = o => { const r = {}; for (const k in o || {}) { const v = o[k]; if (v === undefined || v === null) continue; r[k] = (v && typeof v === 'object') ? clean(v) : v; } return r; };
  const o = clean({ sid, name, seenIntro: !!prog.seenIntro, cmdN: prog.cmdN || 0, cleared: prog.cleared, bossBeaten: prog.bossBeaten, fragments: fr, attempts: prog.attempts, sages: prog.sages, assists: (prog.teacher && prog.teacher.assists) || {} });
  if (legacy) { for (const k in o.attempts || {}) delete o.attempts[k].deaths; return o; }
  o.hp = Math.max(0, Math.min(100, Math.round(prog.hp ?? 100))); o.pot = Math.max(0, Math.min(5, prog.pot | 0)); if (prog.hpAt > 0) o.hpAt = prog.hpAt;
  return o;
}
export function progFromNet(n) {
  n = n || {};
  const fr = Object.entries(n.fragments || {}).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  return { v: 1, mode: 'class', team: null, cleared: n.cleared || {}, bossBeaten: n.bossBeaten || {}, fragments: fr, attempts: n.attempts || {}, seenIntro: !!n.seenIntro, sages: n.sages || {}, cmdN: n.cmdN || 0, teacher: { forcedBoss: {}, assists: n.assists || {} }, hp: n.hp ?? 100, hpAt: n.hpAt || 0, pot: n.pot || 0 };
}
