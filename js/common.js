// 共用小工具：格式化、排名、CSV、SHA-256
export const $ = id => document.getElementById(id);
export const LEVEL_NAMES = ['', '地下暗房', '鏡子迴廊', '水族箱', '海市蜃樓實驗室', '鎖孔暗房', '彩虹門', '稜鏡工坊'];
export const LEVELS = 7;                       // 現有關卡總數（新增關卡時改這裡＋LEVEL_NAMES）
// 老師勾選的關卡（control.levels，例如 "1356"）；沒設定＝全部
export function levelList(control) {
  const raw = String((control && control.levels) || '');
  const l = [...new Set(raw.split('').map(Number).filter(n => n >= 1 && n <= LEVELS))].sort((a, b) => a - b);
  return l.length ? l : Array.from({ length: LEVELS }, (_, i) => i + 1);
}

export function fmt(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
}
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const seatKey = s => String(parseInt(s, 10)).padStart(2, '0');

// Firebase 會把 {1:..,2:..} 這種數字鍵物件讀回成陣列，這裡統一轉回物件
export function normPerLevel(pl) {
  const o = {};
  if (Array.isArray(pl)) pl.forEach((v, i) => { if (v) o[i] = v; });
  else if (pl && typeof pl === 'object') Object.assign(o, pl);
  return o;
}
export function levelStat(p, n) {
  const x = normPerLevel(p && p.perLevel)[n] || {};
  return { time: +x.time || 0, wrongs: +x.wrongs || 0, hints: +x.hints || 0, retreats: +x.retreats || 0, seen: !!x.seen };
}
// 已破關數：全破＝本場關卡數，否則＝目前所在關卡在本場清單的位置（被退回會掉進度）
export function clearedCount(p, list) {
  if (!p) return 0;
  list = list || levelList();
  if (p.finishedAt) return list.length;
  const i = list.indexOf(p.level || list[0]);
  return i < 0 ? list.filter(n => n < (p.level || 1)).length : i;
}
// 排行：已破關數多者先；同關數看總用時少者先；再看座號
export function rankPlayers(players, list) {
  return Object.entries(players || {}).filter(([, p]) => p && p.name)
    .map(([seat, p]) => ({ seat, ...p, cleared: clearedCount(p, list) }))
    .sort((a, b) => b.cleared - a.cleared || (a.totalTime || 0) - (b.totalTime || 0) || (+a.seat) - (+b.seat));
}

export function toCSV(rows) {
  const q = v => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return '\uFEFF' + rows.map(r => r.map(q).join(',')).join('\r\n') + '\r\n';
}
export function resultRows(players, list) {
  list = list || levelList();
  const head = ['名次', '座號', '姓名', '已破關數', '總用時(秒)', '總用時', '總答錯', '看提示次數', '被退回次數'];
  for (const n of list) head.push(`第${n}關用時(秒)`, `第${n}關答錯`, `第${n}關看提示`, `第${n}關被退回`);
  head.push('全部破關時間');
  const rows = [head];
  rankPlayers(players, list).forEach((p, i) => {
    const r = [i + 1, p.seat, p.name, p.cleared, Math.round(p.totalTime || 0), fmt(p.totalTime), p.wrongs || 0, p.hints || 0, p.retreats || 0];
    for (const n of list) { const s = levelStat(p, n); r.push(Math.round(s.time), s.wrongs, s.hints, s.retreats); }
    r.push(p.finishedAt ? new Date(p.finishedAt).toLocaleString('zh-TW', { hour12: false }) : '');
    rows.push(r);
  });
  return rows;
}
export function download(name, text, type = 'text/csv;charset=utf-8') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

// SHA-256（有 crypto.subtle 用內建；沒有（非 https）就用下面的純 JS 版）
export async function sha256hex(str) {
  const data = new TextEncoder().encode(str);
  if (globalThis.crypto && crypto.subtle) {
    try { const b = await crypto.subtle.digest('SHA-256', data); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); } catch (e) { }
  }
  return sha256js(data);
}
function sha256js(bytes) {
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const l = bytes.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(n - 4, l * 8 >>> 0); dv.setUint32(n - 8, Math.floor(l / 0x20000000));
  const w = new Uint32Array(64), r = (x, k) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10); w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    H = H.map((x, i) => (x + [a, b, c, d, e, f, g, h][i]) | 0);
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}
export const teacherHash = (code, pw) => sha256hex('optics-escape:' + code + ':' + pw);
