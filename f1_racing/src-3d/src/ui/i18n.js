import { saves } from '../app.js';
import { $ } from './dom.js';
// One language on screen at a time. To add one: append it to LANGS, add a column to I18N and an <option> to #langPick.
export const LANGS = ['zh', 'en', 'vi'], HTML_LANG = { zh: 'zh-Hant', en: 'en', vi: 'vi' };
export const I18N = {   // key: [中文, English, Tiếng Việt]
  tagline: ['第一人稱 3D 賽車模擬', 'First-person 3D racing sim', 'Mô phỏng đua xe 3D góc nhìn thứ nhất'],
  paused: ['暫停', 'Paused', 'Tạm dừng'],
  breather: ['休息一下', 'Take a breather', 'Nghỉ một chút nhé'],
  btnReset: ['↺ 回起點', '↺ Reset', '↺ Về\u00a0vạch'],
  btnExport: ['📊 匯出數據', '📊 Export', '📊 Xuất'],
  btnView: ['🎥 視角', '🎥 View', '🎥 Góc\u00a0nhìn'],
  btnPause: ['⏸ 暫停', '⏸ Pause', '⏸ Dừng'],
  padTyre: ['輪胎', 'TYRE', 'LỐP'],
  padHand: ['手煞', 'HAND', 'Phanh tay'],
  controls: ['🎮 操作說明', '🎮 Controls', '🎮 Điều khiển'],
  kGas: ['油門', 'Throttle', 'Ga'],
  kBrake: ['煞車', 'Brake', 'Phanh'],
  kSteer: ['轉向', 'Steer', 'Lái'],
  kHand: ['手煞車', 'Handbrake', 'Phanh tay'],
  kErs: ['ERS 加速', 'ERS boost', 'Tăng tốc ERS'],
  kDrs: ['DRS 減阻', 'DRS', 'DRS giảm cản'],
  kTyre: ['選進站輪胎', 'Pit tyre', 'Chọn lốp thay'],
  kView: ['切換視角', 'Change view', 'Đổi góc nhìn'],
  kReset: ['重新開始', 'Restart', 'Chạy lại'],
  kPause: ['暫停', 'Pause', 'Tạm dừng'],
  pitTip: ['🔧 在維修區停妥就會換胎', '🔧 Stop in the pit box for new tyres', '🔧 Dừng đúng ô pit để thay lốp'],
  science: ['📖 賽車的科學', '📖 The Science', '📖 Khoa học đua xe'],
  making: ['🛠️ 開發歷程', '🛠️ The Making Of', '🛠️ Quá trình phát triển'],
  mode: ['模式', 'MODE', 'CHẾ ĐỘ'],
  single: ['單場', 'Single Race', 'Đua đơn'],
  champ: ['錦標賽', 'Championship', 'Giải vô địch'],
  rivals: ['對手', 'RIVALS', 'ĐỐI THỦ'],
  level: ['難度', 'LEVEL', 'ĐỘ KHÓ'],
  easy: ['容易', 'Easy', 'Dễ'],
  hard: ['困難', 'Hard', 'Khó'],
  quali: ['排位賽', 'QUALIFYING', 'PHÂN HẠNG'],
  on: ['開', 'On', 'Bật'],
  off: ['關', 'Off', 'Tắt'],
  goQuali: ['🏁 開始排位', '🏁 Qualify', '🏁 Chạy phân hạng'],
  goRace: ['▶ 開始', '▶ Drive', '▶ Bắt đầu'],
  goChamp: ['🏆 開始錦標賽', '🏆 Start Championship', '🏆 Bắt đầu giải'],
  goOn: ['▶ 繼續錦標賽 {0}', '▶ Continue: Round {0}', '▶ Tiếp tục: Chặng {0}'],
  resume: ['▶ 繼續', '▶ Resume', '▶ Tiếp tục'],
  round: ['第 {0} 站', 'Round {0}', 'Chặng {0}'],
  newSeason: ['🆕 新賽季', '🆕 New Season', '🆕 Mùa giải mới'],
  ready: ['準備', 'GET READY', 'CHUẨN BỊ'],
  finish: ['🏁 完賽', '🏁 FINISH', '🏁 VỀ ĐÍCH'],
  laps: ['{0} 圈', '{0} laps', '{0} vòng'],
  you: ['你', 'YOU', 'BẠN'],
  bestLap: ['最佳單圈 {0}', 'BEST LAP {0}', 'VÒNG NHANH NHẤT {0}'],
  again: ['按 R 再比一場', 'Press R to race again', 'Nhấn R để đua lại'],
  roundDone: ['🏁 完賽 第 {0} 站', '🏁 FINISH · Round {0}', '🏁 VỀ ĐÍCH · Chặng {0}'],
  roundPts: ['本站積分', 'points this round', 'điểm chặng này'],
  table: ['🏆 錦標賽積分榜', '🏆 CHAMPIONSHIP', '🏆 BẢNG ĐIỂM GIẢI'],
  pts: ['{0} 分', '{0} pts', '{0} điểm'],
  toChampion: ['按 Enter 看賽季冠軍', 'Press Enter for the champion', 'Nhấn Enter để xem nhà vô địch'],
  toNext: ['按 Enter 下一站', 'Press Enter for the next round', 'Nhấn Enter sang chặng tiếp'],
  champion: ['🏆 賽季冠軍', '🏆 CHAMPION', '🏆 NHÀ VÔ ĐỊCH'],
  season: ['{0} 站賽季', '{0}-round season', 'mùa giải {0} chặng'],
  toMenu: ['按 Enter 回主選單', 'Press Enter for the menu', 'Nhấn Enter về menu'],
  qResult: ['⏱️ 排位結果', '⏱️ QUALIFYING', '⏱️ PHÂN HẠNG'],
  grid: ['起跑順位', 'starting grid', 'thứ tự xuất phát'],
  noTime: ['無時間', 'no time', 'không có'],
  toRace: ['按 Enter 開始正賽', 'Press Enter to race', 'Nhấn Enter để vào đua'],
  again_b: ['再比一場', 'Race again', 'Đua lại'],
  toChampion_b: ['看賽季冠軍', 'See the champion', 'Xem nhà vô địch'],
  toNext_b: ['下一站', 'Next round', 'Chặng tiếp'],
  toMenu_b: ['回主選單', 'Main menu', 'Về menu'],
  toRace_b: ['開始正賽', 'Start the race', 'Vào đua'],
  gear: ['檔位', 'GEAR', 'SỐ'],
  lapN: ['第 {0} 圈', 'LAP {0}', 'VÒNG {0}'],
  lapTime: ['本圈時間', 'LAP TIME', 'THỜI GIAN VÒNG'],
  fuel: ['油量', 'FUEL', 'XĂNG'],
  tyre: ['輪胎', 'TYRE', 'LỐP'],
  pitTyre: ['進站胎', 'NEXT', 'LỐP PIT'],
  qSession: ['排位賽', 'QUALI', 'PHÂN HẠNG'],
  outLap: ['出場圈', 'OUT LAP', 'VÒNG RA'],
  best: ['最佳 {0}', 'BEST {0}', 'NHANH NHẤT {0}'],
  pitLimit: ['維修道 · 限速 90', 'PIT LANE · LIMIT 90', 'LÀN PIT · TỐI ĐA 90'],
  gfx: ['⚙️ 畫質設定', '⚙️ Graphics', '⚙️ Đồ họa'],
  auto: ['自動', 'Auto', 'Tự động'],
  low: ['低', 'Low', 'Thấp'],
  mid: ['中', 'Mid', 'Vừa'],
  high: ['高', 'High', 'Cao'],
  gpu: ['顯示晶片：{0}', 'Graphics chip: {0}', 'Chip đồ họa: {0}'],
  noGpu: [' ⚠️ 瀏覽器沒有使用顯示卡，請開啟瀏覽器設定裡的「硬體加速」', ' ⚠️ The browser is not using your graphics card. Turn on hardware acceleration in its settings.', ' ⚠️ Trình duyệt không dùng card đồ họa. Hãy bật tăng tốc phần cứng trong phần cài đặt.'],
  gfxSaved: ['已儲存。重新整理頁面後套用，目前的比賽會結束。', 'Saved. Reload the page to apply it; this will end the current race.', 'Đã lưu. Tải lại trang để áp dụng; cuộc đua hiện tại sẽ kết thúc.'],
  speed: ['⏱ 測速（約 15 秒）', '⏱ Speed test (about 15 s)', '⏱ Đo tốc độ (khoảng 15 giây)'],
  noTimer: ['這個瀏覽器不提供顯示晶片計時，無法測速。', 'This browser has no graphics timer, so the speed test cannot run.', 'Trình duyệt này không hỗ trợ đo thời gian đồ họa nên không thể đo tốc độ.'],
  testing: ['測速中 {0}%，請不要切換視窗…', 'Testing {0}%, please keep this window in front…', 'Đang đo {0}%, vui lòng không chuyển cửa sổ…'],
  testDone: ['測速結果（{0}，{1}，毫秒，越小越好）', 'Speed test ({0}, {1}, milliseconds, lower is better)', 'Kết quả đo ({0}, {1}, mili giây, càng nhỏ càng tốt)'],
  testFail: ['測速失敗：{0}', 'Speed test failed: {0}', 'Đo tốc độ thất bại: {0}'],
  pAll: ['全部', 'Everything', 'Tất cả'],
  pSh: ['不畫影子', 'No shadows', 'Không bóng đổ'],
  pTree: ['不畫樹', 'No trees', 'Không cây'],
  pGrass: ['不畫草叢', 'No grass', 'Không cỏ'],
  pCar: ['不畫車', 'No cars', 'Không xe'],
  pGround: ['不畫地面', 'No ground', 'Không mặt đất'],
  pStand: ['不畫看台雜物', 'No stands or props', 'Không khán đài'],
  pSky: ['不畫天空', 'No sky', 'Không bầu trời'],
  pAA: ['不做邊緣平滑', 'No edge smoothing', 'Không khử răng cưa'],
  pHalf: ['解析度減半', 'Half resolution', 'Nửa độ phân giải'],
  pAgain: ['全部（再測）', 'Everything (again)', 'Tất cả (đo lại)'],
  'name:Apex GP': ['Apex GP', 'Apex GP', 'Apex GP'],
  'name:Spa': ['斯帕', 'Spa', 'Spa'],
  'name:Sepang': ['雪邦', 'Sepang', 'Sepang'],
  'name:Monza': ['蒙札', 'Monza', 'Monza'],
  'name:Silverstone': ['銀石', 'Silverstone', 'Silverstone'],
  'name:Monaco': ['摩納哥', 'Monaco', 'Monaco'],
  'sub:Apex GP': ['虛構練習', 'Practice', 'Tập luyện'],
  'sub:Spa': ['比利時', 'Belgium', 'Bỉ'],
  'sub:Sepang': ['馬來西亞', 'Malaysia', 'Malaysia'],
  'sub:Monza': ['義大利', 'Italy', 'Ý'],
  'sub:Silverstone': ['英國', 'Great Britain', 'Anh'],
  'sub:Monaco': ['蔚藍海岸', 'Riviera', 'Riviera'],
};
/** saved choice, else the browser's language, else English */
const readLang = () => {
  if (LANGS.includes(saves.lang)) return saves.lang;
  for (const l of navigator.languages || [navigator.language || '']) { const c = l.slice(0, 2).toLowerCase(); if (LANGS.includes(c)) return c; }
  return 'en';
};
let lang = readLang();
export const tr = (key, ...args) => I18N[key][LANGS.indexOf(lang)].replace(/\{(\d)\}/g, (m, i) => args[i]);
export const titleOf = t => I18N['name:' + t.name] ? tr('name:' + t.name) : t.name;      // `name` stays the internal key for saves and scenery
export const blurbOf = t => I18N['sub:' + t.name] ? tr('sub:' + t.name) : '';
/** write the page's fixed text in the current language */
export function applyLang() {
  document.documentElement.lang = HTML_LANG[lang]; $('#langPick').value = lang;
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = tr(el.dataset.t);
  for (const b of document.querySelectorAll('#bar button')) {                    // icon and label apart: small screens show the icon alone
    const s = tr(b.dataset.t), i = s.indexOf(' '); b.innerHTML = `<span>${s.slice(0, i)}</span><span class="lb"> ${s.slice(i + 1)}</span>`; b.title = s.slice(i + 1); b.setAttribute('aria-label', b.title);
  }
}
// Everything that shows text listens for 'langchange'; the canvas picks the new language up on its next frame.
function show(l) { if (l === lang) return; lang = l; dispatchEvent(new Event('langchange')); }
export function initLang() {
  applyLang(); addEventListener('langchange', applyLang);
  const pick = $('#langPick');
  pick.addEventListener('change', () => { saves.lang = pick.value; show(pick.value); pick.blur(); });
  pick.addEventListener('keydown', e => e.stopPropagation());                    // arrows and Enter belong to the list here, not to the car
  // The explainer pages (lang.js) store the choice under the same key: follow them, in another tab or after the Back button.
  addEventListener('storage', e => { if (e.key === saves.langKey) show(readLang()); });
  addEventListener('pageshow', e => { if (e.persisted) show(readLang()); });
}
