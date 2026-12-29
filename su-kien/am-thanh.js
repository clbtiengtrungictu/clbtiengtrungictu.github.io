// Hiệu ứng âm thanh cho lời chào trên màn LED, tạo bằng Web Audio (không cần file).
// Dùng chung cho màn LED và nút "Nghe thử" ở trang quản trị.
(() => {
'use strict';
let A = null, tong = null, on = null;
const ctx = () => {
  const cc = typeof C !== 'undefined' ? C : null;   // màn LED: dùng chung bộ âm thanh với tiếng ding dong
  if (cc && cc.ac) A = cc.ac;
  if (!A) { A = new (window.AudioContext || window.webkitAudioContext)(); if (cc) cc.ac = A; }
  if (A.state === 'suspended') A.resume().catch(() => {});
  return A;
};
const ra = () => {
  const a = ctx();
  if (!tong || tong.context !== a) {
    tong = a.createGain(); tong.gain.value = 0.9;
    const nen = a.createDynamicsCompressor(); nen.threshold.value = -14; nen.ratio.value = 4;
    tong.connect(nen); nen.connect(a.destination);
  }
  return tong;
};
const nhieu = () => {
  const a = ctx();
  if (!on || on.sampleRate !== a.sampleRate) {
    on = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = on.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return on;
};
const lia = (a, x) => { if (!a.createStereoPanner) return null; const p = a.createStereoPanner(); p.pan.value = x; return p; };
const noi = (...n) => { for (let i = 0; i < n.length - 1; i++) if (n[i] && n[i + 1]) n[i].connect(n[i + 1]); };

// Tiếng "vút": tiếng gió lướt, tần số quét từ f0 sang f1, chạy từ trái sang phải
function vut(dur = 1.3, f0 = 400, f1 = 2600, am = 0.35, p0 = -0.7, p1 = 0.5) {
  const a = ctx(), t = a.currentTime + 0.01;
  const s = a.createBufferSource(); s.buffer = nhieu();
  const b = a.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 1.4;
  b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const b2 = a.createBiquadFilter(); b2.type = 'peaking'; b2.gain.value = 6; b2.Q.value = 3;
  b2.frequency.setValueAtTime(f0 * 1.5, t); b2.frequency.exponentialRampToValueAtTime(f1 * 1.5, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(am, t + dur * 0.65); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const p = lia(a, p0); if (p) { p.pan.setValueAtTime(p0, t); p.pan.linearRampToValueAtTime(p1, t + dur); }
  noi(s, b, b2, g, p || null); (p || g).connect(ra());
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
// Tiếng "bùng": thẻ nổ thành lời chào, tiếng trầm ấm kèm làn hơi
function bung(am = 0.55) {
  const a = ctx(), t = a.currentTime + 0.01;
  const o = a.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.55);
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(am, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
  o.connect(g); g.connect(ra()); o.start(t); o.stop(t + 0.75);
  const s = a.createBufferSource(); s.buffer = nhieu();
  const l = a.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(3500, t); l.frequency.exponentialRampToValueAtTime(300, t + 0.5);
  const g2 = a.createGain(); g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(am * 0.45, t + 0.015); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  noi(s, l, g2); g2.connect(ra()); s.start(t, Math.random()); s.stop(t + 0.6);
}
// Tiếng "lấp lánh": chuỗi chuông cao ngũ cung rải nhanh, tản hai bên
function lapLanh(am = 0.09) {
  const a = ctx(), t0 = a.currentTime + 0.02;
  [1318.5, 1568, 1760, 2093, 2349, 2637, 3136].forEach((f, i) => {
    const t = t0 + i * 0.055;
    [[1, 1], [2.01, 0.25]].forEach(([m, k]) => {
      const o = a.createOscillator(); o.type = 'sine'; o.frequency.value = f * m;
      const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(am * k, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      const p = lia(a, (i % 2 ? 1 : -1) * (0.2 + i * 0.08));
      noi(o, g, p || null); (p || g).connect(ra()); o.start(t); o.stop(t + 1.15);
    });
  });
}
// Tiếng pháo hoa nhỏ cho khách VIP
function no(am = 0.22) {
  const a = ctx(), t = a.currentTime + 0.01, x = Math.random() * 1.4 - 0.7;
  const s = a.createBufferSource(); s.buffer = nhieu();
  const h = a.createBiquadFilter(); h.type = 'bandpass'; h.frequency.value = 900 + Math.random() * 700; h.Q.value = 0.8;
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(am, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  const p = lia(a, x); noi(s, h, g, p || null); (p || g).connect(ra()); s.start(t, Math.random()); s.stop(t + 0.2);
  for (let k = 0; k < 7; k++) {   // lách tách sau tiếng nổ
    const tt = t + 0.15 + Math.random() * 0.55, c = a.createBufferSource(); c.buffer = nhieu();
    const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    const gc = a.createGain(); gc.gain.setValueAtTime(0.0001, tt); gc.gain.exponentialRampToValueAtTime(am * 0.35, tt + 0.003); gc.gain.exponentialRampToValueAtTime(0.0001, tt + 0.04);
    const pc = lia(a, x + (Math.random() - 0.5) * 0.4); noi(c, hp, gc, pc || null); (pc || gc).connect(ra()); c.start(tt, Math.random()); c.stop(tt + 0.05);
  }
}

// Cả chuỗi hiệu ứng của một lượt chào. Trả về hàm hủy (dùng khi bỏ qua khách).
// Mốc thời gian khớp với hoạt cảnh: 0,6 giây thẻ bay ra, 1,9 giây bung thành lời chào,
// 2,5 giây + thời gian giữ: lời chào tắt, thẻ bay về ô.
function chuoi(giu, vip) {
  const h = [], hen = (ms, f) => h.push(setTimeout(() => { try { f(); } catch {} }, ms));
  hen(550, () => vut(1.35, 380, 2600, 0.34, -0.7, 0.55));
  hen(1850, () => { bung(); lapLanh(); });
  if (vip) for (let ms = 2600; ms < 2500 + giu * 1000 - 300; ms += 520 + Math.random() * 260) hen(ms, () => no());
  hen(3000 + giu * 1000, () => vut(1.3, 2400, 340, 0.22, 0.55, -0.3));
  return () => h.forEach(clearTimeout);
}
window.AmThanh = { vut, bung, lapLanh, no, chuoi, mo: ctx };
})();
