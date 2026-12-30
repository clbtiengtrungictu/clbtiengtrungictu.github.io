// Màn LED thật: nhận check-in từ lễ tân qua Supabase Realtime. Chỉ đọc, không cần đăng nhập.
(() => {
'use strict';
const CHH = window.CAU_HINH || {};
const KHO = 'https://tbmauxgqwnqffuoqpclm.supabase.co/storage/v1/object/public/su-kien/';
const NEN_MA = { 'le-hoi-do': 0, 'rong-vang': 1, 'tranh-cuon': 2 };
const THU = { vip: 0, trai: 1, phai: 2 };
const sb = window.supabase.createClient(CHH.SUPABASE_URL, CHH.SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const den = document.getElementById('den');
let ketNoi = false, choCauTruc = false, henTai = 0, nhac = null, giam = false;

const sapXep = a => a.sort((x, y) => THU[x.vi_tri] - THU[y.vi_tri] || x.thu_tu - y.thu_tu || x.ten.localeCompare(y.ten));
const idCuaDa = () => new Set(Object.keys(C.state.da).map(i => (window.__DS || [])[i]?.id).filter(Boolean));
const chiSo = id => (window.__DS || []).findIndex(k => k.id === id);
const ban = () => C.ban || (C.hang || []).length > 0;

// Cho khách lên màn: dùng đúng đường đi của bản demo (thẻ bay ra, lời chào, bay về ô)
function chao(i, lai) {
  const v = C.renderVals().khach[i]; if (!v) return;
  window.__EP = !!lai; try { v.chon(); } finally { window.__EP = false; }
  baoTT();
}

// ---------- Danh sách khách ----------
async function tai(lanDau) {
  const { data, error } = await sb.from('ck_khach').select('id,ten,nhom,don_vi,ten_chay,vi_tri,thu_tu,logo,logo_nen,den_luc,nhac,nhac_tu,giay');
  if (error) throw error;
  sapXep(data);
  const cu = window.__DS || [];
  const doiCauTruc = data.map(k => k.id).join() !== cu.map(k => k.id).join();
  if (doiCauTruc) {
    if (!lanDau && ban()) { choCauTruc = true; return; }
    const daId = idCuaDa(), da = {};
    data.forEach((k, i) => { if (daId.has(k.id) || (lanDau && k.den_luc)) da[i] = 1; });
    window.__DS = data;
    window.__NV = data.filter(k => k.vi_tri === 'vip').length;
    window.__NT = data.filter(k => k.vi_tri === 'trai').length;
    C.state.da = da; choCauTruc = false;
  } else data.forEach((k, i) => Object.assign(cu[i], k));
  // Đối chiếu: ai bị hoàn tác thì bỏ khỏi ô; ai đến lúc màn đang rớt mạng thì chào bù theo thứ tự giờ đến
  const da = { ...C.state.da }; let doi = false;
  window.__DS.forEach((k, i) => {
    if (!k.den_luc && da[i]) { delete da[i]; doi = true; }
    if (!k.den_luc && C.hang) C.hang = C.hang.filter(h => h.i !== i);
  });
  if (doi) C.setState({ da, q: (C.hang || []).length }); else ve();
  if (!lanDau) window.__DS.map((k, i) => [k, i]).filter(([k, i]) => k.den_luc && !C.state.da[i] && C.dang !== i)
    .sort((a, b) => a[0].den_luc.localeCompare(b[0].den_luc)).forEach(([, i]) => chao(i));
  baoTT();
}
const taiSau = () => { clearTimeout(henTai); henTai = setTimeout(() => tai(false).catch(() => {}), 300); };

// ---------- Nội dung và ngôn ngữ màn chương trình ----------
const anhHop = u => (typeof u === 'string' && u.startsWith(KHO)) ? u : '';
const khung = document.getElementById('khung');
let ngonNgu = 'vi', henDoi = 0, khoaVe = 0, henVe = 0, khoaDoi = '';
function doiSang(l, hieuUng) {
  if (l === ngonNgu && khung.classList.contains('zh') === (l === 'zh')) return;
  ngonNgu = l;
  if (hieuUng) { khung.classList.remove('doi'); void khung.offsetWidth; khung.classList.add('doi'); khoaVe = Date.now() + 1700; setTimeout(() => khung.classList.remove('doi'), 1750); }
  khung.classList.toggle('zh', l === 'zh');
  if (typeof baoTT === 'function') baoTT();
}
function datNgonNgu(c) {
  const l = c.ngon_ngu === 'zh' ? 'zh' : 'vi', giay = Math.max(3, Math.min(120, c.doi_giay || 8));
  const khoa = l + '|' + !!c.tu_doi + '|' + giay;
  if (khoa === khoaDoi) return; khoaDoi = khoa;
  doiSang(l, true);
  clearInterval(henDoi);
  if (c.tu_doi) henDoi = setInterval(() => doiSang(ngonNgu === 'zh' ? 'vi' : 'zh', true), giay * 1000);
}
// Trong lúc chuyển ngôn ngữ, hoãn vẽ lại phần tĩnh để hiệu ứng không bị cắt ngang (không ảnh hưởng lời chào)
{ const _ve = window.ve; window.ve = function () { const con = khoaVe - Date.now(); if (con > 0 && !C.ban) { clearTimeout(henVe); henVe = setTimeout(window.ve, con + 20); return; } return _ve.apply(this, arguments); }; }

// ---------- Cài đặt ----------
function gioVN(t) { return new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' }); }
function apCaiDat(c) {
  if (!c) return;
  window.__CD = c;
  window.__VIPFX = c.vip_hieu_ung;
  window.__MOC = Date.parse(c.bat_dau) || undefined;
  window.__GIO = c.bat_dau ? gioVN(c.bat_dau) : '18:00';
  const url = typeof c.nen === 'string' && c.nen.startsWith(KHO) ? c.nen : '';
  window.__NENURL = url;
  const tamCu = window.__TAM; window.__TAM = !!c.tam_dung;
  C.props.giay = c.giay || 12;
  window.__ND = { dau1: c.dau_1, dau2: c.dau_2, logo1: anhHop(c.logo_1), logo2: anhHop(c.logo_2), logo3: anhHop(c.logo_3),
    v1: c.ct_1_vi, v2: c.ct_2_vi, v3: c.ct_3_vi, z1: c.ct_1_zh, z2: c.ct_2_zh, z3: c.ct_3_zh, kh: c.khau_hieu };
  const dsLogo = (x, n) => (Array.isArray(x) ? x : []).slice(0, n);
  window.__LOGO_THEM = dsLogo(c.logo_them, 4).map(anhHop).filter(Boolean);
  window.__TT_TRAI = dsLogo(c.tai_tro_trai, 3).filter(t => t && anhHop(t.logo)).map(t => ({ logo: t.logo, ten: String(t.ten || '') }));
  window.__TD_TRAI = String(c.tieu_de_trai || ''); window.__TD_PHAI = String(c.tieu_de_phai || '');
  window.__TT_PHAI = dsLogo(c.tai_tro_phai, 3).filter(t => t && anhHop(t.logo)).map(t => ({ logo: t.logo, ten: String(t.ten || '') }));
  datNgonNgu(c);
  const u = { dv: c.chay_dv, am: c.am, demBat: c.dem_bat, nen: url ? 2 : (NEN_MA[c.nen] ?? 2) };
  if (c.hien_ds !== C.state.ds) { clearTimeout(C.hen); u.ds = c.hien_ds; u.tam = false; }
  C.setState(u);
  if (tamCu && !window.__TAM && !C.ban) C.tiep();
  datNhac(c);
}
async function taiCaiDat() { const { data, error } = await sb.from('ck_cai_dat').select('*').eq('id', 1).single(); if (error) throw error; apCaiDat(data); }

// ---------- Nhạc nền ----------
const canPhatNen = () => !!(nhac && window.__daBam && window.__CD?.nhac_bat && window.__CD?.nhac);
// Kiểm tra mỗi 5 giây: nhạc nền đang bật mà bị dừng thì phát lại
setInterval(() => { if (canPhatNen() && nhac.paused) nhac.play().catch(() => {}); }, 5000);
function datNhac(c) {
  const src = c.nhac && c.nhac.startsWith(KHO) ? c.nhac : '';
  if (!src || !c.nhac_bat) { if (nhac) { nhac.pause(); } return; }
  if (!nhac) {
    nhac = new Audio(); nhac.loop = true; nhac.preload = 'auto';
    // Dự phòng: hết bài thì tự phát lại từ đầu, lỗi tải thì thử lại sau 3 giây
    nhac.addEventListener('ended', () => { if (canPhatNen()) { nhac.currentTime = 0; nhac.play().catch(() => {}); } });
    nhac.addEventListener('error', () => setTimeout(() => { if (canPhatNen()) { const u = nhac.src; nhac.src = u; nhac.play().catch(() => {}); } }, 3000));
  }
  if (nhac.src !== src) nhac.src = src;
  amLuong();
  if (window.__daBam && nhac.paused) nhac.play().catch(() => {});
}
function amLuong() {
  if (!nhac || !window.__CD) return;
  const goc = (window.__CD.am_luong ?? 60) / 100, dich = giamManh ? 0 : giam && window.__CD.tu_giam !== false ? goc * 0.25 : goc;
  const bd = nhac.volume, t0 = performance.now();
  const b = now => { const u = Math.min(1, (now - t0) / 600); nhac.volume = Math.max(0, Math.min(1, bd + (dich - bd) * u)); if (u < 1) requestAnimationFrame(b); };
  requestAnimationFrame(b);
}
function datGiam(v) { if (giam === v) return; giam = v; amLuong(); }

// ---------- Nhạc chào riêng của từng khách ----------
// Phát sau tiếng ding dong khi lời chào hiện ra, to dần lên, nhỏ dần khi lời chào tắt; dài đúng bằng thời gian giữ lời chào.
const NHAC_KHACH = new Map();
let giamManh = false, dangPhat = null;
function napNhac(url) {
  if (!url || !url.startsWith(KHO)) return null;
  let a = NHAC_KHACH.get(url);
  if (!a) { a = new Audio(); a.preload = 'auto'; a.src = url; NHAC_KHACH.set(url, a); }
  return a;
}
function lamMo(a, tu, den, ms, xong) {
  clearInterval(a._mo); const t0 = Date.now();
  a._mo = setInterval(() => { const u = Math.min(1, (Date.now() - t0) / ms), x = u * u * (3 - 2 * u); a.volume = Math.max(0, Math.min(1, tu + (den - tu) * x)); if (u >= 1) { clearInterval(a._mo); if (xong) xong(); } }, 30);
}
function datGiamManh(v) { if (giamManh === v) return; giamManh = v; amLuong(); }
function dungNhacKhach(nhanh) {
  const p = dangPhat; if (!p) return; dangPhat = null;
  p.hen.forEach(clearTimeout);
  lamMo(p.a, p.a.volume, 0, nhanh ? 350 : 1500, () => p.a.pause());
  setTimeout(() => { if (!dangPhat) datGiamManh(false); }, nhanh ? 0 : 900);
}
// Thời gian giữ lời chào: khách có cài riêng thì theo đúng số đó; không thì theo cài đặt chung (VIP thêm 3 giây,
// khách thường được rút còn 6 giây khi có từ 2 khách trở lên đang chờ)
function giayChao(i) {
  const k = (window.__DS || [])[i];
  if (k && k.giay) return k.giay;
  const vip = i < (window.__NV ?? 4) && window.__VIPFX !== false;
  let g = C.props.giay ?? 12; if (vip) g += 3; else if ((C.hang || []).length >= 2) g = Math.min(g, 6);
  return g;
}
window.__GIAY = giayChao;
function phatNhacKhach(i) {
  dungNhacKhach(true);
  const k = (window.__DS || [])[i], cd = window.__CD || {};
  if (!k || cd.nhac_khach_bat === false || !window.__daBam) return;
  const a = napNhac(k.nhac); if (!a) return;
  const am = (cd.am_luong_khach ?? 80) / 100, giu = giayChao(i) * 1000;
  const p = { a, hen: [] }; dangPhat = p;
  // 2 giây đầu là tiếng ding dong và thẻ bay ra; lời chào bắt đầu tắt ở mốc 2,5 giây + thời gian giữ
  p.hen.push(setTimeout(() => {
    if (dangPhat !== p) return;
    clearInterval(a._mo); a.volume = 0;
    try { a.currentTime = k.nhac_tu || 0; } catch {}
    datGiamManh(true);
    a.play().then(() => { if (dangPhat === p) lamMo(a, 0, am, 900); }).catch(() => {});
  }, 2000));
  p.hen.push(setTimeout(() => { if (dangPhat === p) dungNhacKhach(false); }, 2500 + giu));
}

// Móc vào vòng chào của bản demo để giảm nhạc và báo trạng thái
let huyHieuUng = null;
function hieuUng(i) {
  if (huyHieuUng) { huyHieuUng(); huyHieuUng = null; }
  if (!window.AmThanh || !window.__daBam || (window.__CD || {}).hieu_ung_am === false) return;
  const vip = i < (window.__NV ?? 4) && window.__VIPFX !== false;
  huyHieuUng = AmThanh.chuoi(giayChao(i), vip);
}
const _bat = C.batDau.bind(C); C.batDau = (i, gg) => { datGiam(true); _bat(i, gg); hieuUng(i); phatNhacKhach(i); baoTT(); };
const _tiep = C.tiep.bind(C);
C.tiep = () => {
  if (window.__LUC_DAI_THU && window.__LUC_DAI_THU()) return;
  _tiep(); baoTT();
  setTimeout(() => { if (!C.ban && !(C.hang || []).length) { datGiam(false); if (choCauTruc) tai(false).catch(() => {}); } }, 900);
};
const _vao = C.vao.bind(C); C.vao = (i, gg) => { napNhac((window.__DS || [])[i]?.nhac); _vao(i, gg); baoTT(); };

// ---------- Lệnh từ trang quản trị và lễ tân ----------
function boQua() {
  if (!C.ban) return;
  dungNhacKhach(true);
  if (huyHieuUng) { huyHieuUng(); huyHieuUng = null; }
  cancelAnimationFrame(C.raf);
  ['toi', 'may', 'chao', 'anh', 'bien'].forEach(k => { if (C[k]) C[k].style.opacity = 0; });
  if (C.bay) C.bay.style.visibility = 'hidden';
  if (C.tuong) C.tuong.style.filter = '';
  if (C.cv) C.cv.getContext('2d').clearRect(0, 0, 1920, 1080);
  C.bui = [];
  const i = C.dang; C.ban = false;
  if (i != null) C.setState({ da: { ...C.state.da, [i]: 1 }, tam: !C.state.ds });
  C.hetGio(); C.tiep();
}
function lenh(l) {
  if (!l) return;
  const i = l.khach_id ? chiSo(l.khach_id) : -1;
  switch (l.loai) {
    case 'vao':
      if (i < 0) { taiSau(); return; }
      window.__DS[i].den_luc = window.__DS[i].den_luc || l.luc; chao(i); break;
    case 'chao_lai': if (i >= 0) chao(i, true); break;
    case 'huy': taiSau(); break;
    case 'bo_qua': if (window.__LUC_DAI_DANG) window.__LUC_DAI_XONG(); else boQua(); break;
    case 'hien_ten': clearTimeout(C.hen); C.setState({ ds: false, tam: false }); break;
    case 'hien_ds': clearTimeout(C.hen); C.setState({ tam: true }); if (!C.state.ds) C.hen = setTimeout(() => C.setState({ tam: false }), 15000); break;
    case 'len_dau': if (C.hang && i >= 0) { const k = C.hang.findIndex(h => h.i === i); if (k > 0) C.hang.unshift(C.hang.splice(k, 1)[0]); } break;
    case 'bo_hang': if (C.hang && i >= 0) { C.hang = C.hang.filter(h => h.i !== i); C.setState({ da: { ...C.state.da, [i]: 1 }, q: C.hang.length }); } break;
  }
  baoTT();
}

// ---------- Báo trạng thái cho trang quản trị ----------
let kenhTT = null, henTT = 0;
function baoTT() {
  clearTimeout(henTT);
  henTT = setTimeout(() => {
    if (!kenhTT) return;
    const ds = window.__DS || [];
    kenhTT.send({ type: 'broadcast', event: 'tt', payload: {
      dang: C.ban && C.dang != null ? ds[C.dang]?.id : null,
      hang: (C.hang || []).map(h => ds[h.i]?.id).filter(Boolean),
      ket_noi: ketNoi, da_bam: !!window.__daBam, nn: typeof ngonNgu === 'string' ? ngonNgu : 'vi', luc: Date.now()
    } }).catch(() => {});
  }, 150);
}

window.__LD = { datGiam: v => datGiam(v), baoTT: () => baoTT() };
function datKetNoi(v) { ketNoi = v; den.classList.toggle('mat', !v); baoTT(); }

// ---------- Khởi động ----------
(async () => {
  try { await Promise.all([tai(true), taiCaiDat()]); datKetNoi(true); }
  catch { datKetNoi(false); }
  let daMat = false;
  sb.channel('ck-led')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ck_luot' }, p => lenh(p.new))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ck_khach' }, taiSau)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ck_cai_dat' }, p => apCaiDat(p.new))
    .subscribe(st => {
      if (st === 'SUBSCRIBED') { datKetNoi(true); if (daMat) { daMat = false; taiCaiDat().catch(() => {}); tai(false).catch(() => {}); } }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') { daMat = true; datKetNoi(false); }
    });
  kenhTT = sb.channel('ck-led-tt', { config: { broadcast: { self: false } } });
  kenhTT.on('broadcast', { event: 'hoi' }, () => baoTT()).subscribe(st => { if (st === 'SUBSCRIBED') baoTT(); });
  setInterval(baoTT, 10000);
  // Dự phòng khi Realtime trục trặc: 20 giây đối chiếu lại một lần
  setInterval(() => {
    Promise.all([tai(false), taiCaiDat()]).then(() => { if (!ketNoi && !daMat) datKetNoi(true); }).catch(() => datKetNoi(false));
  }, 20000);
  addEventListener('online', () => { tai(false).catch(() => {}); taiCaiDat().catch(() => {}); });
})();

// Màn chạm để bắt đầu: trình duyệt chỉ cho phát âm thanh sau một lần bấm
const cham = document.getElementById('cham');
function batDau() {
  window.__daBam = true; cham.remove();
  try { const A = C.ac || (C.ac = new (window.AudioContext || window.webkitAudioContext)()); A.resume(); } catch {}
  const r = document.documentElement.requestFullscreen; if (r) r.call(document.documentElement).catch(() => {});
  if (nhac && window.__CD?.nhac_bat) nhac.play().catch(() => {});
  giuSang(); baoTT();
}
cham.addEventListener('click', batDau);
cham.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') batDau(); });
addEventListener('keydown', e => { if (e.key === 'f' || e.key === 'F') { const r = document.documentElement.requestFullscreen; if (r) r.call(document.documentElement).catch(() => {}); } });
// Giữ màn hình không tắt, ẩn con trỏ khi đứng yên
let khoa = null;
async function giuSang() { try { khoa = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && window.__daBam) giuSang(); });
let henChuot = 0;
addEventListener('mousemove', () => { document.body.classList.remove('an-chuot'); clearTimeout(henChuot); henChuot = setTimeout(() => document.body.classList.add('an-chuot'), 2500); });
})();

// Bảng "Đơn vị đã check-in": tự cuộn lên liên tục, lặp vòng khi danh sách dài hơn khung.
// Vị trí tính theo đồng hồ nên #A vẽ lại cũng không bị giật về đầu.
(function cuonBang() {
  const TOC_DO = 26; // px mỗi giây
  function buoc(now) {
    const vp = document.querySelector('.bang-ci .bang-vp');
    if (vp) {
      const ds = vp.querySelector('.bang-ds'), sao = vp.querySelector('.bang-ds.ban-sao'), cuon = vp.querySelector('.bang-cuon');
      if (ds && sao && cuon) {
        const h = ds.offsetHeight, can = h > vp.clientHeight + 2;
        sao.style.display = can ? '' : 'none';
        cuon.style.transform = can ? 'translateY(' + (-((now / 1000 * TOC_DO) % h)).toFixed(1) + 'px)' : '';
      }
    }
    requestAnimationFrame(buoc);
  }
  requestAnimationFrame(buoc);
})();

// Lumi trên bảng check-in: chui lên từ mép bảng, thụt ra thụt vào, đứng vẫy cờ rồi lặn xuống.
// Mỗi lượt đổi chỗ: trái → giữa → phải. Tính theo đồng hồ nên bảng vẽ lại cũng không bị giật.
(function lumiChuyenDong() {
  const CHU_KY = 13, VI_TRI = [34, 109, 184], AN = 112;
  const ra = x => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2); // bật lên hơi quá rồi về
  const vao = x => x * x * x;
  function buoc() {
    const l = document.querySelector('.bang-ci .lumi'), co = l && l.querySelector('.lumi-co');
    if (l && co) {
      const t = Date.now() / 1000, luot = Math.floor(t / CHU_KY), u = t - luot * CHU_KY;
      const x = VI_TRI[luot % 3];
      let y = AN, nghieng = 0, goc = 0;
      if (u < 0.7) { y = AN * (1 - ra(u / 0.7)); nghieng = 6 * Math.sin(u / 0.7 * Math.PI); }
      else if (u < 3.9) { const v = (u - 0.7) / 3.2; y = 58 * Math.pow(Math.abs(Math.sin(v * Math.PI * 3)), 1.6); nghieng = 3 * Math.sin(v * Math.PI * 6); }
      else if (u < 9) {
        const v = u - 3.9, bien = Math.min(1, v / 0.4, (5.1 - v) / 0.4);
        y = 0; goc = 12 * bien * Math.sin(v * Math.PI * 2 * 2.1); nghieng = 2.5 * bien * Math.sin(v * Math.PI * 2.1);
      }
      else if (u < 9.7) y = AN * vao((u - 9) / 0.7);
      l.style.transform = 'translate(' + x + 'px,' + y.toFixed(1) + 'px) rotate(' + nghieng.toFixed(2) + 'deg)';
      co.style.transform = 'rotate(' + goc.toFixed(2) + 'deg)';
    }
    requestAnimationFrame(buoc);
  }
  requestAnimationFrame(buoc);
})();


// ---------- "Lục Đại Gia Tộc": đủ 6 CLB tiếng Trung (ICTU là chủ nhà) thì chào chung một lần ----------
(function lucDaiGiaToc() {
  const THU_TU = [
    { ma: 'ICHI', khop: /quoc te|ichi/, anh: 'anh/tt-khoaqt.jpg' },
    { ma: 'TUEBA', khop: /kinh te|tueba/, anh: 'anh/tt-tueba.jpg' },
    { ma: 'ICTU', chuNha: true, anh: 'anh/logo-clb.png' },
    { ma: 'TNUS', khop: /khoa hoc|tnus/, anh: 'anh/tt-tnus.jpg' },
    { ma: 'SFL', khop: /ngoai ngu|sfl|3c/, anh: 'anh/hanngu-3c.jpg' },
    { ma: 'TNUT', khop: /ky thuat cong nghiep|tnut|\bhj\b/, anh: 'anh/tt-hj-tnut.jpg' },
  ];
  const GIU = 14000, KHOA = 'ck-luc-dai-da';
  const bo = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
  // Tìm khách ứng với từng CLB: phải là CLB tiếng Trung / Hán ngữ, khớp tên trường
  function tim() {
    const ds = window.__DS || [];
    return THU_TU.map(c => {
      if (c.chuNha) return { c, i: -1 };
      const i = ds.findIndex(k => { const t = bo([k.ten, k.don_vi, k.ten_chay].join(' '));
        return /\b(clb|cau lac bo|club)\b/.test(t) && /tieng trung|han ngu|chinese/.test(t) && c.khop.test(t); });
      return { c, i };
    });
  }
  const daDu = ds => ds.every(x => x.c.chuNha || (x.i >= 0 && C.state.da[x.i]));
  const kyHieu = ds => ds.filter(x => x.i >= 0).map(x => (window.__DS[x.i] || {}).id).join(',');
  const daChao = k => { try { return localStorage.getItem(KHOA) === k; } catch { return false; } };
  const ghi = k => { try { k ? localStorage.setItem(KHOA, k) : localStorage.removeItem(KHOA); } catch {} };

  const san = document.querySelector('#khung > div');
  const lop = document.createElement('div'); lop.id = 'lucDai'; lop.setAttribute('aria-live', 'polite'); san.appendChild(lop);
  let hen = [], huyAm = null;

  function ve(ds) {
    lop.innerHTML = '<div class="ld-nen"></div><div class="ld-quet"></div>' +
      '<div class="ld-noi"><div class="ld-zh">六大家族 · 齐聚一堂</div><div class="ld-tt">LỤC ĐẠI GIA TỘC</div>' +
      '<div class="ld-hang">' + ds.map((x, n) => { const k = (window.__DS || [])[x.i] || {};
        const src = (!x.c.chuNha && k.logo) || x.c.anh, nen = (!x.c.chuNha && k.logo_nen) || '#fff';
        return '<figure class="ld-o" style="--n:' + n + '"><div class="ld-tron" style="background:' + nen + '"><img src="' + src + '" alt=""></div><figcaption>' + x.c.ma + '</figcaption></figure>'; }).join('') +
      '</div><div class="ld-co">ĐÃ CÓ MẶT</div></div>';
  }
  function xong() {
    if (!window.__LUC_DAI_DANG) return;
    hen.forEach(clearTimeout); hen = [];
    if (huyAm) { huyAm(); huyAm = null; }
    lop.classList.remove('hien');
    window.__LUC_DAI_DANG = false;
    setTimeout(() => { C.ban = false; C.tiep(); }, 900);
  }
  function chay(ds) {
    window.__LUC_DAI_DANG = true; ghi(kyHieu(ds));
    C.ban = true; C.dang = null;
    try { window.__LD.datGiam(true); ve(ds); void lop.offsetWidth; lop.classList.add('hien'); }
    catch (e) { console.error(e); window.__LUC_DAI_DANG = false; C.ban = false; return; }
    const cd = window.__CD || {};
    if (window.__daBam && cd.am !== false) { try { C.keng(true); } catch {} }
    if (window.AmThanh && window.__daBam && cd.hieu_ung_am !== false) huyAm = AmThanh.chuoi(GIU / 1000 - 2, true);
    hen.push(setTimeout(xong, GIU));
    window.__LD.baoTT();
  }
  // Gọi từ C.tiep (ngay sau lượt chào CLB cuối cùng) và định kỳ khi màn rảnh
  function thu() {
    if (window.__LUC_DAI_DANG) return true;
    if (window.__TAM || C.state.mat) return false;
    const ds = tim();
    if (!daDu(ds)) { if (ds.every(x => x.c.chuNha || x.i >= 0) && daChao(kyHieu(ds))) ghi(''); return false; }
    if (daChao(kyHieu(ds))) return false;
    chay(ds); return true;
  }
  window.__LUC_DAI_THU = thu; window.__LUC_DAI_XONG = xong;
  setInterval(() => { if (!C.ban && !(C.hang || []).length) thu(); }, 1500);
})();
