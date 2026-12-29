// Hộp xác nhận cùng giao diện trang, thay cho hộp confirm của trình duyệt.
// xacNhan({ tieuDe, noiDung, nut, huy, nguyHiem, go }) → Promise<boolean>. "go": chữ người dùng phải gõ lại mới bấm được.
(() => {
'use strict';
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
window.xacNhan = (o = {}) => new Promise(ok => {
  const truoc = document.activeElement;
  const n = document.createElement('div');
  n.className = 'chan xn-chan';
  n.innerHTML = `<div class="the-chan xn" role="alertdialog" aria-modal="true" aria-labelledby="xnT" aria-describedby="xnN">
    <div class="xn-icon${o.nguyHiem ? ' nguy' : ''}" aria-hidden="true">${o.nguyHiem
      ? '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z"/></svg>'
      : '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.8L3 8"/><path d="M3 3v5h5"/></svg>'}</div>
    <h2 id="xnT">${e(o.tieuDe || 'Xác nhận')}</h2>
    ${o.noiDung ? `<p id="xnN">${e(o.noiDung)}</p>` : ''}
    ${o.go ? `<label class="xn-go"><span>Gõ <b>${e(o.go)}</b> để xác nhận</span><input autocomplete="off" spellcheck="false"></label>` : ''}
    <div class="xn-nut"><button class="nut nhe" data-x="0">${e(o.huy || 'Hủy')}</button><button class="nut ${o.nguyHiem ? 'nguy' : 'chinh'}" data-x="1"${o.go ? ' disabled' : ''}>${e(o.nut || 'Đồng ý')}</button></div>
  </div>`;
  document.body.appendChild(n);
  const dong = v => { n.remove(); document.removeEventListener('keydown', phim, true); try { truoc?.focus({ preventScroll: true }); } catch {} ok(v); };
  const nOk = n.querySelector('[data-x="1"]'), o2 = n.querySelector('.xn-go input');
  const phim = ev => {
    if (ev.key === 'Escape') { ev.stopPropagation(); ev.preventDefault(); dong(false); }
    else if (ev.key === 'Enter' && !nOk.disabled && (document.activeElement === o2 || document.activeElement === nOk)) { ev.preventDefault(); dong(true); }
    else if (ev.key === 'Tab') { const b = [...n.querySelectorAll('button:not([disabled]),input')], i = b.indexOf(document.activeElement); ev.preventDefault(); b[(i + (ev.shiftKey ? b.length - 1 : 1)) % b.length].focus(); }
  };
  document.addEventListener('keydown', phim, true);
  if (o2) o2.oninput = () => { nOk.disabled = o2.value.trim().toUpperCase() !== String(o.go).toUpperCase(); };
  n.addEventListener('click', ev => { const b = ev.target.closest('[data-x]'); if (b) dong(b.dataset.x === '1'); else if (ev.target === n) dong(false); });
  (o2 || (o.nguyHiem ? n.querySelector('[data-x="0"]') : nOk)).focus();
});
})();
