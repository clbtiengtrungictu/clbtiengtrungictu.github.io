// Trang lễ tân check-in. Dùng chung tài khoản đăng nhập với trang quản trị CLB.
(() => {
'use strict';
const CH = window.CAU_HINH || {};
const KHO_ANH = 'https://tbmauxgqwnqffuoqpclm.supabase.co/storage/v1/object/public/su-kien/';
const K_HANG = 'ck_hang_v1', K_DS = 'ck_ds_v1', K_LT = 'ck_lt_phien_v1';
const $ = s => document.getElementById(s);
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bo = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
const gio = t => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
const docKho = (k, md) => { try { return JSON.parse(localStorage.getItem(k)) ?? md; } catch { return md; } };
const ghiKho = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

let sb, lt = null, ds = docKho(K_DS, []), hang = docKho(K_HANG, []), loc = 'chua', dangGui = false, ketNoi = 'dang', moId = null, henBao;

function ngoai(h) { document.body.innerHTML = `<div class="ngoai">${h}</div>`; }
if (window.top !== window.self) { ngoai('<h1>Không mở được trong khung</h1><p>Hãy mở trang này trong cửa sổ riêng.</p>'); return; }

const anhSrc = l => (/^anh\/[a-z0-9-]+\.(jpg|png|webp)$/.test(l) || (l || '').startsWith(KHO_ANH)) ? l : '';
const chuDau = t => { const w = String(t).replace(/^(CLB|TS\.|ThS\.|Ông|Bà|Anh|Chị|BCH)\s+/i, '').trim().split(/\s+/); return e((w[0] || '?')[0].toUpperCase()); };
const anh = k => { const s = anhSrc(k.logo); return s ? `<img src="${e(s)}" alt="" loading="lazy" style="background:${/^#[0-9a-f]{6}$/.test(k.logo_nen) ? k.logo_nen : '#fff'}">` : chuDau(k.ten); };
const choGui = id => hang.some(h => h.id === id);
const apHang = () => { for (const h of hang) { const k = ds.find(x => x.id === h.id); if (k && !k.den_luc) k.den_luc = h.luc; } };

const ICON_CI = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-3.9 3.1-7 7-7 1.4 0 2.7.4 3.8 1.1"/><path d="M15.5 18.5l2 2 4-4"/></svg>';
const ICON_TICH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
// ---------- Danh sách ----------
function ve() {
  const q = bo($('o').value.trim());
  const den = ds.filter(k => k.den_luc).length;
  $('den').textContent = den; $('tong').textContent = ds.length;
  $('nChua').textContent = ds.length - den; $('nDa').textContent = den;
  $('xoaTim').hidden = !q;
  let l = ds;
  if (q) l = l.filter(k => bo(k.ten + ' ' + k.don_vi + ' ' + k.ten_chay).includes(q));
  else if (loc === 'chua') l = l.filter(k => !k.den_luc);
  else if (loc === 'da') l = l.filter(k => k.den_luc).sort((a, b) => b.den_luc.localeCompare(a.den_luc));
  document.querySelectorAll('.loc button').forEach(b => { b.classList.toggle('chon', !q && b.dataset.loc === loc); b.setAttribute('aria-selected', !q && b.dataset.loc === loc); });
  $('ds').innerHTML = l.map(k => {
    const cho = choGui(k.id);
    const tt = cho ? '<span class="tt-o cho">Chờ gửi</span>' : k.den_luc ? '<span class="tt-o da">Đã đến</span>' : '<span class="tt-o">Chưa đến</span>';
    const tac = k.den_luc ? `<span class="da-luc">${ICON_TICH}${gio(k.den_luc)}</span>` : `<button class="nut-ci" data-ci="${e(k.id)}" aria-label="Check-in ${e(k.ten)}">${ICON_CI}Check-in</button>`;
    return `<li class="${k.den_luc ? 'da-den' : ''}"><button class="chinh-o" data-id="${e(k.id)}"><span class="anh">${anh(k)}</span><span class="ttin"><b>${e(k.ten)}${k.vi_tri === 'vip' ? '<i>VIP</i>' : ''}</b><span>${e(k.don_vi || k.nhom)}</span></span></button>${tt}<span class="tac">${tac}</span></li>`;
  }).join('');
  const r = $('rong');
  r.hidden = l.length > 0;
  r.textContent = q ? `Không thấy khách nào khớp "${$('o').value.trim()}". Thử gõ một phần tên khác.` : loc === 'chua' ? 'Tất cả khách mời đã đến.' : loc === 'da' ? 'Chưa có khách nào check-in.' : 'Danh sách khách mời đang trống.';
  if (moId) moThe(moId, true);
}

async function taiDs() {
  const { data, error } = await sb.from('ck_khach').select('id,ten,nhom,don_vi,ten_chay,vi_tri,thu_tu,logo,logo_nen,den_luc').order('vi_tri').order('thu_tu');
  if (error) throw error;
  const thu = { vip: 0, trai: 1, phai: 2 };
  ds = data.sort((a, b) => thu[a.vi_tri] - thu[b.vi_tri] || a.thu_tu - b.thu_tu);
  apHang(); ghiKho(K_DS, ds); ve();
}

// ---------- Gọi máy chủ: tài khoản CLB hoặc lễ tân đăng nhập bằng mã ----------
const api = {
  vao: (id, luc) => lt ? sb.rpc('ck_lt_check_in', { p_phien: lt.phien, p_id: id, p_luc: luc }) : sb.rpc('ck_vao', { p_id: id, p_luc: luc }),
  huy: id => lt ? sb.rpc('ck_lt_huy', { p_phien: lt.phien, p_id: id }) : sb.rpc('ck_huy', { p_id: id }),
  chao: id => lt ? sb.rpc('ck_lt_chao_lai', { p_phien: lt.phien, p_id: id }) : sb.rpc('ck_lenh', { p_loai: 'chao_lai', p_id: id }),
};
const hetPhien = er => /Phiên đăng nhập lễ tân/i.test(er?.message || '');
function dangXuat(bao) { try { localStorage.removeItem(K_LT); } catch {} if (bao) sessionStorage.setItem('ck_lt_bao', bao); location.reload(); }

// Hộp nhập mã đăng nhập lễ tân. Trả về { phien, id, ten } khi đăng nhập xong.
async function dangNhapMa() {
  const cu = docKho(K_LT, null);
  if (cu?.phien) {
    const { data, error } = await sb.rpc('ck_lt_ai', { p_phien: cu.phien });
    if (!error) { cu.ten = data.ten; cu.id = data.id; ghiKho(K_LT, cu); return cu; }
    if (loiMang(error)) return cu;   // mất mạng: tạm tin phiên đã lưu
    try { localStorage.removeItem(K_LT); } catch {}
  }
  return new Promise(xong => {
    const n = document.createElement('div');
    n.className = 'chan lt-chan';
    const baoTruoc = sessionStorage.getItem('ck_lt_bao') || ''; sessionStorage.removeItem('ck_lt_bao');
    n.innerHTML = `<form class="the-chan lt-dn" role="dialog" aria-modal="true" aria-labelledby="ltT" novalidate>
      <h2 id="ltT">Đăng nhập lễ tân</h2>
      <p>Nhập mã 6 số ban tổ chức đã gửi cho bạn.</p>
      <div class="lt-o" role="group" aria-label="Mã đăng nhập 6 số">${[0, 1, 2, 3, 4, 5].map(i => `<input inputmode="numeric" pattern="[0-9]*" maxlength="1" aria-label="Số thứ ${i + 1}"${i ? '' : ' autocomplete="one-time-code"'}>`).join('')}</div>
      <p class="lt-loi" id="ltLoi" role="alert">${e(baoTruoc)}</p>
      <button class="nut chinh" id="ltVao">Vào trang lễ tân</button>
    </form>`;
    document.body.appendChild(n); document.body.classList.add('chua-dn');
    const os = [...n.querySelectorAll('.lt-o input')], loi = n.querySelector('#ltLoi'), nut = n.querySelector('#ltVao'), form = n.querySelector('form');
    const ma = () => os.map(x => x.value).join('');
    const dien = (tu, chu) => { chu = chu.replace(/\D/g, ''); let i = tu; for (const c of chu) { if (i > 5) break; os[i++].value = c; } os[Math.min(i, 5)].focus(); if (ma().length === 6) form.requestSubmit(); };
    os.forEach((x, i) => {
      x.addEventListener('input', () => { const v = x.value.replace(/\D/g, ''); loi.textContent = ''; if (v.length > 1) { x.value = ''; dien(i, v); return; } x.value = v; if (v && i < 5) os[i + 1].focus(); if (ma().length === 6) form.requestSubmit(); });
      x.addEventListener('keydown', ev => {
        if (ev.key === 'Backspace' && !x.value && i) { os[i - 1].value = ''; os[i - 1].focus(); ev.preventDefault(); }
        else if (ev.key === 'ArrowLeft' && i) os[i - 1].focus(); else if (ev.key === 'ArrowRight' && i < 5) os[i + 1].focus();
      });
      x.addEventListener('paste', ev => { ev.preventDefault(); dien(i, (ev.clipboardData || window.clipboardData).getData('text')); });
      x.addEventListener('focus', () => x.select());
    });
    setTimeout(() => os[0].focus(), 50);
    let dangKiem = false;
    form.addEventListener('submit', async ev => {
      ev.preventDefault(); if (dangKiem) return;
      if (!/^\d{6}$/.test(ma())) { loi.textContent = 'Mã gồm đúng 6 chữ số.'; os[Math.min(ma().length, 5)].focus(); return; }
      dangKiem = true; nut.disabled = true; nut.textContent = 'Đang kiểm tra…';
      const { data, error } = await sb.rpc('ck_lt_vao', { p_ma: ma() });
      dangKiem = false; nut.disabled = false; nut.textContent = 'Vào trang lễ tân';
      if (error || data?.loi) { loi.textContent = error ? (loiMang(error) ? 'Chưa có mạng, kiểm tra Wi-Fi hoặc 4G rồi thử lại.' : error.message) : data.loi; os.forEach(x => { x.value = ''; }); n.querySelector('.lt-o').classList.add('sai'); setTimeout(() => n.querySelector('.lt-o').classList.remove('sai'), 400); os[0].focus(); return; }
      ghiKho(K_LT, data); n.remove(); document.body.classList.remove('chua-dn'); xong(data);
    });
  });
}

// ---------- Kết nối ----------
const loiMang = er => !navigator.onLine || /fetch|network|load failed|timeout|abort/i.test(er?.message || '') || (er?.status >= 500);
function veMang() {
  const m = $('mang'), n = hang.length;
  if (!navigator.onLine || ketNoi === 'mat') { m.hidden = false; m.className = 'mang loi'; m.textContent = `Mất kết nối, đang thử lại${n ? ` · ${n} lượt check-in đang chờ gửi` : ''}. Cứ check-in bình thường, máy sẽ tự gửi khi có mạng.`; }
  else if (n) { m.hidden = false; m.className = 'mang'; m.textContent = `Đang gửi ${n} lượt check-in còn chờ…`; }
  else m.hidden = true;
}

async function guiBu() {
  if (dangGui || !hang.length) return veMang();
  dangGui = true;
  try {
    while (hang.length) {
      const h = hang[0];
      const { error } = await api.vao(h.id, h.luc);
      if (error) {
        if (loiMang(error)) { ketNoi = 'mat'; break; }
        if (hetPhien(error)) { dangXuat('Mã đăng nhập đã bị đổi hoặc thu hồi. Nhập mã mới để gửi tiếp các lượt check-in đang chờ.'); return; }
        hang.shift(); ghiKho(K_HANG, hang);
        const k = ds.find(x => x.id === h.id); bao(`Không gửi được check-in${k ? ' của ' + k.ten : ''}: ${error.message}`, true);
        if (/quyền/i.test(error.message)) break;
        continue;
      }
      ketNoi = 'on'; hang.shift(); ghiKho(K_HANG, hang);
    }
  } finally { dangGui = false; veMang(); ve(); }
}

// ---------- Thao tác ----------
async function checkIn(id) {
  const k = ds.find(x => x.id === id); if (!k || k.den_luc) return;
  const luc = new Date().toISOString();
  k.den_luc = luc; dongThe(); ve();
  const { data, error } = await api.vao(id, luc);
  if (error) {
    if (hetPhien(error)) { hang.push({ id, luc }); ghiKho(K_HANG, hang); dangXuat('Mã đăng nhập đã bị đổi hoặc thu hồi. Nhập mã mới, lượt check-in vừa rồi sẽ được gửi tiếp.'); return; }
    if (loiMang(error)) { hang.push({ id, luc }); ghiKho(K_HANG, hang); ketNoi = 'mat'; veMang(); ve(); bao(`Đã ghi ${k.ten}. Máy sẽ tự gửi khi có mạng.`); return; }
    k.den_luc = null; ve(); bao(error.message, true); return;
  }
  ketNoi = 'on'; veMang();
  if (data?.da_den) { k.den_luc = data.luc; ve(); bao(`${k.ten} đã được check-in trước đó lúc ${gio(data.luc)}.`); return; }
  k.den_luc = data?.luc || luc; ghiKho(K_DS, ds); ve();
  bao(`Đã check-in ${k.ten}`, false, 'Hoàn tác', () => huy(id, true));
}

async function huy(id, nhanh) {
  const k = ds.find(x => x.id === id); if (!k) return;
  if (choGui(id)) { hang = hang.filter(h => h.id !== id); ghiKho(K_HANG, hang); k.den_luc = null; dongThe(); veMang(); ve(); bao(`Đã hoàn tác ${k.ten}`); return; }
  if (!nhanh && !await xacNhan({ tieuDe: `Hoàn tác check-in của ${k.ten}?`, noiDung: 'Khách sẽ trở về "Chưa đến" và ô trên màn LED tắt sáng.', nut: 'Hoàn tác' })) return;
  const { error } = await api.huy(id);
  if (error) {
    if (hetPhien(error)) return dangXuat('Mã đăng nhập đã bị đổi hoặc thu hồi.'); bao(loiMang(error) ? 'Cần có mạng để hoàn tác. Thử lại sau ít giây.' : error.message, true); return; }
  k.den_luc = null; ghiKho(K_DS, ds); dongThe(); ve(); bao(`Đã hoàn tác ${k.ten}`);
}

async function chaoLai(id) {
  const k = ds.find(x => x.id === id); if (!k) return;
  const { error } = await api.chao(id);
  if (error) {
    if (hetPhien(error)) return dangXuat('Mã đăng nhập đã bị đổi hoặc thu hồi.'); bao(loiMang(error) ? 'Cần có mạng để chào lại.' : error.message, true); return; }
  dongThe(); bao(`Màn LED sẽ chào lại ${k.ten}`);
}

// ---------- Thẻ xác nhận ----------
function moThe(id, capNhat) {
  const k = ds.find(x => x.id === id); if (!k) return dongThe();
  moId = id;
  $('cAnh').innerHTML = anh(k); $('cTen').textContent = k.ten; $('cDv').textContent = k.don_vi || k.nhom;
  const tt = $('cTt'), n = $('cNut');
  if (choGui(id)) { tt.className = 'c-tt'; tt.textContent = `Đã ghi lúc ${gio(k.den_luc)}, đang chờ gửi`; n.innerHTML = '<button class="nut canh" data-a="huy">Hoàn tác</button><button class="nut nhe" data-a="dong">Đóng</button>'; }
  else if (k.den_luc) { tt.className = 'c-tt da'; tt.textContent = `Đã check-in lúc ${gio(k.den_luc)}`; n.innerHTML = '<button class="nut" data-a="chao">Chào lại trên màn LED</button><button class="nut canh" data-a="huy">Hoàn tác check-in</button><button class="nut nhe" data-a="dong">Đóng</button>'; }
  else { tt.className = 'c-tt'; tt.textContent = k.vi_tri === 'vip' ? 'Khách VIP' : ''; n.innerHTML = '<button class="nut chinh" data-a="vao">Check-in</button><button class="nut nhe" data-a="dong">Hủy</button>'; }
  $('chan').hidden = false;
  if (!capNhat) n.querySelector('button')?.focus();
}
function dongThe() { moId = null; $('chan').hidden = true; }

function bao(chu, loi, nut, fn) {
  clearTimeout(henBao);
  const b = $('bao'), bn = $('baoNut');
  b.className = 'bao' + (loi ? ' loi' : ''); $('baoChu').textContent = chu;
  bn.hidden = !nut; bn.textContent = nut || ''; bn.onclick = nut ? () => { b.hidden = true; fn(); } : null;
  b.hidden = false; henBao = setTimeout(() => { b.hidden = true; }, nut ? 8000 : 4000);
}

// ---------- Khởi động ----------
(async () => {
  try {
    if (!window.supabase || !CH.SUPABASE_URL) throw new Error('Không tải được thư viện kết nối. Kiểm tra mạng rồi tải lại trang.');
    sb = window.supabase.createClient(CH.SUPABASE_URL, CH.SUPABASE_KEY);
    const { data: { session } } = await sb.auth.getSession();
    // Tài khoản CLB có quyền "Sự kiện" thì vào thẳng; không thì đăng nhập bằng mã lễ tân
    let coTK = false;
    if (session && !docKho(K_LT, null)) {
      if (!navigator.onLine) coTK = true;
      else { const { data: ok, error } = await sb.rpc('co_quyen', { k: 'su_kien' }); coTK = !error && !!ok; }
    }
    if (!coTK) lt = await dangNhapMa();
  } catch (x) { ngoai(`<h1>Chưa mở được trang</h1><p>${e(x.message)}</p><button class="nut" id="tl">Tải lại</button>`); document.getElementById('tl').onclick = () => location.reload(); return; }

  apHang(); ve(); veMang();
  // Khung chat ghim bên phải nằm ngay dưới thanh tiêu đề, dù thanh cao bao nhiêu
  const doCao = () => document.documentElement.style.setProperty('--dau-cao', document.querySelector('.dau').offsetHeight + 'px');
  addEventListener('resize', doCao); setTimeout(doCao, 0);
  if (lt) {
    const t = document.querySelector('.tieu');
    const b = document.createElement('button'); b.className = 'ra-lt'; b.type = 'button';
    b.innerHTML = `Lễ tân: <b>${e(lt.ten)}</b> · Đăng xuất`;
    b.onclick = async () => { if (!await xacNhan({ tieuDe: 'Đăng xuất khỏi trang lễ tân?', noiDung: 'Lần sau vào lại cần nhập mã đăng nhập.', nut: 'Đăng xuất' })) return; sb.rpc('ck_lt_ra', { p_phien: lt.phien }).then(() => dangXuat(), () => dangXuat()); };
    t.querySelector('span').appendChild(b);
    // 30 giây kiểm tra mã một lần: bị đổi mã hoặc xóa thì đăng xuất ngay
    setInterval(async () => { if (!navigator.onLine) return; const { error } = await sb.rpc('ck_lt_ai', { p_phien: lt.phien }); if (error && hetPhien(error)) dangXuat('Mã đăng nhập đã bị đổi hoặc thu hồi. Nhập mã mới để tiếp tục.'); }, 30000);
  }
  // Live chat với quản trị (thay bộ đàm)
  if (window.CK_CHAT) {
    const rong = matchMedia('(min-width:1100px)'), dock = $('chatDock');
    const maLT = lt ? {
      toi: lt.id, khongRealtime: true, chuKy: 3000,
      doc: async sau => { const { data, error } = await sb.rpc('ck_lt_chat_doc', { p_phien: lt.phien, p_sau: sau }); if (error) { if (hetPhien(error)) dangXuat('Mã đăng nhập đã bị đổi hoặc thu hồi.'); return { error }; } return { rows: data.ds, moiNhat: data.moi_nhat }; },
      gui: async t => (await sb.rpc('ck_lt_chat_gui', { p_phien: lt.phien, p_noi_dung: t })).error,
    } : {};
    const chat = CK_CHAT.gan({ sb, trang: 'le_tan', vung: dock, ...maLT,
      nhanh: ['Đã nhận', 'Khách VIP vừa tới', 'Cần thêm người ở bàn lễ tân', 'Không tìm thấy tên khách', 'Màn LED chưa chào'],
      hien: () => rong.matches || dock.classList.contains('mo'), onDem: n => { $('chatDem').hidden = !n; $('chatDem').textContent = n; } });
    $('chatNut').onclick = () => { dock.classList.add('mo'); chat.daDoc(); };
    chat.nutDong(() => dock.classList.remove('mo'));
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (rong.matches || dock.classList.contains('mo'))) chat.daDoc(); });
  }
  $('o').addEventListener('input', ve);
  $('xoaTim').onclick = () => { $('o').value = ''; ve(); $('o').focus(); };
  document.querySelector('.loc').addEventListener('click', ev => { const b = ev.target.closest('[data-loc]'); if (!b) return; loc = b.dataset.loc; $('o').value = ''; ve(); });
  $('ds').addEventListener('click', ev => { const c = ev.target.closest('[data-ci]'); if (c) { c.disabled = true; checkIn(c.dataset.ci).finally(() => { $('o').value = ''; ve(); }); return; } const b = ev.target.closest('[data-id]'); if (b) moThe(b.dataset.id); });
  $('cNut').addEventListener('click', ev => {
    const a = ev.target.closest('[data-a]')?.dataset.a, id = moId; if (!a) return;
    if (a === 'vao') { ev.target.disabled = true; checkIn(id).finally(() => { $('o').value = ''; ve(); }); }
    else if (a === 'huy') huy(id); else if (a === 'chao') chaoLai(id); else dongThe();
  });
  $('chan').addEventListener('click', ev => { if (ev.target.id === 'chan') dongThe(); });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && moId) dongThe();
    if (ev.key === 'Enter' && document.activeElement === $('o')) { const b = $('ds').querySelector('[data-id]'); if (b && $('ds').children.length === 1) moThe(b.dataset.id); }
  });
  addEventListener('online', () => { ketNoi = 'dang'; guiBu(); taiDs().catch(() => {}); });
  addEventListener('offline', veMang);

  try { await taiDs(); ketNoi = 'on'; } catch (x) { ketNoi = loiMang(x) ? 'mat' : 'on'; if (!loiMang(x)) bao(x.message, true); }
  veMang(); guiBu();

  sb.channel('le-tan').on('postgres_changes', { event: '*', schema: 'public', table: 'ck_khach' }, p => {
    if (p.eventType === 'DELETE') ds = ds.filter(k => k.id !== p.old.id);
    else {
      const r = p.new, i = ds.findIndex(k => k.id === r.id);
      if (choGui(r.id) && !r.den_luc) r.den_luc = hang.find(h => h.id === r.id).luc;
      if (i < 0) taiDs().catch(() => {}); else ds[i] = { ...ds[i], ...r };
    }
    ghiKho(K_DS, ds); ve();
  }).subscribe(st => { if (st === 'SUBSCRIBED') { ketNoi = 'on'; guiBu(); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') ketNoi = 'mat'; veMang(); });

  // Dự phòng: 5 giây thử gửi bù, 20 giây tải lại danh sách
  setInterval(guiBu, 5000);
  setInterval(() => { if (navigator.onLine && !document.hidden) taiDs().then(() => { if (ketNoi === 'mat' && !hang.length) { ketNoi = 'on'; veMang(); } }).catch(er => { if (loiMang(er)) { ketNoi = 'mat'; veMang(); } }); }, 20000);
})();
})();
