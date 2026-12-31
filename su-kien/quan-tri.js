// Trang quản trị check-in: khách mời, cài đặt màn LED, điều khiển nhanh. Dùng chung đăng nhập với trang quản trị CLB.
(() => {
'use strict';
const CH = window.CAU_HINH || {};
const KHO = 'https://tbmauxgqwnqffuoqpclm.supabase.co/storage/v1/object/public/su-kien/';
const NEN = [['le-hoi-do', 'Lễ hội đỏ', 'anh/nen-gemini.jpg'], ['rong-vang', 'Rồng vàng', 'anh/nen-rong.jpg'], ['tranh-cuon', 'Tranh cuộn sơn thủy', 'anh/nen-cuon4.jpg']];
const NHOM = ['Giảng viên', 'Đại biểu', 'Đối tác', 'Cựu thành viên'];
const VT = { vip: 'Hàng VIP', trai: 'Dãy trái', phai: 'Dãy phải' };
const THU = { vip: 0, trai: 1, phai: 2 };
const COT = 'id,ten,nhom,don_vi,ten_chay,vi_tri,thu_tu,logo,logo_nen,den_luc,nhac,nhac_tu,giay';
const $ = s => document.getElementById(s);
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
const gio = t => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const anhSrc = l => (/^anh\/[a-z0-9-]+\.(jpg|png|webp)$/.test(l || '') || (l || '').startsWith(KHO)) ? l : '';
const mau = m => /^#[0-9a-f]{6}$/.test(m || '') ? m : '#ffffff';
const chuDau = t => e((String(t).replace(/^(CLB|TS\.|ThS\.|Ông|Bà|Anh|Chị|BCH)\s+/i, '').trim()[0] || '?').toUpperCase());
const anh = k => { const s = anhSrc(k.logo); return s ? `<img src="${e(s)}" alt="" loading="lazy" style="background:${mau(k.logo_nen)}">` : chuDau(k.ten); };
if (window.top !== window.self) { document.body.innerHTML = '<div class="ngoai"><h1>Không mở được trong khung</h1><p>Hãy mở trang này trong cửa sổ riêng.</p></div>'; return; }

let sb, ds = [], cd = null, tab = 'dk', led = null, henBao, nghe = null;
const sapXep = () => ds.sort((a, b) => THU[a.vi_tri] - THU[b.vi_tri] || a.thu_tu - b.thu_tu || a.ten.localeCompare(b.ten));
const loiVN = er => { const m = er?.message || String(er); return /fetch|network/i.test(m) ? 'Mất kết nối mạng. Kiểm tra wifi rồi thử lại.' : /row-level|permission|quyền/i.test(m) ? 'Tài khoản chưa có quyền làm việc này.' : /ck_khach_logo|logo/i.test(m) && /check/i.test(m) ? 'Đường dẫn ảnh không hợp lệ.' : m; };
const kq = r => { if (r.error) throw r.error; return r.data; };

function bao(chu, loi, nut, fn) {
  clearTimeout(henBao);
  const b = $('bao'), bn = $('baoNut');
  b.className = 'bao' + (loi ? ' loi' : ''); $('baoChu').textContent = chu;
  bn.hidden = !nut; bn.textContent = nut || ''; bn.onclick = nut ? () => { b.hidden = true; fn(); } : null;
  b.hidden = false; henBao = setTimeout(() => { b.hidden = true; }, loi ? 6000 : 3500);
}
async function lam(fn, xong) { try { const r = await fn(); if (xong) bao(xong); return r ?? true; } catch (x) { bao(loiVN(x), true); return false; } }

// ---------- Hộp thoại ----------
function moHop(h) { $('hop').innerHTML = h; $('chan').hidden = false; setTimeout(() => $('hop').querySelector('input,select,button')?.focus(), 30); }
let khiDong = null;
function dongHop() { if (khiDong) { const f = khiDong; khiDong = null; f(); } $('chan').hidden = true; $('hop').innerHTML = ''; }
$('chan').addEventListener('click', ev => { if (ev.target.id === 'chan' || ev.target.closest('[data-dong]')) dongHop(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !$('chan').hidden) dongHop(); });

// ---------- Tải ảnh, nhạc lên kho ----------
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
async function len(blob, duoi, loai, dau) {
  const ten = (dau ? dau + uuid().slice(4) : uuid()) + '.' + duoi;
  // Gói lại với đúng loại file: Windows hay ghi M4A là audio/x-m4a, MP3 là audio/mp3, kho chỉ nhận loại chuẩn
  const goi = blob.type === loai ? blob : new Blob([blob], { type: loai });
  kq(await sb.storage.from('su-kien').upload(ten, goi, { contentType: loai, cacheControl: '31536000', upsert: false }));
  return KHO + ten;
}
const docAnh = f => new Promise((ok, loi) => { const u = URL.createObjectURL(f), i = new Image(); i.onload = () => ok(i); i.onerror = () => loi(new Error('Không đọc được ảnh này. Thử ảnh JPG hoặc PNG khác.')); i.src = u; });
// Logo: đặt vào ô vuông nền bằng màu góc ảnh, giống các logo điền sẵn
async function xuLyLogo(f) {
  const i = await docAnh(f), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = 1; x.drawImage(i, 0, 0, 1, 1, 0, 0, 1, 1);
  const t = document.createElement('canvas'); t.width = i.naturalWidth; t.height = i.naturalHeight; const tx = t.getContext('2d'); tx.drawImage(i, 0, 0);
  const p = tx.getImageData(0, 0, 1, 1).data, nen = p[3] < 20 ? '#ffffff' : '#' + [p[0], p[1], p[2]].map(v => v.toString(16).padStart(2, '0')).join('');
  const S = 512; c.width = c.height = S; x.fillStyle = nen; x.fillRect(0, 0, S, S);
  const k = Math.min(S / i.naturalWidth, S / i.naturalHeight); const w = i.naturalWidth * k, h = i.naturalHeight * k;
  x.drawImage(i, (S - w) / 2, (S - h) / 2, w, h);
  const blob = await new Promise(r => c.toBlob(r, 'image/webp', .9));
  return { blob, nen };
}
// ---------- Ảnh chân dung: tìm khuôn mặt, cắt khung vuông đầu–vai, khuôn mặt nằm giữa ----------
// Bộ nhận diện khuôn mặt (face-api, MIT) chỉ tải khi cần. Ảnh đã căn được lưu với tên bắt đầu bằng "fac3".
let faceSan = null;
function napFace() {
  if (!faceSan) faceSan = new Promise((ok, loi) => {
    const s = document.createElement('script'); s.src = '../thu-vien/face-api-1.7.15.js';
    s.onload = async () => { try { await faceapi.nets.tinyFaceDetector.loadFromUri('../thu-vien/face-api-model'); ok(faceapi); } catch (x) { faceSan = null; loi(x); } };
    s.onerror = () => { faceSan = null; loi(new Error('Không tải được bộ nhận diện khuôn mặt')); };
    document.head.appendChild(s);
  });
  return faceSan;
}
// Tìm khung vuông đầu–vai quanh khuôn mặt; trả về vùng cắt trên ảnh gốc { x, y, c } và màu nền góc ảnh
async function timKhung(i) {
  const fa = await napFace();
  // Dò ở nhiều cỡ rồi gộp: mỗi khuôn mặt lấy điểm cao nhất (một cỡ dò đơn lẻ hay bỏ sót mặt to hoặc mặt nhỏ)
  const mat = [];
  const iou = (p, q) => { const x = Math.max(0, Math.min(p.x + p.width, q.x + q.width) - Math.max(p.x, q.x)), y = Math.max(0, Math.min(p.y + p.height, q.y + q.height) - Math.max(p.y, q.y));
    return x * y / (p.width * p.height + q.width * q.height - x * y); };
  for (const co of [320, 416, 512]) for (const dd of await fa.detectAllFaces(i, new fa.TinyFaceDetectorOptions({ inputSize: co, scoreThreshold: 0.3 }))) {
    const cu = mat.find(m => iou(m.box, dd.box) > 0.35);
    if (!cu) mat.push({ box: dd.box, score: dd.score }); else if (dd.score > cu.score) { cu.box = dd.box; cu.score = dd.score; }
  }
  if (!mat.length) return null;
  // Bỏ khung giả: điểm thấp hơn nhiều so với khuôn mặt rõ nhất
  const cao = Math.max(...mat.map(m => m.score));
  for (let k = mat.length - 1; k >= 0; k--) if (mat[k].score < cao * 0.55) mat.splice(k, 1);
  // Chọn khuôn mặt chính: to, rõ và NÉT (mặt mờ ở tiền cảnh ảnh chụp đám đông bị loại)
  const net = bx => { const c = document.createElement('canvas'); c.width = c.height = 48; const g = c.getContext('2d');
    g.drawImage(i, bx.x, bx.y, bx.width, bx.height, 0, 0, 48, 48); const v = g.getImageData(0, 0, 48, 48).data, L = [];
    for (let q = 0; q < v.length; q += 4) L.push(v[q] * .3 + v[q + 1] * .59 + v[q + 2] * .11);
    let t = 0; for (let y = 1; y < 47; y++) for (let x = 1; x < 47; x++) { const k = y * 48 + x; t += Math.abs(4 * L[k] - L[k - 1] - L[k + 1] - L[k - 48] - L[k + 48]); }
    return t / (46 * 46); };
  const b = mat.map(dd => ({ bx: dd.box, d: Math.sqrt(dd.box.width * dd.box.height) * net(dd.box) * dd.score })).sort((p, q) => q.d - p.d)[0].bx;
  const W0 = i.naturalWidth, H0 = i.naturalHeight;
  const t = document.createElement('canvas'); t.width = W0; t.height = H0; const tx = t.getContext('2d'); tx.drawImage(i, 0, 0);
  const d = tx.getImageData(0, 0, W0, H0).data, p = [d[0], d[1], d[2]], nen = '#' + p.map(v => v.toString(16).padStart(2, '0')).join('');
  // Bỏ viền màu trơn do lần tải trước đã đệm vào (cả hàng/cột cùng đúng một màu với góc ảnh)
  const tron = (x, y) => { const q = (y * W0 + x) * 4; return Math.abs(d[q] - p[0]) + Math.abs(d[q + 1] - p[1]) + Math.abs(d[q + 2] - p[2]) <= 14; };
  const hangTron = y => { for (let x = 0; x < W0; x += 2) if (!tron(x, y)) return false; return true; };
  const cotTron = (x, y0, y1) => { for (let y = y0; y < y1; y += 2) if (!tron(x, y)) return false; return true; };
  let X0 = 0, Y0 = 0, X1 = W0, Y1 = H0;
  while (Y0 < Y1 - 1 && hangTron(Y0)) Y0++;
  while (Y1 - 1 > Y0 && hangTron(Y1 - 1)) Y1--;
  while (X0 < X1 - 1 && cotTron(X0, Y0, Y1)) X0++;
  while (X1 - 1 > X0 && cotTron(X1 - 1, Y0, Y1)) X1--;
  const W = X1 - X0, H = Y1 - Y0, cx = b.x + b.width / 2 - X0, cy = b.y + b.height / 2 - Y0, fh = Math.max(b.width, b.height);
  // Khung muốn có: cao gấp 3,2 lần khuôn mặt, mặt ở giữa ngang, cách mép trên 40%
  let canh = fh * 3.2;
  // Thu nhỏ khung để không phải bù nền (vẫn giữ mặt ở giữa), nhưng không nhỏ hơn 1,7 lần khuôn mặt
  const vua = Math.min(2 * cx, 2 * (W - cx), cy / 0.4, (H - cy) / 0.6);
  canh = Math.max(fh * 1.7, Math.min(canh, vua));
  // Không bao giờ lấy ra ngoài ảnh gốc (tránh dải màu bù lộ viền): khung tối đa bằng cạnh ngắn của ảnh
  canh = Math.min(canh, W, H);
  let sx = cx - canh / 2, sy = cy - canh * 0.4;
  // Mặt sát mép ảnh: dịch khung vào trong ảnh (mặt lệch giữa một chút)
  sx = Math.max(0, Math.min(W - canh, sx));
  sy = Math.max(0, Math.min(H - canh, sy));
  // Giữ chất lượng ảnh gốc: lưu đúng cỡ vùng cắt (512–1024px), nén nhẹ
  return { x: X0 + sx, y: Y0 + sy, c: canh, nen };
}
const mauGoc = i => { const t = document.createElement('canvas'); t.width = t.height = 1; const x = t.getContext('2d'); x.drawImage(i, 0, 0, 1, 1, 0, 0, 1, 1); const p = x.getImageData(0, 0, 1, 1).data; return '#' + [p[0], p[1], p[2]].map(v => v.toString(16).padStart(2, '0')).join(''); };
// Cắt đúng vùng { x, y, c } ra ảnh vuông. Giữ chất lượng ảnh gốc: lưu đúng cỡ vùng cắt (512–1024px), nén nhẹ
async function veKhung(i, k, nen) {
  const S = Math.round(Math.max(512, Math.min(1024, k.c))), c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.fillStyle = nen; x.fillRect(0, 0, S, S);
  x.drawImage(i, k.x, k.y, k.c, k.c, 0, 0, S, S);
  const blob = await new Promise(r => c.toBlob(r, 'image/webp', .95));
  blob.chanDung = true;
  return { blob, nen, khung: k };
}
async function catChanDung(i) { const k = await timKhung(i); return k ? veKhung(i, k, k.nen) : null; }

// ---------- Căn khung ảnh thủ công: kéo để di chuyển, thanh trượt / lăn chuột để phóng to ----------
function canKhung(i, batDau, nen) {
  return new Promise(xong => {
    const V = 360, W = i.naturalWidth, H = i.naturalHeight, smin = V / Math.min(W, H), smax = smin * 6;
    let s = smin, ox = (V - W * s) / 2, oy = (V - H * s) / 2;
    if (batDau) { s = Math.max(smin, Math.min(smax, V / batDau.c)); ox = -batDau.x * s; oy = -batDau.y * s; }
    const lop = document.createElement('div'); lop.className = 'can-lop';
    lop.innerHTML = `<div class="can-hop" role="dialog" aria-modal="true" aria-labelledby="canTd"><h2 id="canTd">Căn khung ảnh</h2>
      <p class="goi-y">Kéo ảnh để di chuyển. Kéo thanh trượt hoặc lăn chuột để phóng to, thu nhỏ. Vòng tròn là khung chào trên màn LED, ô vuông là thẻ trên tường khách.</p>
      <div class="can-san" tabindex="0" aria-label="Vùng ảnh, dùng phím mũi tên để di chuyển, phím + và − để phóng to thu nhỏ"><canvas width="720" height="720"></canvas><div class="can-vong"></div></div>
      <label class="can-zoom"><span>Thu nhỏ</span><input type="range" min="0" max="1000" value="0" aria-label="Phóng to"><span>Phóng to</span></label>
      <div class="nut-hang"><button class="nut nhe" type="button" data-l="mat">Tự tìm mặt</button><button class="nut nhe" type="button" data-l="huy">Hủy</button><button class="nut" type="button" data-l="luu">Lưu khung</button></div></div>`;
    document.body.appendChild(lop);
    const san = lop.querySelector('.can-san'), cv = lop.querySelector('canvas'), g = cv.getContext('2d'), zoom = lop.querySelector('input');
    g.imageSmoothingQuality = 'high';
    const kep = () => { ox = Math.min(0, Math.max(V - W * s, ox)); oy = Math.min(0, Math.max(V - H * s, oy)); };
    const ve = () => { kep(); g.fillStyle = nen; g.fillRect(0, 0, 720, 720); g.drawImage(i, ox * 2, oy * 2, W * s * 2, H * s * 2); zoom.value = Math.round(1000 * Math.log(s / smin) / Math.log(smax / smin)); };
    const datS = (moi, px = V / 2, py = V / 2) => { moi = Math.max(smin, Math.min(smax, moi)); const ax = (px - ox) / s, ay = (py - oy) / s; s = moi; ox = px - ax * s; oy = py - ay * s; ve(); };
    const tiLe = () => V / san.getBoundingClientRect().width;
    let keo = null;
    san.addEventListener('pointerdown', ev => { keo = { x: ev.clientX, y: ev.clientY }; san.setPointerCapture(ev.pointerId); san.classList.add('dang-keo'); });
    san.addEventListener('pointermove', ev => { if (!keo) return; const k = tiLe(); ox += (ev.clientX - keo.x) * k; oy += (ev.clientY - keo.y) * k; keo = { x: ev.clientX, y: ev.clientY }; ve(); });
    const tha = () => { keo = null; san.classList.remove('dang-keo'); };
    san.addEventListener('pointerup', tha); san.addEventListener('pointercancel', tha);
    san.addEventListener('wheel', ev => { ev.preventDefault(); const r = san.getBoundingClientRect(), k = tiLe(); datS(s * Math.pow(1.0015, -ev.deltaY), (ev.clientX - r.left) * k, (ev.clientY - r.top) * k); }, { passive: false });
    san.addEventListener('keydown', ev => {
      const b = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 8], ArrowDown: [0, -8] }[ev.key];
      if (b) { ev.preventDefault(); ox += b[0]; oy += b[1]; ve(); }
      else if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); datS(s * 1.08); }
      else if (ev.key === '-') { ev.preventDefault(); datS(s / 1.08); }
    });
    zoom.addEventListener('input', () => datS(smin * Math.pow(smax / smin, zoom.value / 1000)));
    const dong = kq3 => { document.removeEventListener('keydown', esc, true); lop.remove(); xong(kq3); };
    const esc = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); dong(null); } };
    document.addEventListener('keydown', esc, true);
    lop.addEventListener('click', async ev => {
      const l = ev.target.closest('[data-l]')?.dataset.l; if (!l) return;
      if (l === 'huy') dong(null);
      else if (l === 'luu') dong({ x: -ox / s, y: -oy / s, c: V / s });
      else if (l === 'mat') { const nut = ev.target; nut.disabled = true; nut.textContent = 'Đang tìm…';
        try { const k = await timKhung(i); if (k) { s = Math.max(smin, Math.min(smax, V / k.c)); ox = -k.x * s; oy = -k.y * s; ve(); } else bao('Không thấy khuôn mặt rõ, anh chị tự kéo ảnh nhé.'); } catch {}
        nut.disabled = false; nut.textContent = 'Tự tìm mặt'; }
    });
    ve(); san.focus();
  });
}
// Căn lại ảnh của mọi khách là người đã tải lên trước đây (chạy một lần, bỏ qua ảnh đã căn)
// ep: căn lại cả ảnh đã căn; nguon: ảnh gốc theo tên khách (nếu còn) để cắt lại từ bản gốc
window.__canMatTatCa = async (ep = false, nguon = {}) => {
  const kq2 = [];
  for (const k of ds.filter(k => k.logo && CK_LA_NGUOI(k) && (ep || !/\/fac3[0-9a-f]{4}-/.test(k.logo)))) {
    try {
      const b = await (await fetch(nguon[k.ten] || k.logo, { cache: 'no-store' })).blob(), i = await docAnh(b), r = await catChanDung(i);
      if (!r) { kq2.push(k.ten + ': không thấy khuôn mặt'); continue; }
      const url = await len(r.blob, 'webp', 'image/webp', 'fac3');
      const n = kq(await sb.from('ck_khach').update({ logo: url, logo_nen: r.nen }).eq('id', k.id).select(COT).single());
      Object.assign(k, n); kq2.push(k.ten + ': đã căn');
    } catch (x) { kq2.push(k.ten + ': lỗi ' + x.message); }
  }
  veTat(); return kq2;
};
async function xuLyNen(f) {
  const i = await docAnh(f), k = Math.min(1, 2560 / i.naturalWidth), c = document.createElement('canvas');
  c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/jpeg', .88));
}
const chonFile = id => new Promise(ok => { const f = $(id); f.value = ''; f.onchange = () => ok(f.files[0] || null); f.click(); });

// ---------- Điều khiển ----------
function veDk() {
  const n = ds.filter(k => k.den_luc).length;
  $('soDen').textContent = n; $('soTong').textContent = ds.length; $('nKh').textContent = ds.length;
  const t = $('nTam'); t.textContent = cd?.tam_dung ? 'Tiếp tục chào' : 'Tạm dừng chào'; t.classList.toggle('dang', !!cd?.tam_dung);
  veLedTT();
}
function veLedTT() {
  try { veNN(); } catch {}
  const p = $('ttLed'), cu = led ? (Date.now() - led.nhan) / 1000 : Infinity;
  p.className = 'tt-led';
  if (!led || cu > 30) { p.classList.add('loi'); p.textContent = led ? `Mất tín hiệu từ màn LED ${Math.round(cu)} giây. Kiểm tra máy chiếu LED và wifi.` : 'Chưa thấy màn LED nào đang mở. Mở trang màn LED trên máy nối với LED.'; }
  else if (!led.ket_noi) { p.classList.add('loi'); p.textContent = 'Màn LED đang mở nhưng mất kết nối, đang tự thử lại.'; }
  else { p.classList.add('on'); p.textContent = 'Màn LED đang chạy bình thường' + (led.da_bam ? '.' : '. Chưa bấm "bắt đầu" trên màn LED nên chưa có âm thanh.') + (cd?.tam_dung ? ' Đang tạm dừng chào.' : ''); }
  const h = $('hang'), tim = id => ds.find(k => k.id === id);
  const dong = [];
  if (led && cu <= 30) {
    if (led.dang && tim(led.dang)) dong.push(`<li class="dang"><b>${e(tim(led.dang).ten)}</b><em>Đang chào</em></li>`);
    (led.hang || []).forEach((id, i) => { const k = tim(id); if (k) dong.push(`<li><b>${i + 1}. ${e(k.ten)}</b>${i ? `<button class="nut be" data-hl="len_dau" data-id="${e(id)}">Lên đầu</button>` : ''}<button class="nut be canh" data-hl="bo_hang" data-id="${e(id)}">Bỏ</button></li>`); });
  }
  h.innerHTML = dong.join('') || '<li class="mo">Không có khách nào đang chờ.</li>';
}
async function lenhLed(loai, id) { return lam(async () => kq(await sb.rpc('ck_lenh', { p_loai: loai, p_id: id || null }))); }
function chonKhach(tieuDe, fn) {
  const l = ds.filter(k => k.den_luc).sort((a, b) => b.den_luc.localeCompare(a.den_luc));
  moHop(`<h2>${e(tieuDe)}</h2>${l.length ? `<input id="hTim" type="search" placeholder="Tìm khách đã check-in" style="font:inherit;width:100%;padding:11px 12px;border:2px solid var(--vien);border-radius:10px"><div class="chon-kh" id="hDs"></div>` : '<p class="goi-y">Chưa có khách nào check-in.</p>'}<div class="nut-hang"><button class="nut nhe" data-dong>Đóng</button></div>`);
  if (!l.length) return;
  const ve1 = () => { const q = bo($('hTim').value); $('hDs').innerHTML = l.filter(k => !q || bo(k.ten + ' ' + k.don_vi).includes(q)).map(k => `<button data-id="${e(k.id)}"><span class="anh">${anh(k)}</span><span class="ttin"><b>${e(k.ten)}</b><span>Đến lúc ${gio(k.den_luc)}</span></span></button>`).join(''); };
  $('hTim').oninput = ve1; ve1();
  $('hDs').onclick = ev => { const b = ev.target.closest('[data-id]'); if (b) { dongHop(); fn(ds.find(k => k.id === b.dataset.id)); } };
}
document.querySelector('#tab-dk .nut-luoi').addEventListener('click', async ev => {
  const l = ev.target.closest('[data-l]')?.dataset.l; if (!l) return;
  if (l === 'tam') { await luuCD({ tam_dung: !cd.tam_dung }, cd.tam_dung ? 'Màn LED tiếp tục chào khách' : 'Đã tạm dừng. Khách check-in sẽ xếp hàng chờ.'); return; }
  if (l === 'chao_lai') return chonKhach('Chào lại một khách', k => lenhLed('chao_lai', k.id).then(ok => ok && bao(`Màn LED sẽ chào lại ${k.ten}`)));
  if (l === 'huy') return chonKhach('Hoàn tác check-in nhầm', huyKh);
  const chu = { bo_qua: 'Đã bỏ qua khách đang chào', hien_ten: 'Màn LED đang hiện tên chương trình', hien_ds: 'Màn LED hiện danh sách trong 15 giây' };
  if (await lenhLed(l)) bao(chu[l]);
});
$('hang').addEventListener('click', async ev => { const b = ev.target.closest('[data-hl]'); if (b && await lenhLed(b.dataset.hl, b.dataset.id)) bao(b.dataset.hl === 'len_dau' ? 'Đã đưa lên đầu hàng chờ' : 'Đã bỏ khỏi hàng chờ, khách vẫn tính là đã đến'); });

// ---------- Khách mời ----------
const ICON_CI = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7 1.4 0 2.7.4 3.8 1.1"/><path d="M15.5 18.5l2 2 4-4"/></svg>';
const ICON_BA = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>';
const ICON_TICH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function veKh() {
  const q = bo($('tim').value);
  const l = ds.filter(k => !q || bo(k.ten + ' ' + k.don_vi + ' ' + k.ten_chay).includes(q));
  $('bang').innerHTML = l.map(k => `<tr>
    <td class="c-logo">${anhSrc(k.logo) ? `<span class="anh">${anh(k)}</span>` : '<span class="thieu">Thiếu</span>'}</td>
    <td class="c-ten"><b>${e(k.ten)}</b>${k.nhac ? ' <span class="co-nhac" title="Có nhạc chào riêng">♪ Nhạc</span>' : ''}${k.giay ? ` <span class="co-giay" title="Thời gian chào riêng">${k.giay} giây</span>` : ''}</td><td class="dv c-dv">${e(k.don_vi)}</td><td class="gon c-nhom">${e(k.nhom)}</td>
    <td class="gon c-vt">${VT[k.vi_tri]} · ${k.thu_tu}</td>
    <td class="gon c-tt">${k.den_luc ? '<span class="tt-o da">Đã đến</span>' : '<span class="tt-o">Chưa đến</span>'}</td>
    <td class="gon tac c-tac">${k.den_luc ? `<span class="da-luc" title="Check-in lúc ${gio(k.den_luc)}">${ICON_TICH}${gio(k.den_luc)}</span>` : `<button class="nut-ci" data-ci="${e(k.id)}">${ICON_CI}Check-in</button>`}</td>
    <td class="gon c-menu"><button class="nut-ba" data-menu="${e(k.id)}" aria-label="Thao tác khác với ${e(k.ten)}" aria-haspopup="menu" aria-expanded="false">${ICON_BA}</button></td></tr>`).join('')
    || `<tr><td colspan="8" class="mo" style="text-align:center;padding:28px">${q ? 'Không thấy khách nào khớp.' : 'Danh sách trống. Bấm "Thêm khách" hoặc "Nhập từ Excel".'}</td></tr>`;
}
$('tim').addEventListener('input', veKh);
$('bang').addEventListener('click', async ev => {
  const ci = ev.target.closest('[data-ci]');
  if (ci) {
    const k = ds.find(y => y.id === ci.dataset.ci); if (!k || k.den_luc) return;
    ci.disabled = true; ci.lastChild.textContent = 'Đang ghi…';
    const r = await lam(async () => kq(await sb.rpc('ck_vao', { p_id: k.id, p_luc: new Date().toISOString() })));
    if (r) { k.den_luc = r.luc; veTat(); bao(r.da_den ? `${k.ten} đã check-in trước đó lúc ${gio(r.luc)}` : `Đã check-in ${k.ten}`, false, r.da_den ? null : 'Hoàn tác', async () => { if (await lam(async () => kq(await sb.rpc('ck_huy', { p_id: k.id })))) { k.den_luc = null; veTat(); bao(`Đã hoàn tác ${k.ten}`); } }); }
    else { ci.disabled = false; ci.lastChild.textContent = 'Check-in'; }
    return;
  }
  const m = ev.target.closest('[data-menu]'); if (m) moMenu(m);
});
async function huyKh(k) {
  if (!k?.den_luc || !await xacNhan({ tieuDe: `Hoàn tác check-in của ${k.ten}?`, noiDung: 'Khách sẽ trở về "Chưa đến" và ô trên màn LED tắt sáng.', nut: 'Hoàn tác' })) return;
  if (await lam(async () => kq(await sb.rpc('ck_huy', { p_id: k.id })))) { k.den_luc = null; veTat(); bao(`Đã hoàn tác ${k.ten}`); }
}
async function xoaKh(k) { if (k && await xacNhan({ tieuDe: `Xóa ${k.ten}?`, noiDung: 'Khách sẽ bị xóa khỏi danh sách và khỏi màn LED.', nut: 'Xóa khách', nguyHiem: true }) && await lam(async () => kq(await sb.from('ck_khach').delete().eq('id', k.id)), `Đã xóa ${k.ten}`)) { ds = ds.filter(y => y.id !== k.id); veTat(); } }
// Menu "..." cho Sửa, Xóa
let menuNut = null, menuLuc = 0;
function dongMenu() { const m = $('menu'); if (m) m.remove(); if (menuNut) { menuNut.setAttribute('aria-expanded', 'false'); menuNut = null; } }
function moMenu(nut) {
  const mo = menuNut === nut; dongMenu(); if (mo) return;
  const k = ds.find(y => y.id === nut.dataset.menu); if (!k) return;
  const m = document.createElement('div'); m.id = 'menu'; m.className = 'menu'; m.setAttribute('role', 'menu');
  m.innerHTML = (k.den_luc ? `<button role="menuitem" data-m="chao">Chào lại trên màn LED</button><button role="menuitem" data-m="huy">Hoàn tác check-in</button><hr>` : '')
    + `<button role="menuitem" data-m="sua">Sửa thông tin</button><button role="menuitem" data-m="xoa" class="canh">Xóa khách</button>`;
  document.body.appendChild(m);
  const r = nut.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.right - w)) + 'px';
  m.style.top = (r.bottom + h + 8 > innerHeight ? r.top - h - 6 : r.bottom + 6) + 'px';
  menuNut = nut; menuLuc = Date.now(); nut.setAttribute('aria-expanded', 'true'); m.querySelector('button').focus({ preventScroll: true });
  m.onclick = ev => { const a = ev.target.closest('[data-m]')?.dataset.m; if (!a) return; dongMenu(); if (a === 'sua') suaKh(k); else if (a === 'xoa') xoaKh(k); else if (a === 'huy') huyKh(k); else if (a === 'chao') lenhLed('chao_lai', k.id).then(ok => ok && bao(`Màn LED sẽ chào lại ${k.ten}`)); };
  m.onkeydown = ev => { const b = [...m.querySelectorAll('button')], i = b.indexOf(document.activeElement); if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); b[(i + (ev.key === 'ArrowDown' ? 1 : b.length - 1)) % b.length].focus(); } if (ev.key === 'Escape' || ev.key === 'Tab') { const n = menuNut; dongMenu(); n?.focus(); } };
}
document.addEventListener('click', ev => { if (menuNut && !ev.target.closest('#menu') && !ev.target.closest('[data-menu]')) dongMenu(); });
addEventListener('scroll', ev => { if (menuNut && Date.now() - menuLuc > 400 && !ev.target.closest?.('#menu')) dongMenu(); }, true); addEventListener('resize', dongMenu);
$('themKh').onclick = () => suaKh(null);
function suaKh(k) {
  const moi = !k, vtMd = 'phai';
  const g = k ? { ...k } : { ten: '', nhom: 'Đại biểu', don_vi: '', ten_chay: '', vi_tri: vtMd, thu_tu: Math.max(0, ...ds.filter(x => x.vi_tri === vtMd).map(x => x.thu_tu + 1)), logo: '', logo_nen: '#ffffff' };
  let blob = null, nhacF = null, nhacUrl = g.nhac || '', thu = null, nguon = null, khungCu = null;
  moHop(`<h2>${moi ? 'Thêm khách mời' : 'Sửa khách mời'}</h2><p class="loi-o" id="kLoi" hidden></p>
    <label class="truong"><span>Họ tên hoặc tên CLB</span><input id="kTen" maxlength="120" value="${e(g.ten)}" placeholder="Ví dụ: TS. Nguyễn Văn A, CLB Tin học"></label>
    <label class="truong"><span>Đơn vị, chức vụ</span><input id="kDv" maxlength="200" value="${e(g.don_vi)}" placeholder="Ví dụ: Trường ĐH CNTT&TT"><small>Hiện dưới tên trong lời chào. Viết tắt "Trường ĐH CNTT&TT" sẽ tự hiện đầy đủ trên màn LED.</small></label>
    <label class="truong"><span>Tên ngắn ở ô chạy hai bên</span><input id="kTc" maxlength="160" value="${e(g.ten_chay)}" placeholder="Bỏ trống thì dùng họ tên"></label>
    <div class="hai"><label class="truong"><span>Nhóm (quyết định câu chào)</span><select id="kNhom">${NHOM.map(n => `<option${n === g.nhom ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
    <label class="truong"><span>Vị trí trên màn</span><select id="kVt">${Object.entries(VT).map(([v, t]) => `<option value="${v}"${v === g.vi_tri ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
    <div class="hai"><label class="truong"><span>Thứ tự trong dãy</span><input id="kTt" type="number" min="0" max="9999" value="${g.thu_tu}"><small>Số nhỏ đứng trước. Hàng VIP nên có tối đa 6 khách.</small></label>
    <label class="truong"><span>Thời gian chào riêng (giây)</span><input id="kGiay" type="number" min="3" max="60" value="${g.giay || ''}" placeholder="Theo cài đặt chung"><small id="kGiayGy"></small></label></div>
    <div class="truong"><span>Logo hoặc ảnh</span><div class="logo-o"><div class="c-anh" id="kAnh">${anh(g)}</div><div>
      <button class="nut be" id="kChon" type="button">Chọn ảnh</button> <button class="nut be" id="kCan" type="button"${g.logo ? '' : ' hidden'}>Căn khung ảnh</button> <button class="nut be canh" id="kBo" type="button"${g.logo ? '' : ' hidden'}>Bỏ ảnh</button>
      <p class="goi-y" style="margin:8px 0 0">Màu nền ô: <input type="color" id="kMau" value="${mau(g.logo_nen)}"> tự lấy theo màu góc ảnh.</p></div></div></div>
    <div class="truong"><span>Nhạc chào riêng</span>
      <div class="nhac-o"><span id="kNhacTen" class="nhac-ten">${g.nhac ? 'Đã có nhạc' : 'Chưa có nhạc'}</span>
        <button class="nut be" id="kNhacChon" type="button">${g.nhac ? 'Đổi nhạc' : 'Chọn file nhạc'}</button>
        <button class="nut be" id="kNhacNghe" type="button"${g.nhac ? '' : ' hidden'}>Nghe thử</button>
        <button class="nut be canh" id="kNhacBo" type="button"${g.nhac ? '' : ' hidden'}>Bỏ nhạc</button></div>
      <label class="nhac-tu">Bắt đầu phát từ giây <input id="kNhacTu" type="number" min="0" max="900" value="${g.nhac_tu || 0}"></label>
      <small id="kNhacGy"></small></div>
    <div class="nut-hang"><button class="nut nhe" data-dong>Hủy</button><button class="nut chinh" id="kLuu">${moi ? 'Thêm khách' : 'Lưu'}</button></div>`);
  const veAnh = () => { $('kAnh').innerHTML = blob ? `<img src="${URL.createObjectURL(blob)}" alt="" style="background:${mau($('kMau').value)}">` : anh({ ...g, logo_nen: $('kMau').value }); $('kBo').hidden = $('kCan').hidden = !(blob || g.logo); };
  $('kMau').oninput = veAnh;
  const giayRieng = () => { const v = parseInt($('kGiay').value, 10); return v >= 3 && v <= 60 ? v : 0; };
  const giayKhach = () => giayRieng() || (cd?.giay || 12) + ($('kVt').value === 'vip' && cd?.vip_hieu_ung !== false ? 3 : 0);
  const veGy = () => { $('kNhacGy').textContent = `Phát sau tiếng ding dong, to dần lên rồi nhỏ dần khi lời chào tắt. Dài khoảng ${giayKhach() + 1} giây, theo thời gian giữ lời chào trên màn LED.${cd?.nhac_khach_bat === false ? ' Lưu ý: nhạc chào riêng đang tắt trong mục Màn LED.' : ''}`; };
  const veGiay = () => { $('kGiayGy').textContent = giayRieng() ? `Màn LED giữ lời chào đúng ${giayRieng()} giây.` : `Bỏ trống thì theo cài đặt chung: ${giayKhach()} giây${$('kVt').value === 'vip' ? ' (đã cộng 3 giây VIP)' : ''}.`; veGy(); };
  $('kVt').addEventListener('change', veGiay); $('kGiay').addEventListener('input', veGiay); veGiay();
  const dungThu = () => { if (thu) { clearInterval(thu._mo); thu.pause(); thu = null; } const n = $('kNhacNghe'); if (n) n.textContent = 'Nghe thử'; };
  const veNhac = () => { const co = !!(nhacF || nhacUrl); $('kNhacTen').textContent = nhacF ? nhacF.name : co ? 'Đã có nhạc' : 'Chưa có nhạc'; $('kNhacChon').textContent = co ? 'Đổi nhạc' : 'Chọn file nhạc'; $('kNhacNghe').hidden = $('kNhacBo').hidden = !co; };
  $('kNhacChon').onclick = async () => {
    const f = await chonFile('fNhac'); if (!f) return;
    if (!/\.(mp3|m4a|ogg)$/i.test(f.name)) { bao('Chỉ nhận file nhạc MP3, M4A hoặc OGG.', true); return; }
    if (f.size > 15e6) { bao('File nhạc lớn hơn 15MB. Hãy dùng bản nén nhỏ hơn.', true); return; }
    dungThu(); nhacF = f; veNhac();
  };
  $('kNhacBo').onclick = () => { dungThu(); nhacF = null; nhacUrl = ''; veNhac(); };
  // Nghe thử đúng như trên màn LED: bắt đầu từ giây đã chọn, to dần, giữ bằng thời gian lời chào, nhỏ dần
  $('kNhacNghe').onclick = () => {
    if (thu) return dungThu();
    const a = new Audio(nhacF ? URL.createObjectURL(nhacF) : nhacUrl), am = (cd?.am_luong_khach ?? 80) / 100, tu = Math.max(0, +$('kNhacTu').value || 0), giu = giayKhach() * 1000;
    thu = a; a.volume = 0;
    const mo = (den, ms, xong) => { clearInterval(a._mo); const t0 = Date.now(), bd = a.volume; a._mo = setInterval(() => { const u = Math.min(1, (Date.now() - t0) / ms), x = u * u * (3 - 2 * u); a.volume = Math.max(0, Math.min(1, bd + (den - bd) * x)); if (u >= 1) { clearInterval(a._mo); if (xong) xong(); } }, 30); };
    a.addEventListener('loadedmetadata', () => { try { a.currentTime = Math.min(tu, Math.max(0, a.duration - 1)); } catch {} a.play().then(() => { $('kNhacNghe').textContent = 'Dừng'; mo(am, 900); setTimeout(() => { if (thu === a) mo(0, 1500, dungThu); }, giu + 500); }).catch(() => { bao('Không phát được file nhạc này.', true); dungThu(); }); }, { once: true });
  };
  khiDong = dungThu;
  $('kChon').onclick = async () => {
    const f = await chonFile('fAnh'); if (!f) return;
    try {
      // Khách là người: thử căn giữa khuôn mặt; không thấy mặt thì xử lý như logo
      let r = null; nguon = await docAnh(f); khungCu = null;
      if (CK_LA_NGUOI({ ten: $('kTen').value, nhom: $('kNhom').value })) { bao('Đang tìm khuôn mặt để căn giữa ảnh…'); try { r = await catChanDung(nguon); } catch {} if (!r) bao('Không thấy khuôn mặt rõ, ảnh được giữ nguyên khung. Bấm "Căn khung ảnh" để tự căn.'); else bao('Đã căn giữa khuôn mặt. Bấm "Căn khung ảnh" nếu muốn chỉnh thêm.'); }
      if (r) khungCu = r.khung; else r = await xuLyLogo(f);
      blob = r.blob; $('kMau').value = r.nen; veAnh();
    } catch (x) { bao(x.message, true); }
  };
  $('kBo').onclick = () => { blob = null; g.logo = ''; veAnh(); };
  // Căn khung thủ công: dùng ảnh vừa chọn (bản gốc), hoặc ảnh đang lưu nếu không chọn ảnh mới
  $('kCan').onclick = async ev => {
    const nut = ev.target; nut.disabled = true;
    try {
      if (!nguon) { bao('Đang mở ảnh…'); nguon = await docAnh(await (await fetch(g.logo, { cache: 'no-store' })).blob()); khungCu = null; }
      const nen = mauGoc(nguon), k = await canKhung(nguon, khungCu, nen);
      if (k) { const r = await veKhung(nguon, k, nen); khungCu = k; blob = r.blob; $('kMau').value = nen; veAnh(); bao('Đã căn khung. Bấm Lưu để cập nhật lên màn LED.'); }
    } catch (x) { bao('Không mở được ảnh để căn: ' + x.message, true); }
    nut.disabled = false;
  };
  $('kLuu').onclick = async ev => {
    const gR = $('kGiay').value.trim();
    if (gR && !giayRieng()) { const l = $('kLoi'); l.hidden = false; l.textContent = 'Thời gian chào riêng phải từ 3 đến 60 giây, hoặc để trống.'; $('kGiay').focus(); return; }
    const v = { giay: giayRieng() || null, nhac: nhacUrl, nhac_tu: Math.max(0, Math.min(900, parseInt($('kNhacTu').value, 10) || 0)), ten: $('kTen').value.trim(), don_vi: $('kDv').value.trim(), ten_chay: $('kTc').value.trim(), nhom: $('kNhom').value, vi_tri: $('kVt').value, thu_tu: Math.max(0, Math.min(9999, parseInt($('kTt').value, 10) || 0)), logo_nen: mau($('kMau').value), logo: g.logo || '' };
    if (!v.ten) { const l = $('kLoi'); l.hidden = false; l.textContent = 'Cần nhập họ tên hoặc tên CLB.'; $('kTen').focus(); return; }
    ev.target.disabled = true; ev.target.textContent = 'Đang lưu…';
    const r = await lam(async () => {
      if (blob) v.logo = await len(blob, 'webp', 'image/webp', blob.chanDung ? 'fac3' : '');
      if (nhacF) { const d = /\.(mp3|m4a|ogg)$/i.exec(nhacF.name)[1].toLowerCase(); v.nhac = await len(nhacF, d, { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg' }[d]); }
      return kq(moi ? await sb.from('ck_khach').insert(v).select(COT).single() : await sb.from('ck_khach').update(v).eq('id', k.id).select(COT).single());
    }, moi ? `Đã thêm ${v.ten}` : 'Đã lưu');
    if (!r) { ev.target.disabled = false; ev.target.textContent = moi ? 'Thêm khách' : 'Lưu'; return; }
    ds = ds.filter(x => x.id !== r.id).concat(r); sapXep(); dongHop(); veTat();
  };
}

// Nhập từ Excel: cột Tên, Đơn vị, Nhóm, Vị trí, Tên ngắn
async function canXlsx() {
  if (window.XLSX) return;
  await new Promise((ok, loi) => { const s = document.createElement('script'); s.src = '../thu-vien/xlsx-0.20.3.js'; s.integrity = 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT'; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => loi(new Error('Không tải được thư viện đọc Excel.')); document.head.appendChild(s); });
}
$('nhapKh').onclick = () => {
  moHop(`<h2>Nhập khách mời từ Excel</h2><p class="goi-y">File cần có dòng tiêu đề với các cột: <b>Tên</b>, <b>Đơn vị</b>, <b>Nhóm</b> (Giảng viên, Đại biểu, Đối tác, Cựu thành viên), <b>Vị trí</b> (VIP, Trái, Phải), <b>Tên ngắn</b>. Chỉ cột Tên là bắt buộc. Ảnh thêm sau trong từng khách.</p>
    <div class="nut-hang" style="justify-content:flex-start"><button class="nut" id="xMau">Tải file mẫu</button><button class="nut chinh" id="xChon">Chọn file Excel</button></div><div id="xKq"></div>
    <div class="nut-hang"><button class="nut nhe" data-dong>Đóng</button></div>`);
  $('xMau').onclick = async () => { if (!await lam(canXlsx)) return; const w = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(w, XLSX.utils.aoa_to_sheet([['Tên', 'Đơn vị', 'Nhóm', 'Vị trí', 'Tên ngắn'], ['TS. Nguyễn Văn A', 'Giảng viên Khoa Ngoại ngữ, Trường ĐH CNTT&TT', 'Giảng viên', 'VIP', 'Khoa Ngoại ngữ'], ['CLB Tin học', 'Trường ĐH CNTT&TT', 'Đại biểu', 'Phải', 'CLB Tin học']]), 'Khách mời'); XLSX.writeFile(w, 'mau-khach-moi.xlsx'); };
  $('xChon').onclick = async () => {
    const f = await chonFile('fXl'); if (!f || !await lam(canXlsx)) return;
    let rows;
    try { const w = XLSX.read(await f.arrayBuffer()); rows = XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]], { defval: '' }); } catch { bao('Không đọc được file này. Lưu lại dạng .xlsx rồi thử lại.', true); return; }
    const lay = (r, ...ten) => { for (const k of Object.keys(r)) if (ten.includes(bo(k).trim())) return String(r[k]).trim(); return ''; };
    const vtMa = s => { s = bo(s); return /vip/.test(s) ? 'vip' : /trai/.test(s) ? 'trai' : 'phai'; };
    const nhMa = s => NHOM.find(n => bo(n) === bo(s)) || 'Đại biểu';
    const dem = { vip: 0, trai: 0, phai: 0 }; ds.forEach(k => { dem[k.vi_tri] = Math.max(dem[k.vi_tri], k.thu_tu + 1); });
    const moi = rows.map(r => ({ ten: lay(r, 'ten', 'ho ten', 'ho va ten', 'ten clb').slice(0, 120), don_vi: lay(r, 'don vi', 'chuc vu', 'don vi, chuc vu').slice(0, 200), nhom: nhMa(lay(r, 'nhom')), vi_tri: vtMa(lay(r, 'vi tri', 'day')), ten_chay: lay(r, 'ten ngan', 'ten chay').slice(0, 160) })).filter(r => r.ten);
    moi.forEach(r => { r.thu_tu = dem[r.vi_tri]++; });
    if (!moi.length) { $('xKq').innerHTML = '<p class="loi-o">Không thấy dòng nào có cột Tên. Kiểm tra dòng tiêu đề của file.</p>'; return; }
    $('xKq').innerHTML = `<div class="xem-truoc"><table><tr><th>Tên</th><th>Đơn vị</th><th>Nhóm</th><th>Vị trí</th></tr>${moi.map(r => `<tr><td>${e(r.ten)}</td><td>${e(r.don_vi)}</td><td>${e(r.nhom)}</td><td>${VT[r.vi_tri]}</td></tr>`).join('')}</table></div><button class="nut chinh" id="xThem">Thêm ${moi.length} khách</button>`;
    $('xThem').onclick = async ev => { ev.target.disabled = true; const r = await lam(async () => kq(await sb.from('ck_khach').insert(moi).select(COT)), `Đã thêm ${moi.length} khách`); if (r) { ds = ds.concat(r); sapXep(); dongHop(); veTat(); } else ev.target.disabled = false; };
  };
};
$('datLai').onclick = async () => {
  if (!await xacNhan({ tieuDe: 'Đặt lại toàn bộ check-in?', noiDung: 'Mọi khách trở về "Chưa đến". Dùng sau buổi tập dượt, danh sách khách vẫn giữ nguyên.', nut: 'Đặt lại' })) return;
  const n = await lam(async () => kq(await sb.rpc('ck_dat_lai')));
  if (n !== false) { ds.forEach(k => { k.den_luc = null; }); veTat(); bao(`Đã đặt lại ${n} lượt check-in`); }
};
$('xoaHet').onclick = async () => {
  if (!await xacNhan({ tieuDe: `Xóa toàn bộ ${ds.length} khách mời?`, noiDung: 'Xóa cả danh sách điền sẵn cùng trạng thái check-in. Không khôi phục được.', nut: 'Xóa toàn bộ', nguyHiem: true, go: 'XÓA' })) return;
  const n = await lam(async () => kq(await sb.rpc('ck_xoa_het')));
  if (n !== false) { ds = []; veTat(); bao(`Đã xóa ${n} khách`); }
};

// ---------- Cài đặt màn LED ----------
const isoSangO = t => { const d = new Date(t), p = x => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
function veLed() {
  if (!cd) return;
  veND();
  document.querySelectorAll('[data-cd]').forEach(i => { i.checked = !!cd[i.dataset.cd]; });
  $('giay').textContent = cd.giay;
  if (document.activeElement !== $('batDau')) $('batDau').value = isoSangO(cd.bat_dau);
  if (document.activeElement !== $('amLuong')) $('amLuong').value = cd.am_luong; $('amSo').textContent = cd.am_luong;
  if (document.activeElement !== $('amKhach')) $('amKhach').value = cd.am_luong_khach ?? 80; $('amKhachSo').textContent = cd.am_luong_khach ?? 80;
  $('soNhacKhach').textContent = `${ds.filter(k => k.nhac).length} / ${ds.length} khách đã có nhạc. Gắn nhạc trong mục Khách mời, bấm ⋯ rồi Sửa thông tin.`;
  veDsNhac(); veDem();
  (KHOI_DOAN || []).forEach(k => k.ve());
  const tuy = cd.nen.startsWith(KHO);
  $('nen').innerHTML = NEN.map(([k, t, s]) => `<button data-nen="${k}" class="${cd.nen === k ? 'chon' : ''}"><img src="${s}" alt="" loading="lazy"><span>${t}</span></button>`).join('')
    + (tuy ? `<button data-nen="${e(cd.nen)}" class="chon"><img src="${e(cd.nen)}" alt=""><span>Ảnh tải lên</span></button>` : '');
}
async function luuCD(v, xong) {
  const cu = { ...cd }; Object.assign(cd, v); veLed(); veDk();
  const r = await lam(async () => kq(await sb.from('ck_cai_dat').update(v).eq('id', 1).select('*').single()), xong);
  if (r) cd = r; else cd = cu; veLed(); veDk(); return !!r;
}
document.querySelectorAll('[data-cd]').forEach(i => i.addEventListener('change', () => luuCD({ [i.dataset.cd]: i.checked }, 'Đã lưu, màn LED cập nhật ngay')));
document.querySelector('.buoc').addEventListener('click', ev => { const b = ev.target.closest('[data-buoc]'); if (!b) return; const g = Math.max(3, Math.min(60, cd.giay + +b.dataset.buoc)); if (g !== cd.giay) luuCD({ giay: g }); });
$('batDau').addEventListener('change', () => { const v = $('batDau').value; if (v) luuCD({ bat_dau: new Date(v).toISOString() }, 'Đã lưu giờ bắt đầu'); });
$('amLuong').addEventListener('input', () => { $('amSo').textContent = $('amLuong').value; if (nghe) nghe.volume = $('amLuong').value / 100; if (ngheBai) ngheBai.a.volume = $('amLuong').value / 100; });
$('amLuong').addEventListener('change', () => luuCD({ am_luong: +$('amLuong').value }));
let huyNghe = null;
const ngheHU = vip => { if (huyNghe) huyNghe(); AmThanh.mo(); huyNghe = AmThanh.chuoi(Math.min(cd?.giay || 12, 6), vip); };
$('ngheHU').onclick = () => ngheHU(false);
$('ngheVIP').onclick = () => ngheHU(true);
$('amKhach').addEventListener('input', () => { $('amKhachSo').textContent = $('amKhach').value; });
$('amKhach').addEventListener('change', () => luuCD({ am_luong_khach: +$('amKhach').value }));
$('nen').addEventListener('click', ev => { const b = ev.target.closest('[data-nen]'); if (b && b.dataset.nen !== cd.nen) luuCD({ nen: b.dataset.nen }, 'Đã đổi ảnh nền'); });
$('taiNen').onclick = async () => {
  const f = await chonFile('fNen'); if (!f) return;
  bao('Đang tải ảnh nền lên…');
  const url = await lam(async () => len(await xuLyNen(f), 'jpg', 'image/jpeg'));
  if (url) luuCD({ nen: url }, 'Đã đổi sang ảnh nền mới');
};
// ---------- Nhạc đếm ngược: bài kết thúc đúng giờ bắt đầu ----------
let demDai = 0, demUrlDai = '', ngheDem = null;
function veDem() {
  if (!cd) return;
  const url = cd.nhac_dem || '';
  $('tenNhacDem').textContent = url ? (demDai ? 'Bài dài ' + phut(demDai) : 'Đã có file nhạc') : 'Chưa có file nhạc';
  $('ngheDem').disabled = $('boNhacDem').disabled = !url;
  if (document.activeElement !== $('demTu')) $('demTu').value = cd.nhac_dem_tu ?? 0;
  if (url && url !== demUrlDai) { demUrlDai = url; demDai = 0; const a = new Audio(); a.preload = 'metadata'; a.src = url; a.onloadedmetadata = () => { demDai = a.duration; veDem(); }; }
  const p = $('lichDem');
  if (!url) { p.textContent = ''; return; }
  if (!demDai) { p.textContent = 'Đang đọc độ dài bài…'; return; }
  const tu = Math.min(Math.max(0, cd.nhac_dem_tu || 0), demDai - 1), dai = demDai - tu, gio = new Date(cd.bat_dau), tich = new Date(gio.getTime() - 15000), bd = new Date(tich.getTime() - dai * 1000);
  const g = d => d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  p.textContent = `Màn LED phát nhạc từ ${g(bd)} đến ${g(tich)} ngày ${gio.toLocaleDateString('vi-VN')} (${phut(dai)}), sau đó 15 giây tích tắc đếm giờ và ngân chuông đúng ${g(gio)}.` + (cd.dem_bat === false ? ' (Đang tắt đếm ngược nên sẽ không phát.)' : '');
}
$('taiNhacDem').onclick = async () => {
  const f = await chonFile('fNhacDem'); if (!f) return;
  const duoi = (/\.(mp3|m4a|ogg)$/i.exec(f.name) || [])[1]?.toLowerCase();
  if (!duoi) { bao('Chỉ nhận file nhạc MP3, M4A hoặc OGG.', true); return; }
  if (f.size > 15e6) { bao('File nhạc lớn hơn 15MB. Hãy dùng bản nén nhỏ hơn.', true); return; }
  bao('Đang tải nhạc lên…');
  const url = await lam(async () => len(f, duoi, { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg' }[duoi]));
  if (url) luuCD({ nhac_dem: url }, 'Đã tải nhạc đếm ngược lên');
};
const dungNgheDem = () => { if (ngheDem) { ngheDem.pause(); ngheDem = null; } $('ngheDem').textContent = 'Nghe thử'; };
// Nghe thử 20 giây cuối: đoạn sẽ vang lên ngay trước giờ bắt đầu
$('ngheDem').onclick = () => {
  if (ngheDem) { dungNgheDem(); return; }
  const a = new Audio(cd.nhac_dem); ngheDem = a; a.volume = (cd.am_luong ?? 60) / 100;
  a.addEventListener('loadedmetadata', () => { try { a.currentTime = Math.max(cd.nhac_dem_tu || 0, a.duration - 20); } catch {} a.play().then(() => { $('ngheDem').textContent = 'Dừng'; }).catch(() => { bao('Không phát được file nhạc này.', true); dungNgheDem(); }); }, { once: true });
  a.addEventListener('ended', dungNgheDem);
};
$('boNhacDem').onclick = async () => { if (await xacNhan('Bỏ nhạc đếm ngược?', 'Bỏ nhạc')) { dungNgheDem(); luuCD({ nhac_dem: '' }, 'Đã bỏ nhạc đếm ngược'); } };
$('demTu').addEventListener('change', () => { const o = $('demTu'); let v = Math.round(+o.value || 0); v = Math.max(0, Math.min(demDai ? Math.floor(demDai) - 5 : 1800, v)); o.value = v; if (v !== cd.nhac_dem_tu) luuCD({ nhac_dem_tu: v }, 'Đã lưu'); });
$('demTu').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); ev.target.blur(); } });

// ---------- Nhạc nền nhiều bài: phát lần lượt 1 → 2 → … → cuối → lại 1; mỗi bài chọn phát từ giây – đến giây ----------
const DAI = new Map();
const phut = g => Math.floor(g / 60) + ':' + String(Math.floor(g % 60)).padStart(2, '0');
const layDsNhac = () => (Array.isArray(cd.nhac_ds) ? cd.nhac_ds : []).map(b => ({ ...b }));
let ngheBai = null;
function dungNgheBai() { if (ngheBai) { ngheBai.a.pause(); ngheBai = null; } document.querySelectorAll('#dsNhac [data-nghe]').forEach(b => { b.textContent = 'Nghe'; }); }
function veDsNhac() {
  if (!cd) return;
  const l = layDsNhac(), o = $('dsNhac');
  $('tenNhac').textContent = l.length ? `${l.length} bài, phát lần lượt từ trên xuống rồi lặp lại` : 'Chưa có bài nào';
  const ky = JSON.stringify(l);
  if (o.dataset.ky === ky) return;
  if (o.contains(document.activeElement) && o.dataset.ky) return;
  o.dataset.ky = ky; dungNgheBai();
  o.innerHTML = l.map((b, n) => `<li data-i="${n}"><span class="so">${n + 1}</span>
    <span class="ten-bai"><b title="${e(b.ten || '')}">${e(b.ten || 'Bài ' + (n + 1))}</b><small data-dai>${DAI.has(b.url) ? 'Dài ' + phut(DAI.get(b.url)) : ''}</small></span>
    <label>Từ <input type="number" min="0" max="3600" step="1" inputmode="numeric" data-tu value="${+b.tu || 0}"> giây</label>
    <label>Đến <input type="number" min="1" max="7200" step="1" inputmode="numeric" data-den value="${b.den || ''}" placeholder="hết bài"> giây</label>
    <span class="nut-bai"><button class="nut be" type="button" data-len ${n ? '' : 'disabled'} aria-label="Đưa bài ${n + 1} lên">▲</button><button class="nut be" type="button" data-xuong ${n < l.length - 1 ? '' : 'disabled'} aria-label="Đưa bài ${n + 1} xuống">▼</button>
    <button class="nut be" type="button" data-nghe>Nghe</button><button class="nut be canh" type="button" data-xoa>Xóa</button></span></li>`).join('');
  // Lấy độ dài từng bài để hiện ra (chỉ tải phần đầu file)
  l.forEach((b, n) => { if (DAI.has(b.url)) return; const a = new Audio(); a.preload = 'metadata'; a.src = b.url;
    a.onloadedmetadata = () => { DAI.set(b.url, a.duration); const x = o.querySelector(`li[data-i="${n}"] [data-dai]`); if (x) x.textContent = 'Dài ' + phut(a.duration); }; });
}
const luuDsNhac = (l, msg) => luuCD({ nhac_ds: l }, msg || 'Đã lưu nhạc nền');
$('taiNhac').onclick = async () => {
  const o = $('fNhacNen'); o.value = '';
  const fs = await new Promise(ok => { o.onchange = () => ok([...o.files]); o.click(); });
  if (!fs.length) return;
  const l = layDsNhac();
  if (l.length + fs.length > 30) { bao('Tối đa 30 bài nhạc nền.', true); return; }
  for (const f of fs) {
    const duoi = (/\.(mp3|m4a|ogg)$/i.exec(f.name) || [])[1]?.toLowerCase();
    if (!duoi) { bao(`Bỏ qua ${f.name}: chỉ nhận MP3, M4A hoặc OGG.`, true); continue; }
    if (f.size > 15e6) { bao(`Bỏ qua ${f.name}: lớn hơn 15MB.`, true); continue; }
    bao(`Đang tải ${f.name}…`);
    const url = await lam(async () => len(f, duoi, { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg' }[duoi]));
    if (url) l.push({ url, ten: f.name.replace(/\.[^.]+$/, '').slice(0, 120), tu: 0 });
  }
  luuDsNhac(l, `Đã thêm ${fs.length} bài nhạc nền`);
};
$('dsNhac').addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return;
  const n = +b.closest('li').dataset.i, l = layDsNhac();
  if (b.hasAttribute('data-len') && n > 0) { [l[n - 1], l[n]] = [l[n], l[n - 1]]; luuDsNhac(l); }
  else if (b.hasAttribute('data-xuong') && n < l.length - 1) { [l[n + 1], l[n]] = [l[n], l[n + 1]]; luuDsNhac(l); }
  else if (b.hasAttribute('data-xoa')) { if (await xacNhan(`Xóa bài "${l[n].ten || 'Bài ' + (n + 1)}" khỏi nhạc nền?`, 'Xóa bài')) { l.splice(n, 1); luuDsNhac(l, 'Đã xóa bài'); } }
  else if (b.hasAttribute('data-nghe')) {
    // Nghe thử đúng đoạn sẽ phát trên màn LED: từ giây đã chọn đến giây kết thúc
    if (ngheBai && ngheBai.n === n) { dungNgheBai(); return; }
    dungNgheBai();
    const bai = l[n], a = new Audio(bai.url); a.volume = (cd.am_luong ?? 60) / 100; ngheBai = { a, n };
    a.addEventListener('loadedmetadata', () => { try { a.currentTime = +bai.tu || 0; } catch {} a.play().then(() => { b.textContent = 'Dừng'; }).catch(() => { bao('Không phát được bài này.', true); dungNgheBai(); }); }, { once: true });
    a.addEventListener('timeupdate', () => { if (bai.den && a.currentTime >= bai.den) dungNgheBai(); });
    a.addEventListener('ended', dungNgheBai);
  }
});
$('dsNhac').addEventListener('change', ev => {
  const o = ev.target; if (!o.matches('[data-tu],[data-den]')) return;
  const n = +o.closest('li').dataset.i, l = layDsNhac(), bai = l[n]; if (!bai) return;
  const dai = DAI.get(bai.url);
  if (o.matches('[data-tu]')) { let v = Math.round(+o.value || 0); v = Math.max(0, Math.min(dai ? Math.floor(dai) - 1 : 3600, v)); bai.tu = v; o.value = v; }
  else { if (o.value === '') delete bai.den; else { let v = Math.round(+o.value); v = Math.min(dai ? Math.floor(dai) : 7200, Math.max((bai.tu || 0) + 3, v)); bai.den = v; o.value = v; } }
  if (bai.den && bai.den <= (bai.tu || 0)) delete bai.den;
  $('dsNhac').dataset.ky = '';
  luuDsNhac(l);
});
$('dsNhac').addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input')) { ev.preventDefault(); ev.target.blur(); } });

// ---------- Màn chào chung theo đoàn (Lục Đại Gia Tộc, Đại gia đình CLB ICTU): nhạc nền riêng ----------
function khoiDoan(sfx, cNhac, cTu, cGiay, mac, ten, lenhThu, tim) {
  let a = null;
  $('thu' + sfx).onclick = async () => { if (await lenhLed(lenhThu)) bao('Đã gửi lệnh. Màn LED phát thử ngay khi chào xong khách đang chào (không tính là đã chào).'); };
  // Tình trạng: bao nhiêu CLB của màn này đã đến, còn thiếu ai
  function tinhTrang() {
    const l = tim(ds).filter(x => !x.chuNha), tong = l.length;
    if (!tong) return 'Chưa có CLB nào của màn này trong danh sách khách mời.';
    const den = l.filter(x => x.i >= 0 && ds[x.i].den_luc).length;
    if (den === tong) return 'Đủ ' + den + '/' + tong + ' CLB đã đến. Màn LED tự chào chung sau khi chào xong CLB cuối cùng.';
    const thieu = l.filter(x => !(x.i >= 0 && ds[x.i].den_luc)).map(x => x.i >= 0 ? x.ma : x.ma + ' (chưa có trong danh sách khách)');
    return 'Đã đến ' + den + '/' + tong + '. Còn: ' + thieu.slice(0, 8).join(', ') + (thieu.length > 8 ? ' và ' + (thieu.length - 8) + ' CLB khác' : '') + '.';
  }
  const dung = () => { if (a) { a.pause(); clearTimeout(a._het); } $('nghe' + sfx).textContent = 'Nghe thử'; };
  $('taiNhac' + sfx).onclick = async () => {
    const f = await chonFile('fNhac' + sfx); if (!f) return;
    const duoi = (/\.(mp3|m4a|ogg)$/i.exec(f.name) || [])[1]?.toLowerCase();
    if (!duoi) { bao('Chỉ nhận file nhạc MP3, M4A hoặc OGG.', true); return; }
    if (f.size > 15e6) { bao('File nhạc lớn hơn 15MB. Hãy dùng bản nén nhỏ hơn.', true); return; }
    bao('Đang tải nhạc lên…'); dung();
    const url = await lam(async () => len(f, duoi, { mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg' }[duoi]));
    if (url) luuCD({ [cNhac]: url }, 'Đã tải nhạc ' + ten + ' lên');
  };
  // Nghe thử đúng như trên màn LED: bắt đầu từ giây đã chọn, dài đúng thời gian hiện
  $('nghe' + sfx).onclick = () => {
    if (a && !a.paused) { dung(); return; }
    if (!cd[cNhac]) return;
    a = a && a.src === cd[cNhac] ? a : new Audio(cd[cNhac]);
    a.volume = (cd.am_luong_khach ?? 80) / 100;
    try { a.currentTime = cd[cTu] || 0; } catch {}
    a.play().then(() => { $('nghe' + sfx).textContent = 'Dừng'; a._het = setTimeout(dung, (cd[cGiay] || mac) * 1000); })
      .catch(() => bao('Không phát được file nhạc này.', true));
    a.onended = dung;
  };
  $('boNhac' + sfx).onclick = async () => {
    if (!(await xacNhan('Bỏ nhạc nền của màn ' + ten + '?', 'Bỏ nhạc'))) return;
    dung(); luuCD({ [cNhac]: '' }, 'Đã bỏ nhạc ' + ten);
  };
  for (const [id, cot, min, max] of [['tu' + sfx, cTu, 0, 900], ['giay' + sfx, cGiay, 8, 90]]) {
    const o = $(id);
    const luu = () => { const v = Math.round(+o.value); if (!Number.isFinite(v) || o.value === '') { veLed(); return; }
      const g = Math.max(min, Math.min(max, v)); o.value = g; if (g !== cd[cot]) luuCD({ [cot]: g }, 'Đã lưu'); };
    o.addEventListener('change', luu); o.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); o.blur(); } });
  }
  return { ve() {
    $('tt' + sfx).textContent = tinhTrang();
    $('tenNhac' + sfx).textContent = cd[cNhac] ? 'Đã có file nhạc' : 'Chưa có file nhạc';
    $('nghe' + sfx).disabled = $('boNhac' + sfx).disabled = !cd[cNhac];
    if (document.activeElement !== $('tu' + sfx)) $('tu' + sfx).value = cd[cTu] ?? 0;
    if (document.activeElement !== $('giay' + sfx)) $('giay' + sfx).value = cd[cGiay] ?? mac;
  } };
}
var KHOI_DOAN = [khoiDoan('LD', 'nhac_ld', 'nhac_ld_tu', 'ld_giay', 14, 'Lục Đại Gia Tộc', 'thu_ld', CK_DOAN.lucDai), khoiDoan('DG', 'nhac_dg', 'nhac_dg_tu', 'dg_giay', 16, 'Đại gia đình các CLB ICTU', 'thu_dg', CK_DOAN.daiGiaDinh)];

// ---------- Màn hình chương trình: nội dung + song ngữ ----------
const LOGO0 = ['anh/logo-truong.jpg', 'anh/logo-hoi.png', 'anh/logo-clb.png'];
const ND_O = { ndDau1: 'dau_1', ndDau2: 'dau_2', ndKh: 'khau_hieu', ndV1: 'ct_1_vi', ndV2: 'ct_2_vi', ndV3: 'ct_3_vi', ndZ1: 'ct_1_zh', ndZ2: 'ct_2_zh', ndZ3: 'ct_3_zh' };
let ndSua = false;
function veND(epBuoc) {
  if (!cd) return;
  document.querySelectorAll('[data-nn]').forEach(b => b.classList.toggle('chon', (cd.ngon_ngu || 'vi') === b.dataset.nn));
  if (document.activeElement !== $('doiGiay')) $('doiGiay').value = cd.doi_giay ?? 8;
  if (!ndSua || epBuoc) { for (const [id, k] of Object.entries(ND_O)) $(id).value = cd[k] ?? ''; ndSua = false; }
  const them = Array.isArray(cd.logo_them) ? cd.logo_them : [];
  $('ndLogo').innerHTML = [1, 2, 3].map(n => { const u = anhSrc(cd['logo_' + n]) || LOGO0[n - 1]; return `<figure><img src="${e(u)}" alt="Logo ${n}"><div><button class="nut be" data-lg="${n}">Đổi</button>${cd['logo_' + n] ? `<button class="nut be nhe" data-lg0="${n}">Mặc định</button>` : ''}</div></figure>`; }).join('')
    + them.map((u, i) => `<figure><img src="${e(anhSrc(u))}" alt="Logo thêm ${i + 1}"><div><button class="nut be" data-lt="${i}">Đổi</button><button class="nut be canh" data-ltx="${i}">Xóa</button></div></figure>`).join('')
    + (them.length < 4 ? `<figure class="them"><button class="nut-them" data-lt="moi" aria-label="Thêm logo ở giữa">+</button><small>Thêm logo</small></figure>` : '');
  veTT('tai_tro_trai', 'ttTrai'); veTT('tai_tro_phai', 'ttPhai');
  ['tdTrai', 'tdPhai'].forEach(id => { const o = $(id); if (document.activeElement !== o && !henTD[o.dataset.td]) o.value = cd[o.dataset.td] || ''; });
  veNN();
}
// Nút VIE | CN: khi đang tự đổi thì sáng theo ngôn ngữ màn LED đang hiện
function veNN() {
  if (!cd) return;
  const songLed = led && Date.now() - led.nhan < 30000 && led.nn;
  const theo = cd.tu_doi && songLed, nn = theo ? led.nn : (cd.ngon_ngu || 'vi');
  const seg = document.querySelector('#khoiND .seg');
  seg.classList.toggle('theo', !!theo);
  document.querySelectorAll('[data-nn]').forEach(b => b.classList.toggle('chon', nn === b.dataset.nn));
  $('nnNhan').textContent = theo ? 'Màn LED đang hiện' : 'Tiêu đề đang hiện';
}
function veTT(k, id) {
  const ds = Array.isArray(cd[k]) ? cd[k] : [], hop = $(id), ky = JSON.stringify(ds.map(t => t.logo));
  // Danh sách logo không đổi: chỉ cập nhật chữ ở ô không đang gõ, để không mất chữ đang nhập dở
  if (hop.dataset.ky === ky) {
    hop.querySelectorAll('[data-ttten]').forEach((o, j) => { if (document.activeElement !== o && !henTen[k] && ds[j]) o.value = ds[j].ten || ''; });
    return;
  }
  hop.dataset.ky = ky;
  hop.innerHTML = ds.map((t, i) => `<figure><img src="${e(anhSrc(t.logo))}" alt=""><textarea data-ttten="${k}|${i}" rows="${Math.max(1, (t.ten || '').split('\n').length)}" maxlength="60" placeholder="Tên đơn vị" title="Ctrl + Enter để xuống dòng">${e(t.ten || '')}</textarea><div><button class="nut be" data-ttdoi="${k}|${i}">Đổi</button><button class="nut be canh" data-ttxoa="${k}|${i}">Xóa</button></div></figure>`).join('')
    + (ds.length < 3 ? `<figure><button class="nut-them" data-ttmoi="${k}" aria-label="Thêm logo tài trợ">+</button><small class="goi-y" style="margin:0">Thêm đơn vị</small></figure>` : '');
}
const henTen = {};
async function taiLogo() { const f = await chonFile('fAnh'); if (!f) return null; bao('Đang tải logo lên…'); return lam(async () => { const r = await xuLyLogo(f); return len(r.blob, 'webp', 'image/webp'); }); }
$('ndLogo').addEventListener('click', async ev => {
  const x = ev.target.closest('[data-ltx]'); const t = ev.target.closest('[data-lt]');
  if (x) { const ds = [...(cd.logo_them || [])]; ds.splice(+x.dataset.ltx, 1); luuCD({ logo_them: ds }, 'Đã bỏ logo'); return; }
  if (!t) return;
  const url = await taiLogo(); if (!url) return;
  const ds = [...(cd.logo_them || [])]; if (t.dataset.lt === 'moi') ds.push(url); else ds[+t.dataset.lt] = url;
  luuCD({ logo_them: ds }, t.dataset.lt === 'moi' ? 'Đã thêm logo, màn LED tự căn giữa' : 'Đã đổi logo');
});
document.querySelector('.nd-tt-luoi').addEventListener('click', async ev => {
  const m = ev.target.closest('[data-ttmoi]'), d = ev.target.closest('[data-ttdoi]'), x = ev.target.closest('[data-ttxoa]');
  if (x) { const [k, i] = x.dataset.ttxoa.split('|'); const ds = [...cd[k]]; ds.splice(+i, 1); luuCD({ [k]: ds }, 'Đã bỏ đơn vị'); return; }
  if (!m && !d) return;
  const url = await taiLogo(); if (!url) return;
  if (m) { const k = m.dataset.ttmoi; luuCD({ [k]: [...(cd[k] || []), { logo: url, ten: '' }] }, 'Đã thêm logo. Điền tên đơn vị bên dưới logo.').then(() => { const o = document.querySelectorAll(`[data-ttten^="${k}|"]`); o[o.length - 1]?.focus(); }); }
  else { const [k, i] = d.dataset.ttdoi.split('|'); const ds = cd[k].map(t => ({ ...t })); ds[+i].logo = url; luuCD({ [k]: ds }, 'Đã đổi logo'); }
});
document.querySelector('.nd-tt-luoi').addEventListener('keydown', ev => {
  const o = ev.target.closest('[data-ttten]'); if (!o || ev.key !== 'Enter') return;
  ev.preventDefault();
  if (ev.ctrlKey || ev.metaKey) { const a = o.selectionStart, b = o.selectionEnd; o.value = o.value.slice(0, a) + '\n' + o.value.slice(b); o.selectionStart = o.selectionEnd = a + 1; o.rows = o.value.split('\n').length; o.dispatchEvent(new Event('input', { bubbles: true })); }
  else o.blur();
});
// Tiêu đề phía trên mỗi bên
const henTD = {};
document.querySelectorAll('[data-td]').forEach(o => o.addEventListener('input', () => { const k = o.dataset.td, v = o.value.trim().slice(0, 60); clearTimeout(henTD[k]); henTD[k] = setTimeout(() => { henTD[k] = 0; luuCD({ [k]: v }, 'Đã lưu tiêu đề'); }, 700); }));
document.querySelector('.nd-tt-luoi').addEventListener('input', ev => {
  const o = ev.target.closest('[data-ttten]'); if (!o) return;
  o.rows = Math.max(1, o.value.split('\n').length);
  const [k] = o.dataset.ttten.split('|');
  clearTimeout(henTen[k]); henTen[k] = setTimeout(() => {
    henTen[k] = 0;
    const o2 = [...document.querySelectorAll(`[data-ttten^="${k}|"]`)];
    const ds = cd[k].map((t, j) => ({ ...t, ten: (o2[j] ? o2[j].value : t.ten || '').trim().slice(0, 60) }));
    luuCD({ [k]: ds }, 'Đã lưu tên đơn vị');
  }, 700);
});
Object.keys(ND_O).forEach(id => $(id).addEventListener('input', () => { ndSua = true; }));
document.querySelector('#khoiND .seg').addEventListener('click', ev => { const b = ev.target.closest('[data-nn]'); if (b && b.dataset.nn !== cd.ngon_ngu) luuCD({ ngon_ngu: b.dataset.nn }, b.dataset.nn === 'zh' ? 'Màn LED chuyển tiêu đề sang tiếng Trung' : 'Màn LED chuyển tiêu đề sang tiếng Việt'); });
let henGiay = 0;
const luuGiay = () => { clearTimeout(henGiay); const g = Math.max(3, Math.min(120, parseInt($('doiGiay').value, 10) || 8)); if (g === cd.doi_giay) return; luuCD({ doi_giay: g }, `Màn LED đổi ngôn ngữ mỗi ${g} giây`); };
$('doiGiay').addEventListener('input', () => { clearTimeout(henGiay); if (parseInt($('doiGiay').value, 10) >= 3) henGiay = setTimeout(luuGiay, 800); });
$('doiGiay').addEventListener('change', luuGiay);
$('doiGiay').addEventListener('keydown', ev => { if (ev.key === 'Enter') luuGiay(); });
$('luuND').onclick = async () => {
  const v = {}; for (const [id, k] of Object.entries(ND_O)) { const t = $(id).value.trim(); if (!t) { bao('Chưa điền đủ các dòng. Ô trống sẽ làm màn LED thiếu chữ.', true); $(id).focus(); return; } v[k] = t; }
  v.doi_giay = Math.max(3, Math.min(120, parseInt($('doiGiay').value, 10) || 8)); clearTimeout(henGiay);
  ndSua = false; await luuCD(v, 'Đã lưu, màn LED cập nhật ngay'); veND(true);
};
$('hoanND').onclick = () => veND(true);
$('ndLogo').addEventListener('click', async ev => {
  const d = ev.target.closest('[data-lg0]'); if (d) { luuCD({ ['logo_' + d.dataset.lg0]: '' }, 'Đã dùng lại logo mặc định'); return; }
  const b = ev.target.closest('[data-lg]'); if (!b) return;
  const f = await chonFile('fAnh'); if (!f) return;
  bao('Đang tải logo lên…');
  const url = await lam(async () => { const r = await xuLyLogo(f); return len(r.blob, 'webp', 'image/webp'); });
  if (url) luuCD({ ['logo_' + b.dataset.lg]: url }, 'Đã đổi logo trên màn LED');
});

// ---------- Tài khoản lễ tân (đăng nhập bằng mã) ----------
let dsLT = [];
const LINK_LT = new URL('le-tan.html', location.href).href;
const chep = async (txt, ok) => { try { await navigator.clipboard.writeText(txt); bao(ok); } catch { bao('Không chép được, hãy bôi đen rồi chép tay.', true); } };
const maDep = m => String(m).replace(/^(\d{3})(\d{3})$/, '$1 $2');
function veLT() {
  $('nLt').textContent = dsLT.length;
  $('ltLink').textContent = LINK_LT;
  const tg = t => { const d = new Date(t); return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }); };
  $('ltDs').innerHTML = dsLT.length ? dsLT.map(l => `<li>
      <b>${e(l.ten)}</b>
      <span class="lt-ma" title="Mã đăng nhập">${maDep(l.ma)}</span>
      <span class="lt-tt${l.so_may ? ' on' : ''}">${l.so_may ? `Đang dùng${l.so_may > 1 ? ` trên ${l.so_may} máy` : ''}` : l.lan_cuoi ? 'Dùng lần cuối ' + tg(l.lan_cuoi) : 'Chưa đăng nhập'}</span>
      <span class="lt-nut"><button class="nut be" data-lt="nhan" data-id="${e(l.id)}">Chép lời nhắn</button><button class="nut be" data-lt="ma" data-id="${e(l.id)}">Đổi mã</button><button class="nut be canh" data-lt="xoa" data-id="${e(l.id)}">Xóa</button></span>
    </li>`).join('') : '<li class="rong">Chưa có lễ tân nào. Nhập họ tên ở trên để tạo mã đăng nhập.</li>';
}
async function taiLT() { try { dsLT = kq(await sb.rpc('ck_lt_ds')) || []; veLT(); } catch (x) { if (tab === 'lt') bao(loiVN(x), true); } }
$('ltChep').onclick = () => chep(LINK_LT, 'Đã chép link trang lễ tân');
$('ltForm').addEventListener('submit', async ev => {
  ev.preventDefault(); const o = $('ltTen'), ten = o.value.trim(); if (!ten) { o.focus(); return; }
  try { const l = kq(await sb.rpc('ck_lt_them', { p_ten: ten })); o.value = ''; bao(`Đã tạo mã ${maDep(l.ma)} cho ${l.ten}`); await taiLT(); o.focus(); } catch (x) { bao(loiVN(x), true); }
});
$('ltDs').addEventListener('click', async ev => {
  const b = ev.target.closest('[data-lt]'); if (!b) return; const l = dsLT.find(x => x.id === b.dataset.id); if (!l) return;
  if (b.dataset.lt === 'nhan') return chep(`Chào ${l.ten}, đây là thông tin đăng nhập trang lễ tân check-in Kỷ niệm 3 năm CLB Tiếng Trung ICTU:\nLink: ${LINK_LT}\nMã đăng nhập: ${l.ma}`, `Đã chép lời nhắn cho ${l.ten}, dán vào Zalo hoặc Messenger để gửi`);
  if (b.dataset.lt === 'ma') {
    if (!await xacNhan({ tieuDe: `Đổi mã của ${l.ten}?`, noiDung: 'Mã cũ hết hiệu lực, máy đang dùng mã cũ bị đăng xuất ngay. Nhớ gửi mã mới cho bạn ấy.', nut: 'Đổi mã' })) return;
    try { const m = kq(await sb.rpc('ck_lt_doi_ma', { p_id: l.id })); bao(`Mã mới của ${l.ten}: ${maDep(m)}`); taiLT(); } catch (x) { bao(loiVN(x), true); }
  }
  if (b.dataset.lt === 'xoa') {
    if (!await xacNhan({ tieuDe: `Xóa lễ tân ${l.ten}?`, noiDung: 'Mã đăng nhập bị thu hồi, máy đang dùng bị đăng xuất ngay. Các lượt check-in đã làm vẫn giữ nguyên.', nut: 'Xóa', nguyHiem: true })) return;
    try { kq(await sb.rpc('ck_lt_xoa', { p_id: l.id })); bao(`Đã xóa ${l.ten}`); taiLT(); } catch (x) { bao(loiVN(x), true); }
  }
});
setInterval(() => { if (tab === 'lt' && !document.hidden && sb) taiLT(); }, 15000);

// ---------- Tab, đồng bộ ----------
function veTat() { veDk(); veKh(); veLed(); }
document.querySelector('.tab').addEventListener('click', ev => {
  const b = ev.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab;
  document.querySelectorAll('.tab button').forEach(x => { x.classList.toggle('chon', x === b); x.setAttribute('aria-selected', x === b); });
  ['dk', 'kh', 'led', 'lt'].forEach(t => { $('tab-' + t).hidden = t !== tab; });
  if (tab === 'lt') taiLT();
  try { history.replaceState(null, '', '#' + tab); } catch {}
});
async function taiHet() {
  const [a, b] = await Promise.all([sb.from('ck_khach').select(COT), sb.from('ck_cai_dat').select('*').eq('id', 1).single()]);
  ds = kq(a); cd = kq(b); sapXep(); veTat();
}

(async () => {
  try {
    if (!window.supabase || !CH.SUPABASE_URL) throw new Error('Không tải được thư viện kết nối. Kiểm tra mạng rồi tải lại trang.');
    sb = window.supabase.createClient(CH.SUPABASE_URL, CH.SUPABASE_KEY);
    const { data: { session } } = await sb.auth.getSession();
    if (!session) { document.body.innerHTML = '<div class="ngoai"><h1>Cần đăng nhập</h1><p>Mở trang quản trị CLB, đăng nhập bằng tài khoản Ban Chủ nhiệm, rồi quay lại trang này.</p><a class="nut chinh" href="../">Mở trang quản trị</a></div>'; return; }
    const ok = kq(await sb.rpc('co_quyen', { k: 'su_kien' }));
    // Ủy viên (lễ tân) chỉ dùng trang lễ tân: tự chuyển sang trang lễ tân
    const qt = await sb.rpc('ck_quan_tri');
    if (ok && !qt.error && qt.data === false) { location.replace('le-tan.html'); return; }
    if (!ok) { document.body.innerHTML = '<div class="ngoai"><h1>Tài khoản chưa có quyền</h1><p>Tài khoản này chưa được giao quyền "Sự kiện". Nhờ Chủ nhiệm bật quyền trong mục phân quyền, rồi tải lại trang.</p><a class="nut" href="../">Về trang quản trị</a></div>'; return; }
    await taiHet();
  } catch (x) { document.body.innerHTML = `<div class="ngoai"><h1>Chưa mở được trang</h1><p>${e(loiVN(x))}</p><a class="nut" href="">Tải lại</a></div>`; return; }
  taiLT();
  const h = (location.hash || '').slice(1); if (['kh', 'led', 'lt'].includes(h)) document.querySelector(`[data-tab="${h}"]`).click();
  // Live chat với lễ tân: tin mới khi đang ở tab khác thì hiện số đỏ trên tab "Điều khiển"
  if (window.CK_CHAT) {
    const chat = CK_CHAT.gan({ sb, trang: 'quan_tri', vung: $('chatQT'), coXoa: true,
      nhanh: ['Đã nhận', 'Chuẩn bị đón khách VIP', 'Lễ tân ra cổng đón khách', 'Tạm dừng check-in', 'Tiếp tục check-in'],
      hien: () => tab === 'dk', onDem: n => { $('nChat').hidden = !n; $('nChat').textContent = n; } });
    document.querySelector('.tab').addEventListener('click', () => { if (tab === 'dk') chat.daDoc(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && tab === 'dk') chat.daDoc(); });
  }
  sb.channel('ck-qt')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ck_khach' }, p => {
      if (p.eventType === 'DELETE') ds = ds.filter(k => k.id !== p.old.id);
      else { const i = ds.findIndex(k => k.id === p.new.id); if (i < 0) ds.push(p.new); else ds[i] = { ...ds[i], ...p.new }; sapXep(); }
      veDk(); veKh();
    })
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'ck_cai_dat' }, p => { cd = { ...cd, ...p.new }; veLed(); veDk(); })
    .subscribe(st => { if (st === 'SUBSCRIBED') taiHet().catch(() => {}); });
  const kenh = sb.channel('ck-led-tt', { config: { broadcast: { self: false } } });
  kenh.on('broadcast', { event: 'tt' }, ({ payload }) => { led = { ...payload, nhan: Date.now() }; veLedTT(); })
    .subscribe(st => { if (st === 'SUBSCRIBED') kenh.send({ type: 'broadcast', event: 'hoi', payload: {} }); });
  setInterval(veLedTT, 3000);
})();
})();
