// Firebase 專案設定（Firebase 主控台 → 專案設定 → 一般 → 你的應用程式 → 網頁應用程式 → SDK 設定）
// 這些值本來就會出現在網頁原始碼裡，不是密碼；真正保護資料的是 database.rules.json 安全規則。
// 加上 ?demo=1 可用「離線示範模式」試玩（同一台電腦開不同分頁）。
export const firebaseConfig = {
  apiKey: 'AIzaSyAw0MJKuP-CiIh2Xx3X0yNFhvJpuFBW2Ro',
  authDomain: 'optics-escape.firebaseapp.com',
  databaseURL: 'https://optics-escape-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'optics-escape',
  storageBucket: 'optics-escape.firebasestorage.app',
  messagingSenderId: '912700028680',
  appId: '1:912700028680:web:fc3bd3bb43902a8ac25ebd'
};
