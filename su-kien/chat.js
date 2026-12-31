// Live chat giữa lễ tân và quản trị (thay bộ đàm). Dùng chung cho le-tan.html và quan-tri.html.
// CK_CHAT.gan({ sb, trang: 'le_tan' | 'quan_tri', vung: phần tử chứa khung chat, nhanh: [câu gửi nhanh],
//               coXoa: có nút xóa tin, hien: () => khung có đang hiện không, onDem: n => số tin chưa đọc })
(() => {
'use strict';
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gio = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const NHAN = { le_tan: 'Lễ tân', quan_tri: 'Quản trị' };

window.CK_CHAT = { gan(o) {
  const { sb, trang, vung } = o;
  let toi = '', tin = [], cuoi = 0, chuaDoc = 0, ac = null, dangGui = false, henXoa = 0;
  vung.innerHTML = `<div class="ct">
    <div class="ct-dau"><b>Live chat</b><span class="ct-tt" title="Kết nối"></span><span class="ct-goi">Lễ tân và quản trị</span>
      ${o.coXoa ? '<button type="button" class="ct-xoa">Xóa tin</button>' : ''}<button type="button" class="ct-dong" aria-label="Đóng khung chat" hidden>×</button></div>
    <ol class="ct-ds" aria-live="polite" aria-label="Tin nhắn"></ol>
    <div class="ct-nhanh">${(o.nhanh || []).map(c => `<button type="button" data-c="${e(c)}">${e(c)}</button>`).join('')}</div>
    <form class="ct-go"><input maxlength="500" placeholder="Nhắn cho cả đội…" aria-label="Nội dung tin nhắn" enterkeyhint="send" autocomplete="off"><button class="ct-gui">Gửi</button></form>
  </div>`;
  const laToi = m => m.uid === toi && m.trang === trang;
  const ds = vung.querySelector('.ct-ds'), o_ = vung.querySelector('.ct-go input'), tt = vung.querySelector('.ct-tt');

  const ve = () => {
    const sat = ds.scrollHeight - ds.scrollTop - ds.clientHeight < 60;
    if (!tin.length) { ds.innerHTML = '<li class="ct-rong">Chưa có tin nhắn. Gõ bên dưới để nhắn cho cả đội.</li>'; return; }
    ds.innerHTML = tin.map((m, i) => {
      const t = laToi(m), lien = i && tin[i - 1].uid === m.uid && tin[i - 1].trang === m.trang && new Date(m.luc) - new Date(tin[i - 1].luc) < 120000;
      return `<li class="${t ? 'toi' : ''}${lien ? ' lien' : ''}">${lien ? '' : `<div class="ct-ai"><b>${t ? 'Bạn' : e(m.ten)}</b><i>${NHAN[m.trang] || ''}</i><time>${gio(m.luc)}</time></div>`}<p>${e(m.noi_dung)}</p></li>`;
    }).join('');
    if (sat || (tin.length && laToi(tin[tin.length - 1]))) ds.scrollTop = ds.scrollHeight;
  };
  const tieng = () => {
    try { const A = ac || (ac = new (window.AudioContext || window.webkitAudioContext)()); if (A.state === 'suspended') A.resume();
      const t = A.currentTime + 0.02; [[988, 0], [1319, 0.13], [1760, 0.26]].forEach(([f, d]) => { const v = A.createOscillator(), g = A.createGain(); v.type = 'triangle'; v.frequency.value = f;
        g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(0.5, t + d + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.45); v.connect(g).connect(A.destination); v.start(t + d); v.stop(t + d + 0.5); }); } catch {}
    try { navigator.vibrate && navigator.vibrate([80, 60, 80]); } catch {}
  };
  const them = (rows, baoMoi) => {
    let moi = 0;
    rows.forEach(r => { if (tin.some(m => m.id === r.id)) return; tin.push(r); if (!laToi(r)) moi++; cuoi = Math.max(cuoi, r.id); });
    if (!moi && !rows.length) return;
    tin.sort((a, b) => a.id - b.id); if (tin.length > 200) tin = tin.slice(-200);
    ve();
    if (baoMoi && moi && document.hidden) { anTin += moi; document.title = '(' + anTin + ') Tin nhắn mới · ' + tieuDe; }
    if (baoMoi && moi) { tieng(); if (!(o.hien ? o.hien() : true) || document.hidden) { chuaDoc += moi; o.onDem && o.onDem(chuaDoc); } }
  };
  const taiMoi = async baoMoi => {
    if (o.doc) {   // lễ tân đăng nhập bằng mã: lấy tin qua hàm riêng
      const r = await o.doc(cuoi);
      if (r.error) { tt.className = 'ct-tt mat'; return; }
      tt.className = 'ct-tt on';
      if (cuoi && (r.moiNhat == null || r.moiNhat < cuoi)) { tin = []; cuoi = 0; const r2 = await o.doc(0); if (!r2.error) them(r2.rows || [], false); ve(); return; }
      them(r.rows || [], baoMoi); return;
    }
    const q = sb.from('ck_chat').select('id,luc,uid,ten,trang,noi_dung').order('id', { ascending: false }).limit(100);
    const { data, error } = cuoi ? await q.gt('id', cuoi) : await q;
    if (error) { tt.className = 'ct-tt mat'; return; }
    them((data || []).reverse(), baoMoi);
  };
  const taiLai = async () => { tin = []; cuoi = 0; await taiMoi(false); ve(); };

  vung.querySelector('.ct-go').addEventListener('submit', async ev => {
    ev.preventDefault(); const t = o_.value.trim(); if (!t || dangGui) return; await gui(t); });
  vung.querySelector('.ct-nhanh').addEventListener('click', ev => { const b = ev.target.closest('[data-c]'); if (b) gui(b.dataset.c); });
  async function gui(t) {
    dangGui = true; vung.querySelector('.ct-gui').disabled = true;
    const { error } = o.gui ? { error: await o.gui(t) } : await sb.rpc('ck_chat_gui', { p_noi_dung: t, p_trang: trang });
    dangGui = false; vung.querySelector('.ct-gui').disabled = false;
    if (error) { o_.value = t; o_.placeholder = 'Chưa gửi được: ' + (error.message || 'lỗi mạng'); o_.classList.add('loi'); setTimeout(() => { o_.placeholder = 'Nhắn cho cả đội…'; o_.classList.remove('loi'); }, 4000); return; }
    if (o_.value.trim() === t) o_.value = '';
    taiMoi(true);
  }
  const xoa = vung.querySelector('.ct-xoa');
  if (xoa) xoa.onclick = async () => {
    const ok = window.xacNhan ? await window.xacNhan({ tieuDe: 'Xóa hết tin nhắn?', noiDung: 'Toàn bộ tin nhắn trong khung chat sẽ bị xóa ở mọi máy. Không khôi phục được.', nut: 'Xóa hết', nguyHiem: true }) : confirm('Xóa hết tin nhắn?');
    if (!ok) return; const { error } = await sb.rpc('ck_chat_xoa'); if (!error) taiLai();
  };

  const tieuDe = document.title; let anTin = 0;
  document.addEventListener('visibilitychange', () => { if (!document.hidden && anTin) { anTin = 0; document.title = tieuDe; } });
  const moKhoa = () => { try { const A = ac || (ac = new (window.AudioContext || window.webkitAudioContext)()); if (A.state === 'suspended') A.resume(); } catch {} };
  ['pointerdown', 'keydown', 'touchstart'].forEach(k => addEventListener(k, moKhoa, { passive: true }));
  (async () => {
    if (o.toi) toi = o.toi; else try { const { data } = await sb.auth.getSession(); toi = data?.session?.user?.id || ''; } catch {}
    await taiLai();
    if (o.khongRealtime) { setInterval(() => { if (navigator.onLine && !document.hidden) taiMoi(true); }, o.chuKy || 3000); addEventListener('online', () => taiMoi(true)); return; }
    sb.channel('ck-chat-' + trang)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'ck_chat' }, p => them([p.new], true))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'ck_chat' }, () => { clearTimeout(henXoa); henXoa = setTimeout(taiLai, 300); })
      .subscribe(st => { tt.className = 'ct-tt' + (st === 'SUBSCRIBED' ? ' on' : st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' ? ' mat' : ''); if (st === 'SUBSCRIBED') taiMoi(true); });
    // Dự phòng khi Realtime trục trặc: 8 giây lấy tin mới một lần
    setInterval(() => { if (navigator.onLine && !document.hidden) taiMoi(true); }, 8000);
    addEventListener('online', () => taiMoi(true));
  })();

  return {
    daDoc() { chuaDoc = 0; o.onDem && o.onDem(0); ds.scrollTop = ds.scrollHeight; },
    tapTrung() { o_.focus(); },
    nutDong(fn) { const b = vung.querySelector('.ct-dong'); b.hidden = !fn; b.onclick = fn; },
  };
} };
})();
