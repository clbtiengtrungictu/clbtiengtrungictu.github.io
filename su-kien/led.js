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
  apAnhNguoi();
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
// ---------- Ảnh chân dung: cắt viền thừa rồi lấp đầy khung tròn (logo đơn vị giữ nguyên) ----------
// Là ảnh người khi: khách là người (Giảng viên, Cựu thành viên, hoặc tên bắt đầu bằng Ông/Bà/Anh/Chị/TS./ThS....)
// thì ảnh luôn lấp đầy khung (chân dung kín khung hoặc ảnh chụp nền trơn). Xử lý một lần cho mỗi ảnh, giữ trong bộ nhớ của màn LED.
const ANH_NGUOI = new Map();
const laNguoi = k => window.CK_LA_NGUOI(k);
// Ảnh đã được trang quản trị căn giữa khuôn mặt (tên file bắt đầu bằng fac3): hiện nguyên, lấp đầy khung
const daCanMat = u => /\/fac3[0-9a-f]{4}-/.test(u || '');
function xuLyAnhNguoi(url, nen) {
  return new Promise((ok, loi) => {
    const im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = () => {
      try {
        const W = im.naturalWidth, H = im.naturalHeight, c = document.createElement('canvas'); c.width = W; c.height = H;
        const x = c.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, W, H).data;
        const m = /^#([0-9a-f]{6})$/i.exec(nen || ''), n = m ? [0, 2, 4].map(j => parseInt(m[1].slice(j, j + 2), 16)) : [d[0], d[1], d[2]];
        // Vùng nội dung: bỏ các viền cùng màu nền do lúc tải lên đã đệm thêm
        let x0 = W, y0 = H, x1 = -1, y1 = -1;
        for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const p = (y * W + X) * 4;
          if (d[p + 3] > 20 && Math.abs(d[p] - n[0]) + Math.abs(d[p + 1] - n[1]) + Math.abs(d[p + 2] - n[2]) > 36) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
        if (x1 < 0) return ok(null);
        const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
        // Logo thường còn nhiều khoảng nền bên trong vùng nội dung; ảnh chụp thì gần như không có
        let nenTrong = 0;
        for (let y = y0; y <= y1; y++) for (let X = x0; X <= x1; X++) { const p = (y * W + X) * 4;
          if (d[p + 3] <= 20 || Math.abs(d[p] - n[0]) + Math.abs(d[p + 1] - n[1]) + Math.abs(d[p + 2] - n[2]) <= 36) nenTrong++; }
        const o = document.createElement('canvas'); o.width = o.height = 512; const ox = o.getContext('2d');
        let canh, sx, sy;
        if (nenTrong / (bw * bh) > 0.06) {
          // Ảnh chụp nền trơn (vd. ảnh thẻ nền trắng): khung vuông quanh người, từ đầu xuống ngang bụng, phần thiếu bù bằng màu nền
          canh = Math.max(bw * 1.15, bh * 0.72); sx = x0 + bw / 2 - canh / 2; sy = y0 - canh * 0.06;
          ox.fillStyle = 'rgb(' + n.join(',') + ')'; ox.fillRect(0, 0, 512, 512);
        } else {
          // Ảnh kín khung: cắt vuông lấp đầy, ảnh dọc thì lấy lệch lên trên để giữ khuôn mặt
          canh = Math.min(bw, bh); sx = x0 + (bw - canh) / 2; sy = y0 + (bh - canh) * 0.2;
        }
        ox.drawImage(c, sx, sy, canh, canh, 0, 0, 512, 512);
        ok(o.toDataURL('image/webp', 0.9));
      } catch (e) { loi(e); }
    };
    im.onerror = loi; im.src = url;
  });
}
window.__ANH = { xuLy: (u, n) => xuLyAnhNguoi(u, n), ds: ANH_NGUOI };
function apAnhNguoi() {
  (window.__DS || []).forEach(k => {
    k.logo_hien = ''; k.anh_nguoi = 0;
    if (!k.logo || !laNguoi(k)) return;
    if (daCanMat(k.logo)) { k.anh_nguoi = 1; return; }
    const v = ANH_NGUOI.get(k.logo);
    if (typeof v === 'string') { k.logo_hien = v; k.anh_nguoi = 1; }
    else if (v === undefined) {
      const url = k.logo; ANH_NGUOI.set(url, 0);
      xuLyAnhNguoi(url, k.logo_nen).then(r => { ANH_NGUOI.set(url, r); if (r) { apAnhNguoi(); ve(); } }).catch(() => ANH_NGUOI.set(url, null));
    }
  });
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
// ---------- Nhạc nền: nhiều bài, phát lần lượt 1 → 2 → … → bài cuối → lại bài 1 ----------
// Mỗi bài có thể đặt phát từ giây (tu) đến giây (den, bỏ trống = hết bài). Chuyển bài: bài cũ nhỏ dần, bài mới to dần.
let dsNhac = [], viTri = 0, khoaDs = '', dangChuyen = false;
const layDs = c => {
  const l = Array.isArray(c.nhac_ds) ? c.nhac_ds.filter(b => b && typeof b.url === 'string' && b.url.startsWith(KHO)) : [];
  if (!l.length && c.nhac && c.nhac.startsWith(KHO)) l.push({ url: c.nhac, tu: 0 });
  return l;
};
// Đến giờ bắt đầu sự kiện thì nhạc nền tự tắt (nhỏ dần rồi dừng); đổi giờ bắt đầu về sau thì nhạc nền phát lại
const quaGio = () => { const g = Date.parse(window.__CD?.bat_dau); return isFinite(g) && Date.now() >= g; };
const canPhatNen = () => !!(nhac && window.__daBam && window.__CD?.nhac_bat && dsNhac.length && !quaGio());
let daQuaGio = null;
setInterval(() => {
  const q = quaGio(); if (q === daQuaGio) return; daQuaGio = q;
  if (!nhac) return;
  if (q) amLuong(); else if (canPhatNen() && nhac.paused && !dangChuyen) nhac.play().then(() => amLuong()).catch(() => {});
}, 500);
// Kiểm tra mỗi 5 giây: nhạc nền đang bật mà bị dừng thì phát lại
setInterval(() => { if (canPhatNen() && nhac.paused && !dangChuyen) nhac.play().catch(() => {}); }, 5000);
function vaoBai(k) {
  if (!dsNhac.length) return;
  viTri = ((k % dsNhac.length) + dsNhac.length) % dsNhac.length;
  const b = dsNhac[viTri];
  clearInterval(nhac._mo); nhac.volume = 0;
  const batDau = () => { dangChuyen = false; try { nhac.currentTime = Math.max(0, +b.tu || 0); } catch {} if (canPhatNen()) nhac.play().then(() => amLuong()).catch(() => {}); };
  if (nhac.src !== b.url) { nhac.src = b.url; nhac.addEventListener('loadedmetadata', batDau, { once: true }); nhac.load(); } else batDau();
}
function sangBaiSau() {
  if (dangChuyen || !dsNhac.length) return;
  dangChuyen = true;
  lamMo(nhac, nhac.volume, 0, 1200, () => vaoBai(viTri + 1));
}
function datNhac(c) {
  dsNhac = layDs(c);
  if (!dsNhac.length || !c.nhac_bat) { if (nhac) nhac.pause(); khoaDs = ''; return; }
  if (!nhac) {
    nhac = new Audio(); nhac.preload = 'auto';
    nhac.addEventListener('ended', () => { if (!dangChuyen) vaoBai(viTri + 1); });
    nhac.addEventListener('timeupdate', () => { const b = dsNhac[viTri]; if (b && b.den && !nhac.paused && nhac.currentTime >= b.den - 1.2) sangBaiSau(); });
    // Lỗi tải bài nào thì 3 giây sau chuyển sang bài kế tiếp
    nhac.addEventListener('error', () => setTimeout(() => { if (canPhatNen()) { dangChuyen = false; vaoBai(viTri + 1); } }, 3000));
  }
  const khoa = JSON.stringify(dsNhac);
  if (khoa !== khoaDs) {
    khoaDs = khoa;
    const dang = dsNhac.findIndex(b => b.url === nhac.src);
    if (dang >= 0 && nhac.src) viTri = dang; else { vaoBai(0); return; }
  }
  amLuong();
  if (canPhatNen() && nhac.paused && !dangChuyen) nhac.play().catch(() => {});
}
function amLuong() {
  if (!nhac || !window.__CD) return;
  const goc = (window.__CD.am_luong ?? 60) / 100, tat = quaGio(), dich = giamManh || tat ? 0 : giam && window.__CD.tu_giam !== false ? goc * 0.25 : goc;
  const bd = nhac.volume, t0 = performance.now();
  const b = now => { const u = Math.min(1, (now - t0) / 600); nhac.volume = Math.max(0, Math.min(1, bd + (dich - bd) * u)); if (u < 1) requestAnimationFrame(b); else if (tat && quaGio()) nhac.pause(); };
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
  if (window.__DEM_NHAC && window.__DEM_NHAC()) return; // đang phát nhạc đếm ngược: không chồng nhạc riêng của khách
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
  // Đang trong khe chuẩn bị chào người kế tiếp: bỏ qua người đó luôn
  if (C.cho) { clearTimeout(C.cho); C.cho = 0; }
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
    case 'thu_ld': case 'thu_dg': if (window.__DOAN_THU) window.__DOAN_THU(l.loai === 'thu_ld' ? 'luc-dai' : 'dai-gia-dinh'); break;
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

// Nhạc nền riêng của màn Lục Đại Gia Tộc: dùng chung đường phát nhạc chào khách (nhạc nền tắt hẳn rồi trở lại)
function phatNhacLD(url, tu, giuMs) {
  dungNhacKhach(true);
  if (window.__DEM_NHAC && window.__DEM_NHAC()) return;
  const cd = window.__CD || {};
  if (!window.__daBam) return;
  const a = napNhac(url); if (!a) return;
  const am = (cd.am_luong_khach ?? 80) / 100, p = { a, hen: [] }; dangPhat = p;
  p.hen.push(setTimeout(() => {
    if (dangPhat !== p) return;
    clearInterval(a._mo); a.volume = 0;
    try { a.currentTime = tu || 0; } catch {}
    datGiamManh(true);
    a.play().then(() => { if (dangPhat === p) lamMo(a, 0, am, 1200); }).catch(() => {});
  }, 900));
  p.hen.push(setTimeout(() => { if (dangPhat === p) dungNhacKhach(false); }, Math.max(2000, giuMs - 1200)));
}
// ---------- Nhạc đếm ngược ----------
// Bài nhạc phát sao cho kết thúc khi còn 15 giây tới giờ bắt đầu; 15 giây cuối là tiếng tích tắc mỗi giây
// (5 giây cuối dồn cao hơn), đúng giờ bắt đầu ngân một tiếng chuông. Mở màn LED muộn giữa chừng thì nhạc vào đúng đoạn.
// Trong suốt thời gian này nhạc nền tắt hẳn, nhạc riêng của khách không phát.
const TICH_TAC = 15;
let demA = null, demDai = 0, demUrl = '', demPhat = false, demGiay = -1, daNgan = false, acDem = null;
window.__DEM_NHAC = () => demPhat || demGiay > 0;
function amDem(kieu) {
  try {
    const A = acDem || (acDem = new (window.AudioContext || window.webkitAudioContext)()); if (A.state === 'suspended') A.resume();
    const t = A.currentTime + 0.01, am = Math.max(0.15, ((window.__CD || {}).am_luong ?? 60) / 100);
    const not = (f, d, v, loai = 'sine') => { const o = A.createOscillator(), g = A.createGain(); o.type = loai; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * am, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(A.destination); o.start(t); o.stop(t + d + 0.05); };
    if (kieu === 'tich') { not(1900, 0.06, 0.55, 'triangle'); not(3800, 0.03, 0.18); }
    else if (kieu === 'tac') { not(1300, 0.07, 0.55, 'triangle'); not(2600, 0.03, 0.15); }
    else if (kieu === 'gap') { not(2400, 0.09, 0.7, 'triangle'); not(4800, 0.05, 0.22); }
    else { [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => not(f, 3.2 - k * 0.3, 0.42 - k * 0.06)); not(2093, 1.6, 0.12); }
  } catch {}
}
setInterval(() => {
  const c = window.__CD || {}, url = typeof c.nhac_dem === 'string' && c.nhac_dem.startsWith(KHO) ? c.nhac_dem : '';
  const now = Date.now(), gio = Date.parse(c.bat_dau), mocTich = gio - TICH_TAC * 1000;
  const tatNhac = () => { if (!demPhat) return; demPhat = false; const a = demA; lamMo(a, a.volume, 0, 1200, () => a.pause()); };
  const traNen = () => setTimeout(() => { if (!dangPhat && !window.__DEM_NHAC()) datGiamManh(false); }, 600);
  if (c.dem_bat === false || !isFinite(gio)) { tatNhac(); if (demGiay > 0) { demGiay = -1; traNen(); } return; }
  // 15 giây tích tắc và tiếng chuông đúng giờ (có hay không có bài nhạc đều chạy)
  if (window.__daBam && now >= mocTich && now < gio) {
    tatNhac(); datGiamManh(true); dungNhacKhach(true);
    const con = Math.ceil((gio - now) / 1000);
    if (con !== demGiay) { demGiay = con; amDem(con <= 5 ? 'gap' : con % 2 ? 'tich' : 'tac'); }
    daNgan = false; return;
  }
  if (demGiay > 0 && now >= gio) { demGiay = -1; if (!daNgan && now < gio + 3000) { daNgan = true; amDem('chuong'); } traNen(); }
  if (now < mocTich) demGiay = -1;
  // Bài nhạc: kết thúc đúng lúc bắt đầu tích tắc
  if (!url) { tatNhac(); return; }
  if (url !== demUrl) { tatNhac(); demUrl = url; demDai = 0; demA = new Audio(); demA.preload = 'auto'; demA.src = url; demA.addEventListener('loadedmetadata', () => { demDai = demA.duration; }); }
  if (!demDai || !isFinite(demDai)) return;
  const tu = Math.max(0, Math.min(demDai - 1, +c.nhac_dem_tu || 0)), dai = demDai - tu, batDauPhat = mocTich - dai * 1000;
  if (window.__daBam && now >= batDauPhat && now < mocTich - 300) {
    const vt = tu + (now - batDauPhat) / 1000, am = (c.am_luong ?? 60) / 100;
    if (!demPhat) {
      demPhat = true; dungNhacKhach(true); datGiamManh(true);
      clearInterval(demA._mo); demA.volume = 0;
      try { demA.currentTime = vt; } catch {}
      demA.play().then(() => lamMo(demA, 0, am, 1500)).catch(() => { demPhat = false; });
    } else if (!demA.paused && Math.abs(demA.currentTime - vt) > 0.8) { try { demA.currentTime = vt; } catch {} }
  } else if (demPhat) { tatNhac(); if (now < batDauPhat) traNen(); }
}, 100);
window.__LD = { datGiam: v => datGiam(v), baoTT: () => baoTT(), phatNhac: (u, t, g) => phatNhacLD(u, t, g), dungNhac: n => dungNhacKhach(n) };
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
  if (canPhatNen()) nhac.play().then(() => amLuong()).catch(() => {});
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

// Lumi: nấp sau bảng check-in (ló lên từ mép trên) hoặc bảng thời gian (ló ra từ mép trái/phải, không che chữ),
// chọn ngẫu nhiên mỗi lượt; ló đầu ra mỗi giây, đứng ra vẫy cờ, đi qua lại rồi nấp vào; chớp mắt ngẫu nhiên.
(function lumi() {
  const W = 76, LE = 44, CAO = 120, NGANG = 150;
  const san = document.querySelector('#khung > div');
  const lop = document.createElement('div'); lop.id = 'lumiLop'; lop.setAttribute('aria-hidden', 'true');
  lop.innerHTML = '<div class="lm-khung"><div class="lm"><img src="anh/lumi-than.png?v=1" alt=""><img class="lm-mat" src="anh/lumi-mat.png?v=1" alt="">' +
    '<img class="lm-co" src="anh/lumi-co.png?v=1" alt=""><img src="anh/lumi-tay.png?v=1" alt=""></div></div>';
  san.insertBefore(lop, document.getElementById('B'));
  const khung = lop.firstChild, lm = khung.firstChild, mat = lm.querySelector('.lm-mat'), co = lm.querySelector('.lm-co');
  const CHO = [{ lay: () => document.querySelector('.bang-ci'), phia: ['tren'] }, { lay: () => document.querySelector('.o-gio'), phia: ['trai', 'phai'] }];
  const ngau = (a, b) => a + Math.random() * (b - a);
  const em = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  function hien(el) {
    if (!el || !el.isConnected || getComputedStyle(el).visibility === 'hidden') return false;
    let o = 1; for (let e = el; e && e !== san; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    return o > 0.6;
  }
  function vung(el) { const s = san.getBoundingClientRect(), k = s.width / 1920 || 1, r = el.getBoundingClientRect();
    return { x: (r.left - s.left) / k, y: (r.top - s.top) / k, w: r.width / k, h: r.height / k }; }

  let cho = -1, phia = 'tren', rong = 200, x = 0, ra = W, nay = 0, goc = 0, nghieng = 0, viec = [], dau = 0;
  // x: vị trí dọc theo mép (mép trên) hoặc khoảng cách rời khỏi bảng (mép bên)
  const xMax = () => phia === 'tren' ? Math.max(8, rong - W - 6) : 56;
  const xMin = () => phia === 'tren' ? 6 : 0;
  const xNgau = () => ngau(xMin(), xMax());
  function luotMoi(now) {
    const coThe = CHO.map((c, i) => hien(c.lay()) ? i : -1).filter(i => i >= 0);
    dau = now;
    if (!coThe.length) { cho = -1; viec = [{ l: 'cho', d: 1 }]; return; }
    cho = coThe[Math.floor(Math.random() * coThe.length)];
    const ps = CHO[cho].phia; phia = ps[Math.floor(Math.random() * ps.length)];
    rong = vung(CHO[cho].lay()).w; x = phia === 'tren' ? xNgau() : 0;
    viec = [{ l: 'cho', d: ngau(0.8, 2) }];
    const n = 2 + Math.floor(Math.random() * 2);
    for (let k = 0; k < n; k++) viec.push({ l: 'tho', d: 1, dx: k && phia === 'tren' ? ngau(-40, 40) : 0 });
    viec.push({ l: 'len', d: 0.55 }, { l: 'vay', d: ngau(1.8, 2.6) }, { l: 'di' }, { l: 'vay', d: ngau(1.4, 2) }, { l: 'di' });
    if (phia !== 'tren') viec.push({ l: 'di', ve: 1 });
    if (Math.random() < 0.5) viec.push({ l: 'vay', d: 1.2 });
    viec.push({ l: 'xuong', d: 0.45 });
  }
  let nhayLuc = 0, nhayHet = 0;
  function buoc(now) {
    now /= 1000;
    if (!viec.length) luotMoi(now);
    let v = viec[0], u = now - dau;
    const el = cho >= 0 ? CHO[cho].lay() : null;
    // Bảng biến mất (đổi sang tường khách...) thì nấp ngay rồi chọn lượt mới
    if (cho >= 0 && !hien(el) && v.l !== 'an') { viec = [{ l: 'an', d: 0.35, r0: ra }]; v = viec[0]; dau = now; u = 0; }
    if (v.l === 'di' && v.d == null) {
      v.x0 = x; v.x1 = v.ve ? 0 : (Math.abs(xNgau() - x) < (phia === 'tren' ? 50 : 20) ? (x > (xMin() + xMax()) / 2 ? xMin() + 4 : xMax() - 4) : xNgau());
      v.d = Math.max(0.9, Math.abs(v.x1 - v.x0) / 55);
    }
    if (v.l === 'tho' && !v.batDau && (v.batDau = 1) && v.dx) x = Math.min(Math.max(xMin(), x + v.dx), xMax());
    const p = v.d ? Math.min(1, u / v.d) : 1;
    let gocMuc = 0; nghieng = 0; nay = 0;
    switch (v.l) {
      case 'cho': ra = W; break;
      case 'an': ra = v.r0 + (W - v.r0) * em(p); break;
      case 'tho': { const len = em(u / 0.25), xg = em((u - 0.62) / 0.25); ra = W - (W * 0.5) * (len - xg); nghieng = 4 * Math.sin(u * 9) * (len - xg); break; }
      case 'len': ra = W * (1 - (1 + 2.6 * Math.pow(p - 1, 3) + 1.6 * Math.pow(p - 1, 2))); nghieng = 5 * Math.sin(p * Math.PI); break;
      case 'vay': { const bien = Math.min(1, u / 0.3, (v.d - u) / 0.3); ra = 0; gocMuc = 13 * bien * Math.sin(u * Math.PI * 4.4); nghieng = 2.5 * bien * Math.sin(u * Math.PI * 2.2); break; }
      case 'di': { x = v.x0 + (v.x1 - v.x0) * em(p); const b = Math.sin(u * Math.PI * 5); ra = 0; nay = -Math.abs(b) * 4; nghieng = 5 * b; gocMuc = 5 * b; break; }
      case 'xuong': ra = W * p * p; break;
    }
    goc += (gocMuc - goc) * 0.35;
    if (v.d != null && u >= v.d) { viec.shift(); dau = now; if (v.l === 'an') viec = []; }
    if (now > nhayLuc) { nhayHet = now + 0.13; nhayLuc = now + (Math.random() < 0.25 ? 0.32 : ngau(2, 4.5)); }
    mat.style.opacity = now < nhayHet ? 1 : 0;
    if (el && el.isConnected) {
      const r = vung(el); rong = r.w;
      if (phia === 'tren') {
        khung.style.cssText = 'left:' + (r.x - LE).toFixed(1) + 'px;top:' + (r.y - CAO + 3).toFixed(1) + 'px;width:' + (r.w + 2 * LE).toFixed(1) + 'px;height:' + CAO + 'px';
        lm.style.left = (LE + x).toFixed(1) + 'px';
        lm.style.transform = 'translate(0,' + (ra + nay).toFixed(1) + 'px) rotate(' + nghieng.toFixed(2) + 'deg)';
      } else {
        const trai = phia === 'trai', top = r.y + r.h - CAO + 3;
        khung.style.cssText = 'left:' + (trai ? r.x - NGANG + 3 : r.x + r.w - 3).toFixed(1) + 'px;top:' + top.toFixed(1) + 'px;width:' + NGANG + 'px;height:' + CAO + 'px';
        lm.style.left = (trai ? NGANG - W - x : x).toFixed(1) + 'px';
        lm.style.transform = 'translate(' + ((trai ? 1 : -1) * ra).toFixed(1) + 'px,' + nay.toFixed(1) + 'px) rotate(' + nghieng.toFixed(2) + 'deg)';
      }
    }
    co.style.transform = 'rotate(' + goc.toFixed(2) + 'deg)';
    requestAnimationFrame(buoc);
  }
  requestAnimationFrame(buoc);
})();


// ---------- Màn chào chung theo đoàn: chào một lần khi cả đoàn đã được chào xong ----------
// 1) "Lục Đại Gia Tộc": đủ 6 CLB tiếng Trung (ICTU là chủ nhà).
// 2) "Đại gia đình các CLB ICTU": đủ các CLB của trường ICTU; CLB Tiếng Trung (chủ nhà) ở giữa, nổi bật nhất.
// Hai màn cùng đủ điều kiện thì chạy lần lượt.
(function chaoTheoDoan() {
  const bo = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
  const chu = k => bo([k.ten, k.don_vi, k.ten_chay].join(' '));
  const laCLB = t => /\b(clb|cau lac bo|club)\b/.test(t);
  const e = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LOGO_CHU_NHA = 'anh/logo-clb.png';
  const anhKhach = (k, du) => k.logo || du;

  // Logo dự phòng khi khách chưa có logo (nhận ra CLB nằm trong doan.js)
  const LUC_DAI = [
    { ma: 'ICHI', anh: 'anh/tt-khoaqt.jpg' }, { ma: 'TUEBA', anh: 'anh/tt-tueba.jpg' }, { ma: 'ICTU', chuNha: true, anh: LOGO_CHU_NHA },
    { ma: 'TNUS', anh: 'anh/tt-tnus.jpg' }, { ma: 'SFL', anh: 'anh/hanngu-3c.jpg' }, { ma: 'TNUT', anh: 'anh/tt-hj-tnut.jpg' },
  ];
  const DOAN = [
    { ten: 'luc-dai', khoa: 'ck-luc-dai-da', kieu: 'kieu-ld', cot: ['nhac_ld', 'nhac_ld_tu', 'ld_giay'],
      tim() { return CK_DOAN.lucDai(window.__DS || []).map(x => ({ c: LUC_DAI.find(c => c.ma === x.ma), i: x.i })); },
      ve(ds) {
        return '<div class="ld-noi"><div class="ld-zh">六大家族 · 齐聚一堂</div><div class="ld-tt">LỤC ĐẠI GIA TỘC</div>' +
          '<div class="ld-hang">' + ds.map((x, n) => { const k = (window.__DS || [])[x.i] || {};
            const src = x.c.chuNha ? x.c.anh : anhKhach(k, x.c.anh), nen = (!x.c.chuNha && k.logo_nen) || '#fff';
            return '<figure class="ld-o" style="--n:' + n + '"><div class="ld-tron" style="background:' + e(nen) + '"><img src="' + e(src) + '" alt=""></div><figcaption>' + x.c.ma + '</figcaption></figure>'; }).join('') +
          '</div><div class="ld-co">ĐÃ CÓ MẶT</div></div>';
      } },
    { ten: 'dai-gia-dinh', khoa: 'ck-dai-gia-dinh-da', kieu: 'kieu-dg', cot: ['nhac_dg', 'nhac_dg_tu', 'dg_giay'],
      tim() { const r = CK_DOAN.daiGiaDinh(window.__DS || []); return r.length >= 2 ? [{ c: { chuNha: true }, i: -1 }, ...r.map(x => ({ c: {}, i: x.i }))] : []; },
      ve(ds) {
        const kh = ds.filter(x => !x.c.chuNha), N = kh.length;
        // Xếp logo thành chữ "ICTU" theo mẫu: I 3 logo, C 6, T 3 ngang + 3 thân, U 7 (đủ 19 CLB).
        // Đỉnh chữ T: logo Trường | logo CLB Tiếng Trung (to hơn, có hào quang) | logo Hội Sinh viên.
        // Nhiều/ít CLB hơn thì thêm/bớt logo ở chữ C, U trước; nhiều hẳn thì cả chữ to theo.
        const dem = k => ({ I: k, C: 2 * k, than: k, U: 2 * k + 1, ngang: 2 * Math.round(k / 3) + 1 });
        const soCho = c => c.I + c.C + c.than + c.U + c.ngang - 3;
        let k = 3; while (soCho(dem(k + 1)) <= N) k++;
        const c = dem(k); let du = N - soCho(c), lan = 0;
        const THEM = ['C', 'U', 'C', 'U', 'I', 'than'], MIN = { C: 3, U: 4, I: 2, than: 2 };
        while (du > 0) { c[THEM[lan++ % 6]]++; du--; }
        lan = 0; while (du < 0 && lan < 60) { const t = THEM[lan++ % 6]; if (c[t] > MIN[t]) { c[t]--; du++; } }
        const g = k / 3, cung = (cx, cy, rx, ry, a0, a1) => { const r = []; for (let j = 0; j <= 60; j++) { const t = (a0 + (a1 - a0) * j / 60) * Math.PI / 180; r.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]); } return r; };
        // Toạ độ theo "bước" (khoảng cách 2 logo), mẫu gốc cao 3 bước, rộng 13 bước
        const NET = [
          { d: [[0, 0], [0, 3]], n: c.I },
          { d: cung(3.51, 1.5, 1.27, 1.52, -55, -305), n: c.C },
          { d: [[6.33, 0], [8.55, 0]], n: c.ngang, ngang: true },
          { d: [[7.44, 0], [7.44, 3]], n: c.than, than: true },
          { d: [[10.67, 0], [10.67, 1.6]].concat(cung(11.83, 1.6, 1.16, 1.4, 180, 0).slice(1), [[12.99, 0]]), n: c.U },
        ];
        const tl = Math.min(1680 / (13 * g + 0.9), 580 / (3 * g + 0.9)), X0 = 960 - 13 * g * tl / 2, Y0 = 575 - 3 * g * tl / 2;
        NET.forEach(o => { o.d = o.d.map(([u, v]) => [X0 + u * g * tl, Y0 + v * g * tl]); const L = [0]; for (let m = 1; m < o.d.length; m++) L.push(L[m - 1] + Math.hypot(o.d[m][0] - o.d[m - 1][0], o.d[m][1] - o.d[m - 1][1])); o.L = L; });
        const tai = (o, t) => { const d = o.d, L = o.L; let m = 1; while (m < d.length - 1 && L[m] < t) m++; const u = (t - L[m - 1]) / ((L[m] - L[m - 1]) || 1); return [d[m - 1][0] + (d[m][0] - d[m - 1][0]) * u, d[m - 1][1] + (d[m][1] - d[m - 1][1]) * u]; };
        const DINH_T = NET[2].d[0].map((v, j) => (v + NET[2].d[1][j]) / 2);
        const cho = [];   // các chỗ đặt logo, theo thứ tự viết chữ
        NET.forEach(o => { const T = o.L[o.L.length - 1];
          if (o.than) { const bd = Math.min(T * 0.38, 1.08 * tl); for (let j = 1; j <= o.n; j++) cho.push({ p: tai(o, bd + (T - bd) * (j - 1) / Math.max(1, o.n - 1)) }); return; }
          for (let j = 0; j < o.n; j++) { const p = tai(o, o.n > 1 ? T * j / (o.n - 1) : T / 2);
            if (o.ngang) { const giua = (o.n - 1) / 2; cho.push({ p, loai: j === giua ? 'icc' : j === giua - 1 ? 'truong' : j === giua + 1 ? 'hsv' : '' }); } else cho.push({ p }); } });
        let kc = 1e9; cho.forEach((x, i) => cho.forEach((y, j) => { if (j > i && x.loai !== 'icc' && y.loai !== 'icc') kc = Math.min(kc, Math.hypot(x.p[0] - y.p[0], x.p[1] - y.p[1])); }));
        const co = Math.round(Math.max(34, Math.min(118, kc * 0.86, g * tl * 0.86))), S = Math.round(co * 1.2);
        const duong = NET.map((o, j) => '<path pathLength="1" style="animation-delay:' + (1.1 + j * 0.15).toFixed(2) + 's" d="M' + o.d.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + '"/>').join('');
        let n = 0;
        const o = (p, j, bg, ruot) => '<div class="dg-o" style="--n:' + j + ';left:' + (p[0] - co / 2).toFixed(0) + 'px;top:' + (p[1] - co / 2).toFixed(0) + 'px;width:' + co + 'px;height:' + co + 'px;background:' + bg + '">' + ruot + '</div>';
        const vong = cho.map((x, j) => {
          if (x.loai === 'icc') return '';
          if (x.loai === 'truong') return o(x.p, j, '#fff', '<img src="anh/logo-truong.jpg?v=1" alt="Trường ĐH CNTT&amp;TT">');
          if (x.loai === 'hsv') return o(x.p, j, '#fff', '<img src="anh/logo-hoi.png?v=1" alt="Hội Sinh viên">');
          if (n >= N) return '';
          const kk = (window.__DS || [])[kh[n++].i] || {};
          const ten = String(kk.ten || '').replace(/^\s*(CLB|Câu lạc bộ)\s*/i, '');
          return o(x.p, j, e(kk.logo_nen || '#fff'), kk.logo ? '<img src="' + e(kk.logo) + '" alt="">' : '<span>' + e(ten) + '</span>'); }).join('');
        const Y0n = Y0, Hn = 3 * g * tl;
        const net = '<style>#lucDai .dg-net{position:absolute;inset:0;width:1920px;height:1080px;overflow:visible}#lucDai .dg-net path{fill:none;stroke:url(#dgVang);stroke-width:10;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:1;filter:drop-shadow(0 0 10px rgba(255,200,90,.85))}#lucDai.hien .dg-net path{animation:dg-ve .9s cubic-bezier(.4,0,.2,1) forwards}@keyframes dg-ve{to{stroke-dashoffset:0}}</style>' +
          '<svg class="dg-net" viewBox="0 0 1920 1080" aria-hidden="true"><defs><linearGradient id="dgVang" gradientUnits="userSpaceOnUse" x1="0" y1="' + Y0n + '" x2="0" y2="' + (Y0n + Hn) + '"><stop offset="0" stop-color="#fff3c4"/><stop offset=".5" stop-color="#f0b43c"/><stop offset="1" stop-color="#c98a22"/></linearGradient></defs>' + duong + '</svg>';
        return '<div class="dg-zh">ICTU 社团大家庭 · 欢聚一堂</div><div class="dg-tt">ĐẠI GIA ĐÌNH CÁC CLB ICTU</div>' +
          net + '<div class="dg-vong" style="--tong:' + N + '">' + vong + '</div>' +
          '<div class="dg-giua" style="left:' + DINH_T[0].toFixed(0) + 'px;top:' + DINH_T[1].toFixed(0) + 'px"><div class="dg-hao" style="left:' + -S + 'px;top:' + -S + 'px;width:' + 2 * S + 'px;height:' + 2 * S + 'px"></div><div class="dg-tron" style="left:' + -S / 2 + 'px;top:' + -S / 2 + 'px;width:' + S + 'px;height:' + S + 'px;border-width:' + Math.max(3, Math.round(S / 45)) + 'px"><img src="' + LOGO_CHU_NHA + '" alt=""></div></div>' +
          '<div class="dg-co">ĐÃ CÓ MẶT</div>';
      } },
  ];

  const kyHieu = ds => ds.filter(x => x.i >= 0).map(x => (window.__DS[x.i] || {}).id).join(',');
  const daDu = ds => ds.length > 0 && ds.every(x => x.c.chuNha || (x.i >= 0 && C.state.da[x.i]));
  const doc = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const ghi = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch {} };

  const san = document.querySelector('#khung > div');
  const lop = document.createElement('div'); lop.id = 'lucDai'; lop.setAttribute('aria-live', 'polite'); san.appendChild(lop);
  let hen = [], huyAm = null;

  function xong() {
    if (!window.__LUC_DAI_DANG) return;
    hen.forEach(clearTimeout); hen = [];
    if (huyAm) { huyAm(); huyAm = null; }
    window.__LD.dungNhac(false);
    lop.classList.remove('hien');
    window.__LUC_DAI_DANG = false;
    setTimeout(() => { C.ban = false; C.tiep(); }, 900);
  }
  function chay(d, ds, thuThoi) {
    window.__LUC_DAI_DANG = d.ten; if (!thuThoi) ghi(d.khoa, kyHieu(ds));
    C.ban = true; C.dang = null;
    try {
      window.__LD.datGiam(true);
      lop.className = d.kieu;
      lop.innerHTML = '<div class="ld-nen"></div><div class="ld-quet"></div>' + d.ve(ds);
      void lop.offsetWidth; lop.classList.add('hien');
    } catch (x) { console.error(x); window.__LUC_DAI_DANG = false; C.ban = false; return; }
    const cd = window.__CD || {}, [cNhac, cTu, cGiay] = d.cot;
    const giu = Math.max(8, Math.min(90, cd[cGiay] || (d.kieu === 'kieu-dg' ? 16 : 14))) * 1000;
    if (window.__daBam && cd.am !== false) { try { C.keng(true); } catch {} }
    if (cd[cNhac]) window.__LD.phatNhac(cd[cNhac], cd[cTu], giu);
    if (window.AmThanh && window.__daBam && cd.hieu_ung_am !== false) huyAm = AmThanh.chuoi(Math.min(12, giu / 1000 - 2), true);
    hen.push(setTimeout(xong, giu));
    window.__LD.baoTT();
  }
  // Gọi từ C.tiep (ngay sau lượt chào khách cuối cùng của đoàn) và định kỳ khi màn rảnh
  function thu() {
    if (window.__LUC_DAI_DANG) return true;
    if (window.__TAM || C.state.mat) return false;
    // Phát thử từ trang quản trị: chạy ngay khi màn rảnh, không tính là đã chào
    if (choThu) { const d = DOAN.find(x => x.ten === choThu); choThu = null; const ds = d && d.tim();
      if (d && ds.length) { chay(d, ds, true); return true; } }
    for (const d of DOAN) {
      const ds = d.tim(), k = kyHieu(ds);
      if (!daDu(ds)) { if (ds.length && ds.every(x => x.c.chuNha || x.i >= 0) && doc(d.khoa) === k) ghi(d.khoa, ''); continue; }
      if (doc(d.khoa) === k) continue;
      chay(d, ds); return true;
    }
    return false;
  }
  let choThu = null;
  window.__DOAN_THU = ten => { choThu = ten; if (!C.ban && !(C.hang || []).length) thu(); };
  window.__LUC_DAI_THU = thu; window.__LUC_DAI_XONG = xong;
  setInterval(() => { if (!C.ban && !(C.hang || []).length) thu(); }, 1500);
})();
