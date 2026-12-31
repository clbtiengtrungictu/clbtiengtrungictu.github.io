/* Web quản lý CLB Tiếng Trung ICTU */
(() => {
'use strict';
const CH = window.CAU_HINH || {};
const THU = !CH.SUPABASE_URL || !CH.SUPABASE_KEY;
// Đổi số này cùng lúc với app.js?v= trong index.html. Trình duyệt còn giữ index.html cũ thì tự lấy bản mới một lần
const BAN = 55, PHIEN_BAN = 'v1.2', NGAY_PB = '2026-12-16';
try { const v = +(document.querySelector('script[src^="app.js"]')?.getAttribute('src').split('v=')[1] || BAN); if (v < BAN && sessionStorage.banMoi !== String(BAN)) { sessionStorage.banMoi = BAN; fetch(location.href.split('#')[0], { cache: 'reload' }).then(() => location.reload()).catch(() => {}); } } catch {}
const SLOGAN = 'ICC - 共同发展，共创辉煌。';
const KHOA = ['Khoa Công nghệ thông tin', 'Khoa Khoa học liên ngành', 'Khoa Kinh tế và Quản trị', 'Khoa Kỹ thuật và Công nghệ', 'Khoa Nghệ thuật và Truyền thông'];
const CHUC_VU = ['Thành viên', 'Chủ nhiệm', 'Phó Chủ nhiệm', 'Ủy viên BCN'];
const TRINH_DO = ['Chưa học', 'HSK 1', 'HSK 2', 'HSK 3', 'HSK 4', 'HSK 5', 'HSK 6 trở lên'];
const TT = ['Hoạt động', 'Tạm nghỉ', 'Đã rời'];
const LOAI_SK = ['Sinh hoạt', 'Lớp học', 'Sự kiện', 'Họp BCN', 'Tình nguyện'];
const DM = ['Hội phí', 'Tài trợ', 'Tổ chức sự kiện', 'In ấn', 'Quà tặng', 'Nước uống', 'Hoàn quỹ', 'Khác'];
const VAI = { chu_nhiem: 'Chủ nhiệm', pho: 'Phó Chủ nhiệm', uy_vien: 'Ủy viên' };
const DAN_TOC = 'Kinh|Tày|Nùng|Thái|Mường|Mông|Dao|Sán Chay|Sán Dìu|Hoa|Khmer|Gia Rai|Ê Đê|Ba Na|Xơ Đăng|Cơ Ho|Chăm|Hrê|Ra Glai|Mnông|Xtiêng|Bru Vân Kiều|Thổ|Khơ Mú|Cơ Tu|Giáy|Giẻ Triêng|Tà Ôi|Mạ|Co|Chơ Ro|Xinh Mun|Hà Nhì|Chu Ru|Lào|Kháng|La Chí|Phù Lá|La Hủ|La Ha|Pà Thẻn|Lự|Ngái|Chứt|Lô Lô|Mảng|Cơ Lao|Bố Y|Cống|Si La|Pu Péo|Rơ Măm|Brâu|Ơ Đu'.split('|');
const TEN_BANG = { bcn: 'tài khoản BCN', cai_dat: 'cài đặt', ban: 'ban', thanh_vien: 'thành viên', su_kien: 'sự kiện', diem_danh: 'điểm danh', cong_viec: 'công việc', dot_thu: 'đợt thu', dong_quy: 'khoản đóng quỹ', giao_dich: 'giao dịch quỹ', don_dang_ky: 'đơn đăng ký', thiep_sn: 'thiệp sinh nhật', chuyen_quy: 'chuyển quỹ', vai_tro_quyen: 'quyền của' };
const BANG = ['bcn', 'cai_dat', 'ban', 'thanh_vien', 'su_kien', 'diem_danh', 'cong_viec', 'dot_thu', 'dong_quy', 'giao_dich', 'chuyen_quy', 'don_dang_ky', 'thiep_sn', 'vai_tro_quyen', 'nhat_ky'];

/* ---------- Tiện ích ---------- */
const $ = (s, g = document) => g.querySelector(s);
const HINH = {
  'bot-zalo': 'M5 8h14v11H5zM12 8V4M9 13v1M15 13v1M2.500 12v3M21.500 12v3', 'phan-quyen': 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3M12 14.500v2', 'hoi-nhanh': 'M4 5h16v11H9l-5 4zM8.500 9.500h7M8.500 12.500h4', 'sinh-nhat': 'M4 21h16v-8a2 2 0 00-2-2H6a2 2 0 00-2 2zM4 16c2 0 2 1.500 4 1.500s2-1.500 4-1.500 2 1.500 4 1.500 2-1.500 4-1.500M12 11V7M12 4.500v-.5', chuong: 'M6 16V11a6 6 0 0112 0v5l1.500 2h-15zM10 20.500a2 2 0 004 0', tai: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  'tong-quan': 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6', 'thanh-vien': 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21c0-4 3-6.5 7-6.5s7 2.500 7 6.500M16 3.500a4 4 0 010 7M18 15c2.500.700 4 2.700 4 6', ban: 'M12 8a3 3 0 100-6 3 3 0 000 6zM5 22a3 3 0 100-6 3 3 0 000 6zM19 22a3 3 0 100-6 3 3 0 000 6zM12 8v4M5 16v-2a2 2 0 012-2h10a2 2 0 012 2v2',
  viec: 'M9 6h12M9 12h12M9 18h12M3 6l1.500 1.500L7 5M3 12l1.500 1.500L7 11M3 18l1.500 1.500L7 17', 'su-kien': 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4', quy: 'M3 7h16a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 7l12-4v4M16 14h2', tuyen: 'M10 11a4 4 0 100-8 4 4 0 000 8zM3 21c0-4 3-6.500 7-6.500 1.500 0 2.800.300 4 .900M18 14v7M14.500 17.500h7',
  o_khoa: 'M6 11h12v10H6zM8.500 11V7.500a3.500 3.500 0 017 0V11', nguoi: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 3.500-6.500 8-6.500s8 2.500 8 6.500', di: 'M5 12h14M13 6l6 6-6 6',
  'nhat-ky': 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z', 'thung-rac': 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', 'cai-dat': 'M12 15a3 3 0 100-6 3 3 0 000 6zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2', tim: 'M11 18a7 7 0 100-14 7 7 0 000 14zM16 16l5 5', them: 'M4 7h16M4 12h16M4 17h16', truoc: 'M15 5l-7 7 7 7', sau: 'M9 5l7 7-7 7', loc: 'M3 5h18M6 12h12M10 19h4', lam_moi: 'M20 11a8 8 0 10-2 6M20 5v6h-6', nen: 'M20 14A8 8 0 1110 4a7 7 0 0010 10z', cham: 'M5 12h.01M12 12h.01M19 12h.01', dt: 'M8 2h8a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V4a2 2 0 012-2zM11 18h2', mui: 'M7 17L17 7M9 7h8v8', vi: 'M3 7h16a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2zM3 7l12-4v4M16 14h2', tich: 'M5 12.500l4.500 4.500L19 7.500', phim: 'M4 6h16a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V8a2 2 0 012-2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8', xong: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8 12l3 3 5-6', cho: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z', hoc: 'M2 9l10-5 10 5-10 5zM6 11.500V16c2 2 10 2 12 0v-4.500', thoat: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4'
};
const hinh = k => `<svg class="hinh" viewBox="0 0 24 24" aria-hidden="true"><path d="${HINH[k]}"/></svg>`;
const e = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const nay = () => ymd(new Date());
const ngay = s => { if (!s) return ''; if (/^\d{4}-\d\d-\d\d$/.test(s)) return s.split('-').reverse().join('/'); const d = new Date(s); return `${p2(d.getDate())}/${p2(d.getMonth() + 1)}/${d.getFullYear()}`; };
const gio = s => { const d = new Date(s); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const ngayGio = s => s ? `${gio(s)} ${ngay(s)}` : '';
const choInput = s => { if (!s) return ''; const d = new Date(s); return `${ymd(d)}T${gio(s)}`; };
// Ô ngày giờ tự vẽ để luôn là 24h: hiện "16/12/2026 19:00", bên trong là 2026-12-16T19:00
const coChuot = matchMedia('(pointer:fine)'), SAI_GIO = 'nhập theo dạng 16/12/2026 19:00, giờ từ 00 đến 23';
const hienGio = v => v ? `${v.slice(0, 10).split('-').reverse().join('/')} ${v.slice(11, 16)}` : '';
const docGio = v => { const m = /^(\d\d)\/(\d\d)\/(\d{4}) (\d\d):(\d\d)$/.exec(v.trim()); if (!m) return ''; const [, d, t, n, g, p] = m, x = new Date(n, t - 1, d); return +g < 24 && +p < 60 && +n > 1900 && x.getMonth() === t - 1 && x.getDate() === +d ? `${n}-${t}-${d}T${g}:${p}` : ''; };
const tien = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';
const pt = (a, b) => b ? Math.round(a / b * 100) : 0;
const khongDau = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const vn = new Intl.Collator('vi', { numeric: true });
const soTen = (a, b) => { const x = a.trim().split(/\s+/), y = b.trim().split(/\s+/); return vn.compare(x.at(-1), y.at(-1)) || vn.compare(a, b); };
const tong = (a, f) => a.reduce((s, x) => s + Number(f(x) || 0), 0);
const khoaHoc = t => { const m = /K(\d{2})(?!\d)/.exec(t.chi_hoi || ''); return m ? 'K' + m[1] : 'Chưa rõ'; };
// Dòng phụ dưới tên, chỉ hiện trên điện thoại (thay cho các cột của bảng)
const phu = (...a) => `<small class="phu-m">${a.filter(Boolean).map(x => e(x)).join(', ')}</small>`;
const the = (t, c = '') => `<span class="the ${c}">${e(t)}</span>`;
const bao = (t, loi, nut) => {
  const b = $('#bao'), d = document.createElement('div'); d.textContent = t; if (loi) d.className = 'x'; if (nut) { const n = document.createElement('button'); n.textContent = nut.ten; n.onclick = () => { d.remove(); nut.lam(); }; d.append(n); } b.append(d); while (b.children.length > 3) b.firstChild.remove();
  try { b.hidePopover(); } catch {} try { b.showPopover(); } catch {}
  setTimeout(() => { d.remove(); if (!b.children.length) try { b.hidePopover(); } catch {} }, loi ? 6500 : nut ? 8000 : 3000);
};
const dichLoi = x => {
  const m = x?.message || String(x);
  if (/row-level security|permission denied|0 rows|PGRST116/i.test(m)) return 'Tài khoản của bạn không có quyền làm việc này, hoặc dữ liệu đã bị người khác thay đổi.';
  if (/thanh_vien_mssv_key/.test(m)) return 'Mã sinh viên này đã có (kiểm tra cả thùng rác).';
  if (/bcn_ten_dang_nhap_key/.test(m)) return 'Tên đăng nhập này đã có người dùng.';
  if (/bcn_ten_dang_nhap_dung/.test(m)) return 'Tên đăng nhập dài 3 đến 30 ký tự, chỉ gồm chữ thường không dấu, số, dấu chấm, gạch dưới.';
  if (/duplicate key/.test(m)) return 'Dữ liệu này đã tồn tại.';
  if (/dot_thu_id_fkey/.test(m)) return 'Đợt thu này đã có người đóng nên không xóa được.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Không kết nối được máy chủ. Kiểm tra mạng, hoặc dự án Supabase đang tạm dừng.';
  if (/Invalid login/i.test(m)) return 'Email hoặc mật khẩu chưa đúng.';
  if (/Email not confirmed/i.test(m)) return 'Email chưa được xác nhận trong Supabase.';
  if (/Password should|weak_password/i.test(m)) return 'Mật khẩu chưa đủ mạnh. Dùng ít nhất 6 ký tự, có chữ hoa, chữ thường, số và ký tự đặc biệt.';
  if (/rate limit/i.test(m)) return 'Bạn thử quá nhiều lần. Chờ một lúc rồi thử lại.';
  // Lỗi nội bộ của cơ sở dữ liệu thì không in chi tiết ra màn hình
  if (/^[0-9A-Z]{5}$/.test(x?.code || '') && x.code !== 'P0001') return 'Không lưu được dữ liệu. Kiểm tra lại các ô đã nhập rồi thử lại.';
  return m;
};
const taiThuVien = (src, ma) => new Promise((ok, no) => { const s = document.createElement('script'); s.integrity = ma; s.src = src; s.onload = ok; s.onerror = () => no(new Error('Không tải được thư viện Excel. Kiểm tra mạng rồi thử lại.')); document.head.append(s); });
const canXlsx = async () => { if (!window.XLSX) await taiThuVien('thu-vien/xlsx-0.20.3.js', 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT'); };
const xuat = async (ten, trang) => {
  await canXlsx(); const wb = XLSX.utils.book_new();
  for (const [t, dong] of Object.entries(trang)) {
    const ws = XLSX.utils.aoa_to_sheet(dong);
    ws['!cols'] = (dong[0] || []).map((_, i) => ({ wch: Math.min(45, Math.max(8, ...dong.slice(0, 300).map(r => String(r[i] ?? '').length + 2))) }));
    XLSX.utils.book_append_sheet(wb, ws, t.slice(0, 31));
  }
  XLSX.writeFile(wb, `${ten}-${nay()}.xlsx`);
};
// Mỗi lần tải dữ liệu về máy đều ghi vào Nhật ký
const ghiXuat = async (loai, so, ten, trang) => { if (!THU) await api.goi('ghi_xuat', { p_loai: loai, p_so: so }); return xuat(ten, trang); };
const chep = async t => { try { await navigator.clipboard.writeText(t); bao('Đã sao chép'); } catch { hop({ ten: 'Sao chép nội dung này', than: `<textarea readonly style="width:100%;min-height:180px">${e(t)}</textarea>` }); } };
const goc = () => location.href.split(/[?#]/)[0];

/* ---------- Kết nối dữ liệu ---------- */
let sb = null;
const D = {}; BANG.forEach(b => D[b] = []);
const kq = ({ data, error }) => { if (error) throw error; return data; };
const that = {
  async doc(b) {
    if (b === 'nhat_ky') return kq(await sb.from(b).select('*').order('luc', { ascending: false }).limit(500));
    const r = [];
    for (let i = 0; ; i += 1000) { const x = kq(await sb.from(b).select('*').order('id').range(i, i + 999)); r.push(...x); if (x.length < 1000) return r; }
  },
  them: async (b, d) => kq(await sb.from(b).insert(d).select()),
  sua: async (b, id, d) => kq(await sb.from(b).update(d).eq('id', id).select().single()),
  ghiDe: async (b, d, k) => kq(await sb.from(b).upsert(d, { onConflict: k }).select()),
  async xoa(b, id) { if (!kq(await sb.from(b).delete().eq('id', id).select('id')).length) throw new Error('0 rows'); },
  goi: async (h, a) => kq(await sb.rpc(h, a)),
  async tk(viec, b) {
    const { data, error } = await sb.functions.invoke('tai-khoan', { body: { viec, ...b } });
    if (error) { const x = await error.context?.json?.().catch(() => null); throw new Error(x?.loi || (error.context ? 'Máy chủ tài khoản chưa sẵn sàng. Thử lại sau.' : 'Failed to fetch')); }
    return data;
  }
};
let M = null;
const id = () => 'm' + Math.random().toString(36).slice(2, 12);
const MD = { thanh_vien: { trang_thai: 'Hoạt động', chuc_vu: 'Thành viên', deleted_at: null }, su_kien: { mo_diem_danh: false, deleted_at: null }, giao_dich: { deleted_at: null } };
const mauApi = {
  doc: async b => structuredClone(M[b]),
  them: async (b, d) => [].concat(d).map(x => {
    if (b === 'thanh_vien' && M[b].some(t => t.mssv === x.mssv)) throw new Error('thanh_vien_mssv_key');
    const r = { id: id(), created_at: new Date().toISOString(), luc: new Date().toISOString(), ...MD[b], ...x }; M[b].push(r); ghi('Thêm', b, r); return { ...r };
  }),
  sua: async (b, i, d) => { const r = M[b].find(x => x.id === i); Object.assign(r, d); ghi('deleted_at' in d ? (d.deleted_at ? 'Xóa' : 'Khôi phục') : 'Sửa', b, r); return { ...r }; },
  ghiDe: async (b, d, k) => { const ks = k.split(','), r = []; for (const x of [].concat(d)) { const c = M[b].find(y => ks.every(q => y[q] === x[q])); r.push(c ? { ...Object.assign(c, x) } : (await mauApi.them(b, x))[0]); } return r; },
  xoa: async (b, i) => { if (b === 'dot_thu' && M.dong_quy.some(q => q.dot_thu_id === i)) throw new Error('dot_thu_id_fkey'); M[b] = M[b].filter(x => x.id !== i); },
  async tk(viec, b) {
    if (viec === 'tao') { if (M.bcn.some(x => x.ten_dang_nhap && x.ten_dang_nhap === b.ten_dang_nhap)) throw new Error('Tên đăng nhập này đã có người dùng.'); return { dong: (await mauApi.them('bcn', { ...b, email: b.email || b.ten_dang_nhap + '@taikhoan.invalid', hoat_dong: true, doi_mk: true }))[0], mat_khau: 'Mk7a-hQt4@3b' }; }
    if (viec === 'dat-lai') return { dong: await mauApi.sua('bcn', b.id, { doi_mk: true }), mat_khau: 'Mk7a-hQt4@3b' };
    if (viec === 'xoa') return mauApi.xoa('bcn', b.id);
    throw new Error('Bản xem thử không có mật khẩu.');
  },
  async goi(h, a) {
    if (h === 'sua_ten_toi') return mauApi.sua('bcn', toi.id, { ho_ten: a.p_ten });
    if (h === 'ma_qr') return 'xemthu' + Math.floor(Date.now() / 60000);
    if (h === 'thong_tin_cong_khai') return { ...M.cai_dat[0], ban: M.ban };
    if (h === 'duyet_don') { const d = M.don_dang_ky.find(x => x.id === a.p_don); const { id: _, trang_thai, ly_do, created_at, ...o } = d; await mauApi.them('thanh_vien', { ...o, ban_id: a.p_ban, ngay_tham_gia: nay() }); d.trang_thai = 'Đã nhận'; return; }
    if (h === 'nop_don') { await mauApi.them('don_dang_ky', { ...a.p, trang_thai: 'Chờ duyệt' }); return; }
    if (h === 'thiep_ve_nhom' || h === 'zalo_tin_lai') return 'ok';
    if (h === 'zalo_tin_huy') { const g = M.zalo.gan_day.find(y => y.id === a.p_id), c = M.thiep_sn.find(y => y.thanh_vien_id === g.tv); M.zalo.gan_day = M.zalo.gan_day.filter(y => y !== g); if (g.tv) { if (c) Object.assign(c, { gui_boi: null, gui_luc: null, cho_gui: true }); else M.thiep_sn.push({ id: id(), thanh_vien_id: g.tv, nam: g.nam, cho_gui: true }); } return { tv: g.tv, nam: g.nam }; }
    if (h === 'thiep_gui') { let x = M.thiep_sn.find(y => y.thanh_vien_id === a.p_tv && y.nam === a.p_nam), moi = !x?.gui_boi; if (!x) M.thiep_sn.push(x = { id: id(), thanh_vien_id: a.p_tv, nam: a.p_nam }); if (moi) Object.assign(x, { gui_boi: toi.ho_ten, gui_luc: new Date().toISOString() }); return { ...x, moi }; }
    if (h === 'quy_chuyen') { M.chuyen_quy.push({ id: id(), tu_dot: a.p_tu, den_dot: a.p_den, so_tien: a.p_tien, ngay: a.p_ngay, ghi_chu: a.p_ghi_chu, deleted_at: null, created_at: new Date().toISOString() }); if (a.p_khep) M.dot_thu.find(d => d.id === a.p_tu).ket_thuc = true; return []; }
    if (h === 'quy_gop') { const dong = M.dong_quy.filter(x => x.dot_thu_id === a.p_tu), gd = M.giao_dich.filter(x => x.dot_thu_id === a.p_tu); M.chuyen_quy.push({ id: id(), tu_dot: a.p_tu, den_dot: a.p_den, so_tien: tong(dong, x => x.so_tien), ngay: a.p_ngay, deleted_at: null, created_at: new Date().toISOString(), chi_tiet: { dong: dong.map(x => x.id), gd: gd.map(x => x.id) } }); [...dong, ...gd].forEach(x => { x.dot_thu_id = a.p_den; }); return ''; }
    if (h === 'quy_doi_dong') { const q = M.dong_quy.find(x => x.id === a.p_id), c = M.dong_quy.find(x => x.dot_thu_id === a.p_den && x.thanh_vien_id === q.thanh_vien_id); if (c) c.so_tien += a.p_tien; else M.dong_quy.push({ ...q, id: id(), dot_thu_id: a.p_den, so_tien: a.p_tien }); q.so_tien -= a.p_tien; M.dong_quy = M.dong_quy.filter(x => x !== q || q.so_tien > 0); return null; }
    if (h === 'quy_huy_chuyen') { const c = M.chuyen_quy.find(x => x.id === a.p_id); c.deleted_at = 'x'; if (c.chi_tiet) [...M.dong_quy, ...M.giao_dich].forEach(x => { if ([...c.chi_tiet.dong, ...c.chi_tiet.gd].includes(x.id)) x.dot_thu_id = c.tu_dot; }); return null; }
    if (h === 'quy_xep') { M.giao_dich.forEach(g => { g.dot_thu_id ||= a.p_den; }); return 0; } if (h === 'sk_gui_kq') return null;
    if (h === 'thiep_cho') { const c = M.thiep_sn.find(y => y.thanh_vien_id === a.p_tv); if (c) Object.assign(c, { gui_boi: null, gui_luc: null, cho_gui: true }); return null; }
    if (h.startsWith('zalo_hoi')) {
      const q = M.hoi ||= [{ id: 'h1', tu_khoa: 'quỹ, đóng quỹ, tiền', mo_ta: 'số dư và số người chưa đóng', tra_loi: '{quỹ}', bat: true }, { id: 'h2', tu_khoa: 'lịch, sự kiện', mo_ta: 'các buổi 14 ngày tới', tra_loi: '{lịch}', bat: true }];
      if (h === 'zalo_hoi_thu') return (q.find(x => x.bat && x.tu_khoa.split(',').some(k => khongDau(a.p).includes(khongDau(k.trim()))))?.tra_loi || 'Em là bot tự động của CLB.') + ' (bản xem thử)';
      if (h === 'zalo_hoi_luu') { const x = q.find(y => y.id === a.p.id); x ? Object.assign(x, a.p) : q.push({ bat: true, ...a.p, id: id() }); } if (h === 'zalo_hoi_xoa') M.hoi = q.filter(x => x.id !== a.p_id); return M.hoi.map(x => ({ ...x }));
    }
    if (h.startsWith('zalo_lk')) { const l = M.lk ||= { lk: null, ten_bot: 'Bot xem thử', co_nhom: true }; if (h === 'zalo_lk_ma') { l.ma = String(100000 + Math.floor(Math.random() * 9e5)); setTimeout(() => { l.lk = { ten: 'Zalo xem thử', luc: new Date().toISOString() }; delete l.ma; }, 6000); } if (h === 'zalo_lk_bo') { l.lk = null; delete l.ma; } return { ...l }; }
    if (h.startsWith('zalo_')) {
      const z = M.zalo ||= { co_bot: false, co_nhom: false, bat: true, bat_don: true, bat_sk: true, bat_tuan: true, bat_viec: true, bat_chot: true, bat_hoi: false, bat_ghi: true, bat_canh: true, bat_thang: true, quy_min: null, thang_nay: 12, gio: 7,  mau: 'Chúc mừng sinh nhật {ten}!\n' + SLOGAN, gan_day: [] };
      if (h === 'zalo_luu_bot') Object.assign(z, { co_bot: true, ten_bot: 'Bot xem thử', co_nhom: false }); if (h === 'zalo_nghe') z.bat_hoi = true; if (h === 'zalo_tim_nhom') Object.assign(z, { co_nhom: true, nhom_ten: 'Nhóm xem thử' });
      if (h === 'zalo_luu') Object.assign(z, a.p); if (h === 'zalo_lk_nhac') { z.lk_nhac = true; return { ...z, bao: 'Đã gửi hướng dẫn (bản xem thử)' }; } return { ...z };
    }
    if (h === 'diem_danh_qr') return 'Buổi sinh hoạt (xem thử)';
  }
};
const ghi = (hd, b, r) => M.nhat_ky.unshift({ id: id(), luc: new Date().toISOString(), email: 'xemthu@clb', hanh_dong: hd, bang: b, doi_tuong: r.ho_ten || r.ten || r.tieu_de || r.noi_dung || '' });
const taoMau = () => {
  let s = 7; const rd = n => (s = (s * 16807) % 2147483647) % n, ch = a => a[rd(a.length)];
  const lui = (d, h = 19) => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(h, 0, 0, 0); return x.toISOString(); };
  const m = {}; BANG.forEach(b => m[b] = []);
  m.cai_dat = [{ id: 1, ten_clb: 'CLB Tiếng Trung', khau_hieu: SLOGAN, mo_tuyen: true, loi_moi: 'Điền thông tin bên dưới, Ban Chủ nhiệm sẽ liên hệ với bạn.' }];
  m.vai_tro_quyen = [{ id: 'pho', ten: 'Phó Chủ nhiệm', quyen: {} }, { id: 'uy_vien', ten: 'Ủy viên', quyen: {} }];
  m.bcn = [{ id: 'b1', email: 'xemthu@clb', ho_ten: 'Tài khoản xem thử', ten_dang_nhap: 'xemthu', vai_tro: 'chu_nhiem', quan_ly_quy: true, hoat_dong: true }, { id: 'b2', email: 'pho@clb', ho_ten: 'Phó Mẫu', ten_dang_nhap: 'phomau', vai_tro: 'pho', quan_ly_quy: false, hoat_dong: true }, { id: 'b3', email: 'uv@clb', ho_ten: 'Ủy Viên Mẫu', ten_dang_nhap: 'uvmau', vai_tro: 'uy_vien', quan_ly_quy: false, hoat_dong: true }];
  m.ban = ['Ban Chuyên môn', 'Ban Truyền thông', 'Ban Sự kiện'].map((ten, i) => ({ id: 'ban' + i, ten, mo_ta: ['Nội dung sinh hoạt, luyện nói, ôn HSK', 'Bài đăng, hình ảnh, video', 'Tổ chức chương trình, hậu cần'][i], truong_ban_id: 't' + (i + 1) }));
  for (let i = 0; i < 48; i++) {
    const nu = rd(10) < 6, k = 22 + rd(4);
    m.thanh_vien.push({ id: 't' + i, mssv: 'MAU' + k + p2(i) + '0', ho_ten: `${ch(['Nguyễn', 'Trần', 'Lê', 'Hoàng', 'Nông', 'Vũ', 'Đỗ'])} ${nu ? 'Thị' : 'Văn'} ${ch(nu ? ['Lan', 'Hoa', 'Mai', 'Ngọc', 'Thảo', 'Linh', 'Hà'] : ['Nam', 'Sơn', 'Tuấn', 'Bình', 'Huy', 'Dũng', 'Đạt'])}`, ngay_sinh: `${1983 + k}-${p2(1 + rd(12))}-${p2(1 + rd(28))}`, gioi_tinh: nu ? 'Nữ' : 'Nam', dan_toc: ch(['Kinh', 'Kinh', 'Kinh', 'Tày', 'Nùng']), chi_hoi: `${ch(['CNTT', 'KTPM', 'TTDPT', 'QTVP'])} K${k}${ch(['A', 'B'])}`, lien_chi_hoi: ch(KHOA), chuc_vu: i === 0 ? 'Chủ nhiệm' : i < 3 ? 'Phó Chủ nhiệm' : i < 6 ? 'Ủy viên BCN' : 'Thành viên', sdt: i === 9 ? null : '09000000' + p2(i), email: null, ban_id: i % 5 === 4 ? null : 'ban' + i % 3, trang_thai: i === 20 ? 'Tạm nghỉ' : 'Hoạt động', trinh_do: ch(TRINH_DO.slice(0, 5)), ngay_tham_gia: null, deleted_at: null });
  }
  [[28, 'Luyện nói: giới thiệu bản thân'], [21, 'Ôn từ vựng HSK 3'], [14, 'Chiếu phim và thảo luận'], [7, 'Luyện nói: đi chợ'], [-3, 'Sinh hoạt tuần: thành ngữ'], [-12, 'Đêm giao lưu cuối năm']].forEach(([d, ten], i) => {
    m.su_kien.push({ id: 's' + i, ten, loai: i === 5 ? 'Sự kiện' : 'Sinh hoạt', bat_dau: lui(d), ket_thuc: lui(d, 21), dia_diem: 'Phòng mẫu 101', mo_ta: '', tinh_chuyen_can: true, mo_diem_danh: false, deleted_at: null });
    if (d > 0) m.thanh_vien.forEach((t, j) => { if (j % 11 !== 10 && rd(10) < 8) m.diem_danh.push({ id: id(), su_kien_id: 's' + i, thanh_vien_id: t.id, trang_thai: rd(14) ? 'co_mat' : 'vang_phep', hinh_thuc: rd(2) ? 'QR' : 'BCN', luc: lui(d) }); });
  });
  m.dot_thu = [{ id: 'd0', ten: 'Hội phí học kỳ 1', so_tien: 50000, han_nop: ymd(new Date(lui(5))) }, { id: 'd1', ten: 'Hội phí học kỳ 2', so_tien: 50000, han_nop: ymd(new Date(lui(-120))) }]; m.chuyen_quy = [];
  m.thanh_vien.slice(0, 33).forEach(t => m.dong_quy.push({ id: id(), dot_thu_id: 'd0', thanh_vien_id: t.id, so_tien: 50000, hinh_thuc: rd(2) ? 'Chuyển khoản' : 'Tiền mặt', ngay: ymd(new Date(lui(10))) }));
  m.giao_dich = [['Thu', 500000, 'Tài trợ', 'Hỗ trợ buổi chiếu phim', 15], ['Chi', 320000, 'Nước uống', 'Nước và bánh buổi chiếu phim', 14], ['Chi', 180000, 'In ấn', 'In tài liệu luyện nói', 7]].map(([loai, so_tien, danh_muc, noi_dung, d], i) => ({ id: 'g' + i, loai, so_tien, danh_muc, noi_dung, ngay: ymd(new Date(lui(d))), deleted_at: null }));
  m.cong_viec = [['Viết bài mời đêm giao lưu', 'Cần làm', 'Gấp', -2, 1], ['Đặt phòng sinh hoạt', 'Đang làm', 'Thường', 1, 2], ['Soạn phiếu thành ngữ', 'Xong', 'Thường', 2, 0]].map(([tieu_de, trang_thai, uu_tien, d, b], i) => ({ id: 'v' + i, tieu_de, trang_thai, uu_tien, han: ymd(new Date(lui(d))), ban_id: 'ban' + b, phu_trach_id: 't' + (b + 1) }));
  m.don_dang_ky = [['Phạm Thị Mẫu', 'MAU25990'], ['Lý Văn Mẫu', 'MAU25991']].map(([ho_ten, mssv], i) => ({ id: 'o' + i, ho_ten, mssv, gioi_tinh: i ? 'Nam' : 'Nữ', chi_hoi: 'CNTT K25A', lien_chi_hoi: KHOA[0], sdt: '090000009' + i, trinh_do: 'Chưa học', ban_id: 'ban' + i, ly_do: 'Muốn luyện nói cùng các bạn', trang_thai: 'Chờ duyệt', created_at: lui(i + 1) }));
  return m;
};
const api = THU ? (M = taoMau(), mauApi) : that;

/* ---------- Trạng thái ---------- */
const luuCot = () => { try { localStorage.cot = JSON.stringify({ an: [...T.anCot], sl: T.sl }); } catch {} };
let toi = null, trang = 'tong-quan', lucTai = 0, boDem = null;
const T = { nkn: 50, vtq: 'pho', tam: 'quy', dq: '', dkhoa: '', dban: '', dtr: 1, chonD: new Set(), q: '', khoa: '', khoahoc: '', ban: '', tt: 'Hoạt động', cv: '', sort: 'ho_ten', chieu: 1, tr: 1, chon: new Set(), cc: 'lien_chi_hoi', sk: null, skq: '', skl: '', loc0: { khoa: '', khoahoc: '', ban: '' }, dt: null, dtl: 'chua', don: 'Chờ duyệt', nk: '', gdq: '', gdl: '', nkl: '', vb: '', hienSdt: true, sl: 50, anCot: new Set(['trinh_do', 'email']), thang: nay().slice(0, 7), ngay: nay() };
try { const x = JSON.parse(localStorage.cot || 'null'); if (x) { T.anCot = new Set(x.an); T.sl = x.sl; } } catch {}
const laCN = () => toi?.vai_tro === 'chu_nhiem';
// Quyền theo vai trò: [khóa, tên, mô tả, mặc định: 2 cả Phó và Ủy viên, 1 chỉ Phó, 0 không ai]. Máy chủ kiểm tra lại bằng co_quyen()
const QUYEN = [['thanh_vien', 'Thành viên', 'Thêm, sửa hồ sơ, nhập Excel, đổi ban', 2], ['su_kien', 'Sự kiện, điểm danh', 'Tạo, sửa sự kiện, mở mã QR và điểm danh', 2], ['viec', 'Công việc', 'Giao, sửa, xóa và đổi trạng thái việc', 2], ['tuyen', 'Duyệt đơn', 'Nhận hoặc từ chối đơn đăng ký', 2],
  ['quy', 'Ghi sổ quỹ', 'Đợt thu, đóng quỹ, thu chi, chuyển quỹ', 1], ['ban', 'Các ban', 'Thêm, sửa, xóa ban', 1], ['xoa', 'Xóa, khôi phục', 'Chuyển thành viên, sự kiện vào thùng rác và lấy lại', 1], ['xuat', 'Xuất thành viên', 'Tải danh sách thành viên ra Excel', 1], ['cai_dat', 'Sửa thông tin CLB', 'Sửa tên, khẩu hiệu, lời mời và đóng mở đăng ký', 0], ['xem_tk', 'Xem tài khoản BCN', 'Hiện danh sách tài khoản trong Cài đặt, chỉ xem', 0], ['bot', 'Bot Zalo', 'Hiện nút Bot Zalo trong Cài đặt và được chỉnh', 0]];
const VT = { pho: 1, uy_vien: 2 }, macDinh = (v, k) => v === 'chu_nhiem' || QUYEN.find(q => q[0] === k)[3] >= VT[v];
const vtCo = (v, k) => v === 'chu_nhiem' || (D.vai_tro_quyen.find(x => x.id === v)?.quyen[k] ?? macDinh(v, k));
const quyen = k => !!toi && vtCo(toi.vai_tro, k), quyenXoa = () => quyen('xoa'), quyenQuy = () => quyen('quy');
const khacMD = v => QUYEN.filter(([k]) => vtCo(v, k) !== macDinh(v, k)).length;
// Nút nào cần quyền nào: không có quyền thì ẩn, và bấm bằng đường khác cũng bị chặn
const CAN = Object.entries({ thanh_vien: 'themTV suaTV nhapXL chonBan chonTT', su_kien: 'themSK themSKNgay suaSK qr dongQR dongSK dd phep kphep chotVang', viec: 'themViec suaViec xoaViec ttViec', tuyen: 'nhan tuChoi xetLai nhanNhieu tuChoiNhieu', ban: 'themBan suaBan xoaBan', xoa: 'xoaTV chonXoa xoaSK xoaDon', xuat: 'xuatTV', quy: 'themDT suaDT xoaDT dongDT dongNhanh dongKhac doiDong huyDong chuyenQuy huyChuyen xepQuy themGD suaGD xoaGD nhapQuy', cai_dat: 'moTuyen suaCD', bot: 'zlBot zlNhom zlSua zlThu zlBat zlNguoi zlMin zlLkNhac themHoi suaHoi xoaHoi batHoi' }).reduce((m, [k, v]) => { v.split(' ').forEach(a => { m[a] = k; }); return m; }, {});
const CHI_XEM = ['dd', 'phep', 'kphep', 'ttViec'], duocLam = a => !CAN[a] || quyen(CAN[a]);
const chan = a => { if (duocLam(a)) return false; bao(`Bạn chưa được cấp quyền ${QUYEN.find(q => q[0] === CAN[a])[1]}. Nhờ Chủ nhiệm bật trong Cài đặt.`, 1); return true; };
const kieuQuyen = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, kieuQuyen];
const apQuyen = () => kieuQuyen.replaceSync(Object.keys(CAN).filter(a => !duocLam(a)).map(a => CHI_XEM.includes(a) ? `[data-a="${a}"],[data-c="${a}"]{pointer-events:none;opacity:.75}` : `[data-a="${a}"]:not(.lk,.tb){display:none!important}`).join(''));
const tvs = () => D.thanh_vien.filter(t => !t.deleted_at);
const hd = () => tvs().filter(t => t.trang_thai === 'Hoạt động');
const sks = () => D.su_kien.filter(s => !s.deleted_at);
const gds = () => D.giao_dich.filter(g => !g.deleted_at);
const tv = i => D.thanh_vien.find(t => t.id === i);
// Trang cũ ghi "Thành viên CLB Tiếng Trung": bỏ phần tên CLB để lọc và hiển thị thống nhất
const gonCV = t => String(t || '').replace(/\s+CLB\b.*$/i, '').trim() || 'Thành viên';
const gonTV = (b, x) => b === 'thanh_vien' && x ? { ...x, chuc_vu: gonCV(x.chuc_vu) } : x;
const tenTV = i => i ? tv(i)?.ho_ten || 'Đã xóa' : '';
const tenBan = i => D.ban.find(b => b.id === i)?.ten || '';
const thayDong = (b, r) => { for (const x0 of [].concat(r)) { const x = gonTV(b, x0), i = D[b].findIndex(y => y.id === x.id); i < 0 ? D[b].push(x) : D[b][i] = x; } };
const soDu = () => tong(D.dong_quy, q => q.so_tien) + tong(gds(), g => g.loai === 'Thu' ? g.so_tien : -g.so_tien);

// Chuyên cần: chỉ tính buổi đã qua, có bật tính chuyên cần và đã có người được điểm danh
let cc = null;
const chuyenCan = () => {
  if (cc) return cc;
  const map = new Map(D.diem_danh.map(d => [d.su_kien_id + d.thanh_vien_id, d]));
  const co = new Set(D.diem_danh.map(d => d.su_kien_id));
  const buoi = sks().filter(s => s.tinh_chuyen_can !== false && new Date(s.bat_dau) <= new Date() && co.has(s.id)).sort((a, b) => a.bat_dau < b.bat_dau ? -1 : 1);
  const r = new Map();
  for (const t of tvs()) {
    let den = 0, tinh = 0, vang = 0;
    for (const s of buoi) {
      const d = map.get(s.id + t.id);
      if (t.ngay_tham_gia && ymd(new Date(s.bat_dau)) < t.ngay_tham_gia && !d) continue;
      if (d?.trang_thai === 'vang_phep') continue;
      tinh++; if (d?.trang_thai === 'co_mat') { den++; vang = 0; } else vang++;
    }
    r.set(t.id, { den, tinh, vang, tl: tinh ? pt(den, tinh) : null });
  }
  return cc = { map, buoi, r };
};
const daDong = d => { const m = new Map(D.dong_quy.filter(q => q.dot_thu_id === d.id).map(q => [q.thanh_vien_id, q])); return hd().map(t => { const q = m.get(t.id); return { t, q, du: !!q && (q.hinh_thuc === 'Miễn' || q.so_tien >= d.so_tien) }; }); };

const taiHet = async () => { const r = await Promise.all(BANG.map(b => api.doc(b))); BANG.forEach((b, i) => D[b] = r[i].map(x => gonTV(b, x))); if (toi) toi = D.bcn.find(x => x.id === toi.id) || toi; cc = null; lucTai = Date.now(); setTimeout(veThiepTruoc, 4000); setTimeout(baoViec, 1500); };
const taiLai = async (...b) => { const r = await Promise.all(b.map(x => api.doc(x))); b.forEach((x, i) => D[x] = r[i].map(y => gonTV(x, y))); cc = null; };

/* ---------- Hộp thoại ---------- */
const hop = ({ ten, than, chan = '', lop = '', dong, giu }) => {
  const d = document.createElement('dialog'); d.className = lop; d.setAttribute('aria-label', ten);
  d.innerHTML = `<div class="td"><h2>${e(ten)}</h2><button class="nut be" data-dong type="button">Đóng</button></div><div class="nd">${than}</div>${chan ? `<div class="ch">${chan}</div>` : ''}`;
  const thoatHop = async () => { if (!giu?.() || await hoi('Bỏ thay đổi?', 'Thông tin vừa nhập chưa được lưu.', 'Bỏ thay đổi', 1)) d.close(); };
  d.addEventListener('click', ev => { const o = ev.target.closest('[data-dong]'); if (o) o.dataset.a ? d.close() : thoatHop(); });
  let ngoai0 = false; const oNgoai = ev => { if (ev.target !== d) return false; const r = d.getBoundingClientRect(); return ev.clientX < r.left || ev.clientX > r.right || ev.clientY < r.top || ev.clientY > r.bottom; };
  d.addEventListener('pointerdown', ev => { ngoai0 = oNgoai(ev); }); d.addEventListener('click', ev => { if (ngoai0 && oNgoai(ev)) thoatHop(); ngoai0 = false; });
  d.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.repeat) ev.preventDefault(); else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { const b = $('[data-luu],[data-co]', d); if (b) { ev.preventDefault(); b.click(); } } });
  d.addEventListener('cancel', ev => { if (ev.target === d) { ev.preventDefault(); thoatHop(); } });
  d.addEventListener('close', () => { if (it.matches || !CSS.supports('transition-behavior', 'allow-discrete')) d.remove(); else { d.inert = true; setTimeout(() => d.remove(), 170); } dong?.(); });
  document.body.append(d); d.showModal(); return d;
};
const hoi = (ten, noi, nut, nguy) => new Promise(ok => {
  let r = false; const d = hop({ ten, lop: 'hep', than: `<p>${e(noi)}</p>`, chan: `<button class="nut" data-dong>Không</button><button class="nut ${nguy ? 'nguy' : 'chinh'}" data-co>${e(nut)}</button>`, dong: () => ok(r) });
  $('[data-co]', d).onclick = () => { r = true; d.close(); }; $('[data-co]', d).focus();
});
const oNhap = (f, v = {}) => {
  const g = v[f.k] ?? f.md ?? '', a = `name="${f.k}" ${f.bb ? 'required' : ''} ${f.tt || ''}`, c = f.ca ? 'ca' : '';
  if (f.l === 'tich') return `<label class="tich ${c}"><input type="checkbox" ${a} ${g ? 'checked' : ''}><span>${e(f.n)}${f.gy ? `<small>${e(f.gy)}</small>` : ''}</span></label>`;
  let o;
  if (f.l === 'chon') {
    const ds = f.ds.map(x => Array.isArray(x) ? x : [x, x]); if (g && !ds.some(x => x[0] === g)) ds.push([g, g]);
    o = `<select ${a}>${f.trong !== undefined ? `<option value="">${e(f.trong)}</option>` : ''}${ds.map(([x, y]) => `<option value="${e(x)}" ${x === g ? 'selected' : ''}>${e(y)}</option>`).join('')}</select>`;
  } else if (f.l === 'dai') o = `<textarea ${a}>${e(g)}</textarea>`;
  else if (f.l === 'datetime-local') o = `<input type="text" data-gio ${a} value="${e(hienGio(choInput(g)))}" placeholder="ngày/tháng/năm giờ:phút" autocomplete="off" maxlength="16" inputmode="${coChuot.matches ? 'numeric' : 'none'}">`;
  else o = `<input type="${f.l || 'text'}" ${a} value="${e(g)}" placeholder="${e(f.goi || '')}">`;
  return `<label class="${c}">${e(f.n)}${f.bb ? ' *' : ''}${o}${f.gy ? `<small>${e(f.gy)}</small>` : ''}</label>`;
};
const docForm = (form, truong) => Object.fromEntries(truong.map(f => {
  const i = form.elements[f.k]; let v = f.l === 'tich' ? i.checked : i.value.trim();
  if (f.l === 'number') v = v === '' ? null : Number(v);
  if (f.l === 'datetime-local' && v) { v = docGio(v); if (!v) throw new Error(`${f.n}: ${SAI_GIO}`); v = new Date(v).toISOString(); }
  return [f.k, v === '' ? (f.rong ?? null) : v];
}));
const bieu = ({ ten, truong, gt, luu, nut = 'Lưu', lop, dau = '' }) => {
  let doi = false; const d = hop({ ten, lop, giu: () => doi, than: `${dau}<form class="bieu">${truong.map(f => oNhap(f, gt)).join('')}</form><p class="loi an" role="alert"></p>`, chan: `<button class="nut" data-dong>Hủy</button><button class="nut chinh" data-luu>${e(nut)}</button>` });
  const f = $('form', d), b = $('[data-luu]', d), l = $('.loi', d);
  const gui = async () => {
    if (!f.reportValidity()) return; b.disabled = true; l.classList.add('an');
    try { await luu(docForm(f, truong)); d.close(); ve(); } catch (x) { l.textContent = dichLoi(x); l.classList.remove('an'); l.scrollIntoView({ block: 'nearest' }); b.disabled = false; }
  };
  f.oninput = () => { doi = true; }; f.onsubmit = ev => { ev.preventDefault(); if (!b.disabled) gui(); }; b.onclick = gui;
  f.insertAdjacentHTML('beforeend', '<button class="an" type="submit" tabindex="-1"></button>'); return d;
};
let daXoa = [];
const lam = async (f, xong) => {
  daXoa = []; document.body.classList.add('dang-tai');
  try {
    await f(); const h = daXoa; daXoa = [];
    if (xong) bao(xong, 0, h.length ? { ten: 'Hoàn tác', lam: () => lam(async () => { for (const [b, i] of h) thayDong(b, await api.sua(b, i, { deleted_at: null })); cc = null; }, 'Đã khôi phục') } : null);
    ve(); return true;
  } catch (x) { bao(dichLoi(x), 1); return false; } finally { document.body.classList.remove('dang-tai'); }
};

/* ---------- Trang tổng quan ---------- */
const thanhCot = (ds, tongSo) => ds.map(([t, n]) => `<div class="cot"><span>${e(t)}</span><div><i style="width:${pt(n, tongSo)}%"></i></div><span>${n} (${pt(n, tongSo)}%)</span></div>`).join('') || '<p class="trong">Chưa có dữ liệu</p>';
// Menu ba chấm: các thao tác nằm trong <template>, bấm mới hiện. Mỗi mục: [nhãn, hành động, thuộc tính thêm, nguy hiểm]
const bc = (ten, muc, lop = '') => { const m = muc.filter(x => x && duocLam(x[1])); return m.length ? `<span class="bc"><button class="ba-cham ${lop}" data-a="baCham" aria-haspopup="menu" aria-expanded="false" aria-label="Thao tác với ${e(ten)}">${hinh('cham')}</button><template>${m.map(([n, a, d = '', ng]) => `<button role="menuitem" data-a="${a}" ${d} ${ng ? 'class="nguy"' : ''}>${n}</button>`).join('')}</template></span>` : ''; };
const ma = i => `data-id="${i}"`;
const dongMenu = tra => { const m = $('#menu-bc'); if (!m) return; const n = m.nut; m.remove(); n.setAttribute('aria-expanded', 'false'); if (tra) n.focus(); };
const moMenu = n => {
  const cu = $('#menu-bc')?.nut; dongMenu(); if (cu === n) return;
  const m = document.createElement('div'); m.id = 'menu-bc'; m.setAttribute('role', 'menu'); m.nut = n; m.append(n.nextElementSibling.content.cloneNode(true)); document.body.append(m); n.setAttribute('aria-expanded', 'true');
  const o = n.getBoundingClientRect(); m.y0 = o.top; const w = m.offsetWidth, h = m.offsetHeight, day = innerWidth <= 820 ? 76 : 8;
  m.style.left = Math.max(8, Math.min(innerWidth - w - 8, n.matches('.o-sn') ? o.left + (o.width - w) / 2 : o.right - w)) + 'px'; m.style.top = Math.max(8, Math.min(innerHeight - day - h, o.bottom + 6 + h > innerHeight - day ? o.top - h - 6 : o.bottom + 6)) + 'px'; m.firstElementChild.focus({ preventScroll: true });
};
document.addEventListener('click', ev => { if (!ev.target.closest('[data-a=baCham]') && $('#menu-bc')) setTimeout(dongMenu); }, true);
document.addEventListener('keydown', ev => { const m = $('#menu-bc'); if (!m) return; if (ev.key === 'Escape') { ev.preventDefault(); dongMenu(1); } else if (ev.key === 'Tab') dongMenu(); else if (/^Arrow(Up|Down)$/.test(ev.key)) { ev.preventDefault(); const a = [...m.children]; a[(a.indexOf(document.activeElement) + (ev.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length].focus(); } });
addEventListener('scroll', () => { const m = $('#menu-bc'); if (m && Math.abs(m.nut.getBoundingClientRect().top - m.y0) > 8) dongMenu(); }, true); addEventListener('resize', () => dongMenu());
// Hộp chọn tự vẽ thay danh sách mặc định của trình duyệt; <select> vẫn giữ giá trị. Cảm ứng thì dùng bảng chọn của điện thoại
let kieuTro = 'mouse';
const dongChon = tra => { const h = $('#o-chon'); if (!h) return; const o = h.sel; h.remove(); o.classList.remove('dang-mo'); if (tra && o.isConnected) o.focus(); };
const moChon = (o, go = '') => {
  const cu = $('#o-chon')?.sel; dongChon(); if (cu === o || o.disabled) return;
  const ds = [...o.options], tim = ds.length > 10, h = document.createElement('div'); h.id = 'o-chon'; h.sel = o; h.popover = 'manual';
  h.innerHTML = `${tim ? `<div class="tim-c">${hinh('tim')}<input type="text" placeholder="Gõ để tìm" aria-label="Tìm trong danh sách" autocomplete="off"></div>` : ''}<ul role="listbox" tabindex="-1" aria-label="${e(o.getAttribute('aria-label') || o.closest('label')?.firstChild?.textContent?.trim() || 'Lựa chọn')}"></ul>`;
  const u = $('ul', h), i = $('input', h); let k = ds, c = Math.max(0, o.selectedIndex);
  const to = cuon => { [...u.children].forEach((x, n) => x.classList.toggle('tro', n === c)); const x = u.children[c]; if (cuon) x?.scrollIntoView({ block: 'nearest' }); if (x?.id) (i || u).setAttribute('aria-activedescendant', x.id); };
  const ve1 = () => { const q = khongDau(i?.value.trim() || ''); k = ds.filter(x => khongDau(x.text).includes(q)); if (q) c = 0; u.innerHTML = k.map((x, n) => `<li role="option" id="oc${n}" data-n="${n}" aria-selected="${x.selected}"><span>${e(x.text)}</span>${hinh('tich')}</li>`).join('') || '<li class="mo">Không có mục nào khớp</li>'; to(1); };
  const lay = n => { const x = k[n]; if (!x) return; const doi = o.value !== x.value; o.value = x.value; dongChon(1); if (doi) for (const t of ['input', 'change']) o.dispatchEvent(new Event(t, { bubbles: true })); };
  (o.closest('dialog') || document.body).append(h); h.showPopover(); o.classList.add('dang-mo'); if (i) i.value = go;
  const r = (o.closest('.thanh-loc label') || o).getBoundingClientRect(); h.y0 = r.top; h.style.minWidth = Math.max(170, r.width) + 'px'; ve1();
  const duoi = innerHeight - r.bottom - 14, tren = r.top - 14, len = duoi < Math.min(h.offsetHeight, 220) && tren > duoi; h.style.maxHeight = Math.min(360, len ? tren : duoi) + 'px';
  h.style.left = Math.max(8, Math.min(innerWidth - h.offsetWidth - 8, r.left)) + 'px'; h.style.top = (len ? r.top - h.offsetHeight - 6 : r.bottom + 6) + 'px'; to(1);
  let go1 = '', hen; (i || u).focus({ preventScroll: true }); if (i) i.oninput = ve1;
  u.onclick = ev => { const x = ev.target.closest('[data-n]'); if (x) lay(+x.dataset.n); }; u.onpointermove = ev => { const x = ev.target.closest('[data-n]'); if (x && +x.dataset.n !== c) { c = +x.dataset.n; to(); } };
  h.onkeydown = ev => {
    const d = { ArrowDown: 1, ArrowUp: -1, PageDown: 8, PageUp: -8 }[ev.key]; ev.stopPropagation();
    if (d) { ev.preventDefault(); if (k.length) { c = Math.abs(d) === 1 ? (c + d + k.length) % k.length : Math.max(0, Math.min(k.length - 1, c + d)); to(1); } }
    else if (ev.key === 'Enter' || (ev.key === ' ' && !i)) { ev.preventDefault(); if (!ev.repeat) lay(c); } else if (ev.key === 'Escape') { ev.preventDefault(); dongChon(1); } else if (ev.key === 'Tab') dongChon(1);
    else if (!i && (ev.key === 'Home' || ev.key === 'End')) { ev.preventDefault(); c = ev.key === 'Home' ? 0 : k.length - 1; to(1); }
    else if (!i && ev.key.length === 1 && !ev.ctrlKey && !ev.metaKey) { go1 += khongDau(ev.key); clearTimeout(hen); hen = setTimeout(() => { go1 = ''; }, 700); const n = k.findIndex(x => khongDau(x.text).startsWith(go1)); if (n >= 0) { c = n; to(1); } }
  };
};
document.addEventListener('pointerdown', ev => { kieuTro = ev.pointerType; if (!ev.target.closest?.('#o-chon') && $('#o-chon')?.sel !== ev.target) dongChon(); }, true);
document.addEventListener('mousedown', ev => { const o = ev.target.closest?.('select'); if (o && ev.button === 0 && kieuTro !== 'touch') { ev.preventDefault(); o.focus({ preventScroll: true }); moChon(o); } }, true);
document.addEventListener('keydown', ev => { const o = ev.target; if (o?.tagName !== 'SELECT' || ev.ctrlKey || ev.metaKey) return; if ([' ', 'Enter', 'ArrowDown', 'ArrowUp'].includes(ev.key)) { ev.preventDefault(); ev.stopPropagation(); if (!ev.repeat) moChon(o); } else if (ev.key.length === 1 && !ev.altKey) { ev.preventDefault(); ev.stopPropagation(); moChon(o, o.options.length > 10 ? ev.key : ''); } }, true);
addEventListener('scroll', ev => { const h = $('#o-chon'); if (h && !h.contains(ev.target) && Math.abs((h.sel.closest('.thanh-loc label') || h.sel).getBoundingClientRect().top - h.y0) > 8) dongChon(); }, true); addEventListener('resize', () => { if (!$('#o-chon input')) dongChon(); });
/* Lịch chọn ngày giờ: thay lịch cũ của trình duyệt trên máy tính, điện thoại giữ bộ chọn của máy */
const laNgay = o => o?.tagName === 'INPUT' && (o.type === 'date' || 'gio' in o.dataset) && !o.disabled && !o.readOnly;
const dongLich = tra => { const h = $('#o-lich'); if (!h) return; const o = h.o; h.remove(); o.classList.remove('dang-mo'); if (tra && o.isConnected) o.focus(); };
const moLich = (o, vaoLich) => {
  if ($('#o-lich')?.o === o) return vaoLich && $('#o-lich [tabindex="0"]')?.focus(); dongLich(); dongChon();
  const coGio = 'gio' in o.dataset, lay = () => coGio ? docGio(o.value) : o.value, h = document.createElement('div'); h.id = 'o-lich'; h.o = o; h.popover = 'manual'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Chọn ngày' + (coGio ? ' giờ' : ''));
  const doc = () => { const [n, t] = lay().split('T'); return { n: n || '', t: t?.slice(0, 5) || '' }; };
  const ra = (a, b) => (a = a.slice(0, 10), (o.min && a < o.min.slice(0, b)) || (o.max && a > o.max.slice(0, b)));
  const sinh = o.name === 'ngay_sinh' && !doc().n; let kieu = sinh ? 'nam' : 'ngay', tro = doc().n || (sinh ? `${new Date().getFullYear() - 20}-01-01` : o.name === 'ket_thuc' && docGio(o.form?.elements.bat_dau?.value || '').slice(0, 10) || nay()), xem = tro.slice(0, 7);
  const ghi = (n, t) => { o.value = coGio ? hienGio(`${n}T${t || doc().t || '19:00'}`) : n; o.setCustomValidity(''); for (const k of ['input', 'change']) o.dispatchEvent(new Event(k, { bubbles: true })); };
  const cong = (n, d) => { const [y, m, x] = n.split('-').map(Number); return ymd(new Date(y, m - 1, x + d)); };
  const congT = k => { const [y, m] = xem.split('-').map(Number), d = new Date(y, m - 1 + k, 1); xem = ymd(d).slice(0, 7); tro = `${xem}-${p2(Math.min(+tro.slice(8), new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()))}`; };
  const ve1 = tieu => {
    const { n, t } = doc(), [y, m] = xem.split('-').map(Number), n0 = Math.floor(y / 12) * 12; let o1 = '';
    if (kieu === 'ngay') { const d0 = cong(xem + '-01', -((new Date(y, m - 1, 1).getDay() + 6) % 7)); for (let i = 0; i < 42; i++) { const d = cong(d0, i); o1 += `<button type="button" data-d="${d}" tabindex="${d === tro ? 0 : -1}" class="${d.slice(0, 7) === xem ? '' : 'ngoai-t'}${d === nay() ? ' nay' : ''}" aria-pressed="${d === n}" aria-label="${ngay(d)}" ${ra(d, 10) ? 'disabled' : ''}>${+d.slice(8)}</button>`; } }
    else if (kieu === 'thang') for (let i = 1; i <= 12; i++) o1 += `<button type="button" data-th="${i}" aria-pressed="${i === m}" ${ra(`${y}-${p2(i)}`, 7) ? 'disabled' : ''}>Tháng ${i}</button>`;
    else for (let i = n0; i < n0 + 12; i++) o1 += `<button type="button" data-nam="${i}" aria-pressed="${i === y}" ${ra(String(i), 4) ? 'disabled' : ''}>${i}</button>`;
    const ten = kieu === 'ngay' ? `Tháng ${m}, ${y}` : kieu === 'thang' ? `Năm ${y}` : `${n0} - ${n0 + 11}`, [g, p] = t.split(':'), phut = [...new Set([...Array(12)].map((_, i) => p2(i * 5)).concat(p || []))].sort();
    h.innerHTML = `<div class="l-ngay"><div class="l-dau"><button type="button" class="l-ten" data-l="ten" ${kieu === 'nam' ? 'disabled' : ''}>${ten}${kieu === 'nam' ? '' : hinh('sau')}</button><span><button type="button" data-l="-1" aria-label="Lùi">${hinh('truoc')}</button><button type="button" data-l="1" aria-label="Tiến">${hinh('sau')}</button></span></div>${kieu === 'ngay' ? `<div class="l-thu">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(x => `<i>${x}</i>`).join('')}</div>` : ''}<div class="l-o ${kieu}">${o1}</div><div class="l-chan">${o.required ? '<span></span>' : '<button type="button" data-l="xoa">Xóa</button>'}<button type="button" data-l="nay">${coGio ? 'Bây giờ' : 'Hôm nay'}</button></div></div>${coGio ? `<div class="l-gio"><div class="l-cot"><b>Giờ</b><div>${[...Array(24)].map((_, i) => `<button type="button" data-g="${p2(i)}" aria-pressed="${g === p2(i)}">${p2(i)}</button>`).join('')}</div></div><div class="l-cot"><b>Phút</b><div>${phut.map(x => `<button type="button" data-p="${x}" aria-pressed="${p === x}">${x}</button>`).join('')}</div></div><button type="button" class="l-xong" data-l="xong">Xong</button></div>` : ''}`;
    h.querySelectorAll('.l-cot>div').forEach(c => { const x = $('[aria-pressed=true]', c) || $('[data-g="19"]', c); if (x) c.scrollTop = x.offsetTop - c.offsetTop - c.clientHeight / 2 + 18; }); if (tieu) $('[tabindex="0"]', h)?.focus();
  };
  h.onclick = ev => {
    const b = ev.target.closest('button'); if (!b) return; const x = b.dataset, f = h.contains(document.activeElement), { n, t } = doc(); ev.preventDefault(); ev.stopPropagation();
    if (x.d) { tro = x.d; xem = tro.slice(0, 7); ghi(x.d); if (!coGio) return dongLich(1); } else if (x.th) { xem = `${xem.slice(0, 4)}-${p2(x.th)}`; congT(0); kieu = 'ngay'; } else if (x.nam) { xem = `${x.nam}-${xem.slice(5)}`; kieu = 'thang'; }
    else if (x.g) ghi(n || tro, `${x.g}:${t.slice(3) || '00'}`); else if (x.p) ghi(n || tro, `${t.slice(0, 2) || '19'}:${x.p}`);
    else if (x.l === 'ten') kieu = kieu === 'ngay' ? 'thang' : 'nam'; else if (x.l === 'xong') { if (!n) ghi(tro); return dongLich(1); } else if (x.l === 'xoa') { o.value = ''; o.setCustomValidity(''); for (const k of ['input', 'change']) o.dispatchEvent(new Event(k, { bubbles: true })); return dongLich(1); }
    else if (x.l === 'nay') { const d = new Date(); if (ra(nay(), 10)) return; tro = nay(); xem = tro.slice(0, 7); kieu = 'ngay'; ghi(tro, `${p2(d.getHours())}:${p2(d.getMinutes())}`); if (!coGio) return dongLich(1); }
    else if (x.l) congT(x.l * (kieu === 'ngay' ? 1 : kieu === 'thang' ? 12 : 144));
    ve1(f && x.d);
  };
  h.onkeydown = ev => {
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); return dongLich(1); } ev.stopPropagation(); if (kieu !== 'ngay' || !ev.target.dataset.d) return;
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key], th = { PageUp: -1, PageDown: 1 }[ev.key]; if (!d && !th) return; ev.preventDefault(); if (th) congT(th); else { tro = cong(tro, d); xem = tro.slice(0, 7); } ve1(1);
  };
  h.dongBo = () => { const { n } = doc(); if (n && n >= '1900') { tro = n; xem = n.slice(0, 7); kieu = 'ngay'; } ve1(); };
  h.onpointerdown = ev => { if (ev.target.closest('button')) ev.preventDefault(); };
  (o.closest('dialog') || document.body).append(h); h.showPopover(); o.classList.add('dang-mo'); ve1(vaoLich);
  const r = o.getBoundingClientRect(), H1 = h.offsetHeight, duoi = innerHeight - r.bottom - 14; h.y0 = r.top;
  h.style.left = Math.max(8, Math.min(innerWidth - h.offsetWidth - 8, r.left)) + 'px'; h.style.top = Math.max(8, duoi >= H1 ? r.bottom + 6 : r.top - H1 - 6 >= 8 ? r.top - H1 - 6 : innerHeight - H1 - 8) + 'px';
};
document.addEventListener('pointerdown', ev => { const h = $('#o-lich'); if (h && !h.contains(ev.target) && ev.target !== h.o) dongLich(); }, true);
document.addEventListener('click', ev => { if (laNgay(ev.target) && (coChuot.matches || 'gio' in ev.target.dataset)) { ev.preventDefault(); moLich(ev.target); } }, true);
document.addEventListener('keydown', ev => { const o = ev.target, h = $('#o-lich'); if (h?.o === o && (ev.key === 'Escape' || ev.key === 'Enter')) { ev.preventDefault(); ev.stopPropagation(); return dongLich(); } if (h?.o === o && ev.key === 'Tab') return dongLich(); if (coChuot.matches && laNgay(o) && ((ev.key === ' ' && !('gio' in o.dataset)) || ev.key === 'F4' || (ev.altKey && ev.key === 'ArrowDown'))) { ev.preventDefault(); ev.stopPropagation(); moLich(o, 1); } }, true);
document.addEventListener('input', ev => { const h = $('#o-lich'), o = ev.target;
  // Gõ liền số, web tự thêm dấu: 161220261900 thành 16/12/2026 19:00
  if (ev.isTrusted && o.dataset && 'gio' in o.dataset) { if (o.selectionStart === o.value.length && !ev.inputType?.startsWith('delete')) { const c = o.value.replace(/\D/g, '').slice(0, 12); o.value = [c.slice(0, 2), c.slice(2, 4), c.slice(4, 8)].filter(Boolean).join('/') + (c.length > 8 ? ' ' + c.slice(8, 10) + (c.length > 10 ? ':' + c.slice(10) : '') : ''); } o.setCustomValidity(o.value && !docGio(o.value) ? 'Hãy ' + SAI_GIO : ''); } if (h?.o === ev.target && ev.isTrusted) h.dongBo(); });
addEventListener('scroll', ev => { const h = $('#o-lich'); if (h && !h.contains(ev.target) && Math.abs(h.o.getBoundingClientRect().top - h.y0) > 8) dongLich(); }, true); addEventListener('resize', () => dongLich());
const nhom = (a, f) => { const m = new Map(); a.forEach(x => { const k = f(x) || 'Chưa cập nhật'; m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((x, y) => y[1] - x[1]); };
const CC = { lien_chi_hoi: ['Khoa', t => t.lien_chi_hoi], khoahoc: ['Khóa', khoaHoc], gioi_tinh: ['Giới tính', t => t.gioi_tinh], dan_toc: ['Dân tộc', t => t.dan_toc], ban: ['Ban', t => tenBan(t.ban_id) || 'Chưa vào ban'], trinh_do: ['Trình độ', t => t.trinh_do] };
const dongSK = s => { const d = new Date(s.bat_dau); return `<li><div class="hang" style="flex-wrap:nowrap"><div class="lich"><small>Th ${d.getMonth() + 1}</small><b>${d.getDate()}</b></div><div><button class="lk" data-a="moSK" data-id="${s.id}">${e(s.ten)}</button><div class="mo nho">${gio(s.bat_dau)}${s.dia_diem ? ', ' + e(s.dia_diem) : ''}</div></div></div><div class="hang cuoi">${s.mo_diem_danh ? the('Đang điểm danh', 's') : the(s.loai, 'x')}${bc(s.ten, [['Mở điểm danh', 'moSK', ma(s.id)], ['Sửa', 'suaSK', ma(s.id)], quyenXoa() && ['Xóa', 'xoaSK', ma(s.id), 1]])}</div></li>`; };
const thieu = t => ['ngay_sinh', 'sdt', 'chi_hoi', 'lien_chi_hoi', 'gioi_tinh'].filter(k => !t[k]);
const dongNK = n => `<li><div><b>${e(D.bcn.find(b => b.email === n.email)?.ho_ten || n.email || (n.bang === 'don_dang_ky' ? 'Trang công khai' : 'Hệ thống'))}</b> ${e(n.hanh_dong.toLowerCase())} ${e(TEN_BANG[n.bang] || n.bang)}${n.doi_tuong ? ` <b>${e(n.doi_tuong)}</b>` : ''}</div><span class="mo nho">${ngayGio(n.luc)}</span></li>`;
/* Lịch tháng: sự kiện, sinh nhật, hạn chót */
const trongNgay = n => ({
  sk: sks().filter(s => ymd(new Date(s.bat_dau)) === n).sort((a, b) => a.bat_dau < b.bat_dau ? -1 : 1),
  sn: hd().filter(t => t.ngay_sinh?.slice(5) === n.slice(5)),
  han: [...D.cong_viec.filter(v => v.han === n && v.trang_thai !== 'Xong').map(v => ['suaViec', v.id, v.tieu_de]), ...D.dot_thu.filter(d => d.han_nop === n && !d.ket_thuc).map(d => ['moDT', d.id, 'Hạn đóng ' + d.ten])]
});
const lich = to => {
  const [y, m] = T.thang.split('-').map(Number), dau1 = new Date(y, m - 1, 1), lui = (dau1.getDay() + 6) % 7, so = new Date(y, m, 0).getDate(), o = [];
  for (let i = 0; i < lui; i++) o.push('<span></span>');
  for (let d = 1; d <= so; d++) {
    const n = `${T.thang}-${p2(d)}`, x = trongNgay(n), mt = [x.sk.length && `${x.sk.length} sự kiện`, x.sn.length && `${x.sn.length} sinh nhật`, x.han.length && `${x.han.length} hạn chót`].filter(Boolean).join(', ');
    o.push(`<button data-a="ngay" data-id="${n}" class="${n === nay() ? 'nay' : ''}" aria-pressed="${n === T.ngay}" aria-label="Ngày ${d}${mt ? ', ' + mt : ''}"><b>${d}</b>${to ? x.sk.slice(0, 2).map(s => `<em>${e(s.ten)}</em>`).join('') : ''}<span class="cham">${x.sk.length ? '<i class="c1"></i>' : ''}${x.sn.length ? '<i class="c2"></i>' : ''}${x.han.length ? '<i class="c3"></i>' : ''}</span></button>`);
  }
  let ct = '';
  if (T.ngay.startsWith(T.thang)) {
    const x = trongNgay(T.ngay), ds = [...x.sk.map(s => `<li><button class="lk" data-a="moSK" data-id="${s.id}">${e(s.ten)}</button><span class="mo nho">${gio(s.bat_dau)}</span></li>`), ...x.sn.map(t => `<li><button class="lk" data-a="xemTV" data-id="${t.id}">${e(t.ho_ten)}</button>${the('Sinh nhật', 'l')}</li>`), ...x.han.map(([a, i, t]) => `<li><button class="lk" data-a="${a}" data-id="${i}">${e(t)}</button>${the('Hạn chót', 'v')}</li>`)];
    ct = `<div class="ngay-ct"><div class="hang gian"><h3>${T.ngay === nay() ? 'Hôm nay' : 'Ngày ' + ngay(T.ngay)}</h3><button class="lk nho" data-a="themSKNgay" data-id="${T.ngay}">Thêm sự kiện</button></div><ul class="ds">${ds.join('') || '<li class="mo">Không có gì trong ngày này.</li>'}</ul></div>`;
  }
  return `<div class="hang gian"><h2>Tháng ${m}, ${y}</h2><div class="hang"><button class="nut be" data-a="thang" data-id="0">Hôm nay</button><button class="nut be vuong" data-a="thang" data-id="-1" aria-label="Tháng trước">${hinh('truoc')}</button><button class="nut be vuong" data-a="thang" data-id="1" aria-label="Tháng sau">${hinh('sau')}</button></div></div>
  <div class="lich-t ${to ? 'to' : ''}">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map(t => `<span class="thu">${t}</span>`).join('')}${o.join('')}</div><p class="chu-giai nho mo"><span><i class="c1"></i>Sự kiện</span><span><i class="c2"></i>Sinh nhật</span><span><i class="c3"></i>Hạn chót</span></p>${ct}`;
};

/* Từ tiếng Trung mỗi ngày */
const TU = [['学习', 'xuéxí', 'học tập'], ['朋友', 'péngyou', 'bạn bè'], ['努力', 'nǔlì', 'nỗ lực'], ['开心', 'kāixīn', 'vui vẻ'], ['加油', 'jiāyóu', 'cố lên'], ['希望', 'xīwàng', 'hy vọng'], ['机会', 'jīhuì', 'cơ hội'], ['时间', 'shíjiān', 'thời gian'], ['梦想', 'mèngxiǎng', 'ước mơ'], ['成功', 'chénggōng', 'thành công'], ['健康', 'jiànkāng', 'khỏe mạnh'], ['习惯', 'xíguàn', 'thói quen'], ['文化', 'wénhuà', 'văn hóa'], ['练习', 'liànxí', 'luyện tập'], ['进步', 'jìnbù', 'tiến bộ'], ['勇敢', 'yǒnggǎn', 'dũng cảm'], ['帮助', 'bāngzhù', 'giúp đỡ'], ['认真', 'rènzhēn', 'nghiêm túc, chăm chú'], ['旅行', 'lǚxíng', 'du lịch'], ['音乐', 'yīnyuè', 'âm nhạc'], ['故事', 'gùshi', 'câu chuyện'], ['世界', 'shìjiè', 'thế giới'], ['未来', 'wèilái', 'tương lai'], ['快乐', 'kuàilè', 'vui sướng'], ['团结', 'tuánjié', 'đoàn kết'], ['经验', 'jīngyàn', 'kinh nghiệm'], ['简单', 'jiǎndān', 'đơn giản'], ['重要', 'zhòngyào', 'quan trọng'], ['参加', 'cānjiā', 'tham gia'], ['互相', 'hùxiāng', 'lẫn nhau'], ['坚持', 'jiānchí', 'kiên trì']];
const SO = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const soH = n => n < 10 ? SO[n] : (n < 20 ? '十' : SO[Math.floor(n / 10)] + '十') + SO[n % 10];
const ngayH = d => `${soH(d.getMonth() + 1)}月${soH(d.getDate())}日 星期${'日一二三四五六'[d.getDay()]}`;
const coHan = t => /\p{Script=Han}/u.test(t);
// Chỉ tải đúng các chữ Hán đang dùng, gộp dần khi sang trang khác
const napChu = t => { const l = $('#chu') || Object.assign(document.createElement('link'), { id: 'chu', rel: 'stylesheet' }), c = [...new Set((l.dataset.t || '') + t)].filter(coHan).sort().join(''); if (c === (l.dataset.t || '')) return l.cho; l.dataset.t = c; l.cho = new Promise(ok => { l.onload = l.onerror = ok; setTimeout(ok, 4000); }); l.href = 'https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&display=swap&text=' + encodeURIComponent(c + '，。'); if (!l.isConnected) document.head.append(l); return l.cho; };
const khauHieu = (t, the = 'p') => { const h = coHan(t); if (h) napChu(t); return `<${the} class="khau-hieu${h ? ' han' : ''}"${h ? ' lang="zh"' : ''}>${e(t)}</${the}>`; };

// Bộ lọc nhanh ở Tổng quan: đếm ngay số người khớp, bấm nút mới sang trang Thành viên
const demLoc0 = () => { const f = T.loc0; return hd().filter(t => (!f.khoa || t.lien_chi_hoi === f.khoa) && (!f.khoahoc || khoaHoc(t) === f.khoahoc) && (!f.ban || (f.ban === '0' ? !t.ban_id : t.ban_id === f.ban))).length; };
const pTongQuan = () => {
  const a = hd(), c = chuyenCan(), tl = [...c.r].filter(([i]) => tv(i).trang_thai === 'Hoạt động').map(x => x[1]);
  const den = tong(tl, x => x.den), tinh = tong(tl, x => x.tinh), don = D.don_dang_ky.filter(d => d.trang_thai === 'Chờ duyệt').length, gn = new Date(), h = gn.getHours();
  const toiSK = sks().filter(s => new Date(s.ket_thuc || +new Date(s.bat_dau) + 72e5) >= gn).sort((x, y) => x.bat_dau < y.bat_dau ? -1 : 1);
  const tu = TU[Math.floor((Date.UTC(gn.getFullYear(), gn.getMonth(), gn.getDate()) / 864e5) % TU.length)]; napChu(tu[0]);
  const viec = [], them = (n, chu, act, nut, dl = '') => n && viec.push(`<li><div><b class="so dem">${n}</b>${chu}</div><button class="nut be" data-a="${act}" ${dl}>${nut}</button></li>`);
  them(dsSN(0, 0).filter(x => !x.th?.gui_boi).length, 'người sinh nhật hôm nay chưa được chúc', 'di', 'Gửi thiệp', 'data-id="sinh-nhat"');
  them(don, 'đơn đăng ký chờ duyệt', 'di', 'Duyệt', 'data-id="tuyen"');
  them(D.cong_viec.filter(v => v.trang_thai !== 'Xong' && v.han && v.han < nay()).length, 'công việc quá hạn', 'di', 'Xem', 'data-id="viec"');
  them(a.filter(t => c.r.get(t.id)?.vang >= 3).length, 'người vắng từ 3 buổi liên tiếp', 'dsVang', 'Xem');
  them(a.filter(t => thieu(t).length).length, 'hồ sơ thiếu thông tin', 'dsThieu', 'Xem');
  them(D.ban.length && a.filter(t => !t.ban_id).length, 'người chưa vào ban', 'tvBan', 'Chia ban', 'data-id="0"');
  const dot = D.dot_thu.filter(d => !d.ket_thuc).sort((x, y) => vn.compare(x.ten, y.ten)), b5 = c.buoi.slice(-6);
  const loc0 = demLoc0(), thu = dot.map(d => { const x = daDong(d); return [d, x.filter(y => y.du).length, x.length]; }).filter(x => x[1] < x[2])[0];
  const oLoc = (k, n, hi, trong, ds) => `<label>${hinh(hi)}<span>${n}</span><select data-c="loc0" data-k="${k}"><option value="">${trong}</option>${ds.map(x => { const [v, t] = [].concat(x, x); return `<option value="${e(v)}" ${T.loc0[k] === v ? 'selected' : ''}>${e(String(t).replace(/^(Khoa|Ban) (?=\S)/, ''))}</option>`; }).join('')}</select></label>`;
  const bo = (hi, so, n) => `<div>${hinh(hi)}<b>${so}</b><span>${n}</span></div>`;
  // Khung bên phải: mỗi bảng một trang, bấm mũi tên để chuyển
  const tam = [['quy', 'Quỹ CLB', `<div class="hang gian"><div><h2>Quỹ CLB</h2><p class="mo">${thu ? `${e(thu[0].ten)}${thu[0].han_nop ? `, ${thu[0].han_nop < nay() ? 'đã quá hạn' : 'hạn'} ${ngay(thu[0].han_nop)}` : ''}` : 'Không còn đợt thu nào dở dang'}</p></div><button class="tron" data-a="di" data-id="quy" aria-label="Mở sổ quỹ">${hinh('mui')}</button></div>
  <div class="ba-so">${bo('vi', tien(soDu()), 'trong quỹ')}${thu ? bo('xong', thu[1], 'đã đóng') + bo('cho', thu[2] - thu[1], 'chưa đóng') : bo('su-kien', toiSK.length, 'sự kiện tới') + bo('tuyen', don, 'đơn chờ')}</div>
  <button class="nut-d" ${thu ? `data-a="moDT" data-id="${thu[0].id}"` : 'data-a="di" data-id="quy"'}>${thu ? 'Xem người chưa đóng' : 'Mở sổ quỹ'}${hinh('di')}</button>`],
    ['lich', 'Lịch', lich()],
    ['sap', 'Sắp diễn ra', `<h2>Sắp diễn ra</h2>${toiSK.length ? `<ul class="ds">${toiSK.slice(0, 4).map(dongSK).join('')}</ul>` : '<p class="mo">Chưa có buổi nào sắp tới.</p>'}`],
    ['viec', 'Cần xử lý', `<h2>Cần xử lý</h2><ul class="ds">${viec.join('') || '<li class="mo">Không còn việc tồn.</li>'}</ul>`],
    dot.length && ['thu', 'Thu quỹ', `<h2>Thu quỹ</h2><ul class="ds">${dot.map(d => { const x = daDong(d), n = x.filter(y => y.du).length; return `<li><div style="flex:1"><div class="hang gian"><button class="lk" data-a="moDT" data-id="${d.id}">${e(d.ten)}</button><span class="nho"><b class="so">${x.length - n}</b> người chưa đóng</span></div><div class="tien" style="margin:8px 0 4px"><i style="width:${pt(n, x.length)}%"></i></div><span class="mo nho">${n}/${x.length} người đã đóng${d.han_nop ? `, hạn ${ngay(d.han_nop)}` : ''}</span></div></li>`; }).join('')}</ul>`],
    ['cc', 'Cơ cấu thành viên', `<h2>Cơ cấu thành viên</h2><div class="tab">${Object.entries(CC).map(([k, v]) => `<button data-a="cc" data-id="${k}" aria-pressed="${T.cc === k}">${v[0]}</button>`).join('')}</div>${thanhCot(nhom(a, CC[T.cc][1]).map(([t, n]) => [t.replace(/^Khoa (?=\S)/, ''), n]), a.length)}`],
    b5.length && ['buoi', 'Người dự các buổi', `<h2>Số người dự các buổi gần đây</h2>${b5.map(s => { const n = D.diem_danh.filter(d => d.su_kien_id === s.id && d.trang_thai === 'co_mat').length; return `<div class="cot"><button class="lk" data-a="moSK" data-id="${s.id}">${e(s.ten)}</button><div><i style="width:${Math.min(100, pt(n, a.length))}%"></i></div><span>${n} người</span></div>`; }).join('')}`],
    ['nk', 'Hoạt động gần đây', `<div class="hang gian"><h2>Hoạt động gần đây</h2><button class="lk nho" data-a="di" data-id="nhat-ky">Xem tất cả</button></div><ul class="ds">${D.nhat_ky.slice(0, 5).map(dongNK).join('') || '<li class="mo">Chưa có thao tác nào.</li>'}</ul>`]].filter(Boolean), vt = Math.max(0, tam.findIndex(x => x[0] === T.tam)), n8 = tam.length, ke = k => tam[(vt + k + n8) % n8];
  const mui = (k, h, c) => `<button class="mui-t ${c}" data-a="tam" data-id="${ke(k)[0]}" data-huong="${k}" aria-label="${k > 0 ? 'Xem tiếp' : 'Xem trước'}: ${ke(k)[1]}" title="${ke(k)[1]}">${hinh(h)}</button>`;
  return `<section class="canh-dau"><div class="tren"><button class="vien-t" data-a="themSK">${hinh('su-kien')}Tạo sự kiện</button><div class="thanh-loc" role="group" aria-label="Lọc nhanh thành viên">${oLoc('khoa', 'Khoa', 'hoc', 'Tất cả khoa', duyNhat(a.map(t => t.lien_chi_hoi)))}${oLoc('khoahoc', 'Khóa', 'su-kien', 'Tất cả khóa', duyNhat(a.map(khoaHoc)))}${oLoc('ban', 'Ban', 'ban', 'Tất cả ban', [...dsBan(), ['0', 'Chưa vào ban']])}<button class="vien-t" data-a="xemLoc0"><span id="loc0">Xem ${loc0} người</span>${hinh('di')}</button></div></div>
  <div class="loi-chao"><p class="ngay-h" lang="zh">${ngayH(gn)}</p><h1>Chào buổi ${h < 11 ? 'sáng' : h < 13 ? 'trưa' : h < 18 ? 'chiều' : 'tối'},<br>${e(toi.ho_ten || 'bạn')}</h1><p>${viec.length || dot.length ? `<button class="lk-s" data-a="tam" data-id="viec" data-huong="1">Có ${viec.length + dot.length} việc cần để ý</button>.` : 'Không còn việc tồn.'} ${toiSK[0] ? `Buổi tiếp theo: ${e(toiSK[0].ten)}, ${ngayGio(toiSK[0].bat_dau)}.` : 'Chưa có buổi sinh hoạt nào sắp tới.'}</p><p class="tu-nay"><b lang="zh">${tu[0]}</b><span><i lang="zh-Latn">${tu[1]}</i>${tu[2]}</span></p></div>
  <div class="duoi-c"><section class="the-k"><h2>Tìm thành viên</h2><form class="tim-tv" data-f="timTV">${hinh('tim')}<input type="search" name="q" placeholder="Tên, mã SV hoặc SĐT" aria-label="Tìm thành viên" autocomplete="off"><button aria-label="Tìm">${hinh('di')}</button></form><div class="nhom-tv"><div class="chong" aria-hidden="true">${a.slice().sort((x, y) => x.created_at < y.created_at ? 1 : -1).slice(0, 3).map(t => mat(t.ho_ten)).join('')}</div><div><b>${a.length}</b><span>thành viên${tinh ? `, chuyên cần ${pt(den, tinh)}%` : ' đang hoạt động'}</span></div><button class="nut" data-a="themTV">Thêm</button></div></section>
  <section class="the-k quy-k tam-k" aria-label="Bảng tổng hợp, ${tam[vt][1]}"><div class="tam-n" data-k="${tam[vt][0]}">${tam[vt][2]}</div><div class="tam-d">${mui(-1, 'truoc', 'trai')}<div>${tam.map((x, i) => `<button data-a="tam" data-id="${x[0]}" data-huong="${i < vt ? -1 : 1}" aria-label="${x[1]}" title="${x[1]}" ${i === vt ? 'aria-current="true"' : ''}></button>`).join('')}</div>${mui(1, 'sau', 'phai')}</div></section></div></section>`;
};
const dau = (t, p, nut = '') => `<div class="dau"><button class="lui" data-a="lui" aria-label="Quay lại" title="Quay lại">${hinh('truoc')}</button><div><h1>${t}</h1>${p ? `<p class="mo">${p}</p>` : ''}</div><div class="hang">${nut}</div></div>`;

/* ---------- Thành viên ---------- */
const locTV = () => {
  const q = khongDau(T.q), c = chuyenCan().r;
  const r = tvs().filter(t => (!q || khongDau(`${t.mssv} ${t.ho_ten} ${t.sdt} ${t.chi_hoi} ${t.email || ''}`).includes(q)) && (!T.khoa || t.lien_chi_hoi === T.khoa) && (!T.khoahoc || khoaHoc(t) === T.khoahoc) && (!T.ban || (T.ban === '0' ? !t.ban_id : t.ban_id === T.ban)) && (!T.tt || t.trang_thai === T.tt) && (!T.cv || t.chuc_vu === T.cv)
    && (T.db !== 'vang' || c.get(t.id)?.vang >= 3) && (T.db !== 'thieu' || thieu(t).length));
  const g = t => T.sort === 'cc' ? (c.get(t.id)?.tl ?? -1) : T.sort === 'ban' ? tenBan(t.ban_id) : t[T.sort] || '';
  return r.sort((a, b) => T.chieu * (T.sort === 'ho_ten' ? soTen(a.ho_ten, b.ho_ten) : T.sort === 'cc' ? g(a) - g(b) : vn.compare(g(a), g(b))));
};
const tuyen = (k, trong, ds) => `<select data-c="loc" data-k="${k}" aria-label="${e(trong)}"><option value="">${e(trong)}</option>${ds.map(x => Array.isArray(x) ? x : [x, x]).map(([a, b]) => `<option value="${e(a)}" ${T[k] === a ? 'selected' : ''}>${e(b)}</option>`).join('')}</select>`;
const duyNhat = a => [...new Set(a.filter(Boolean))].sort(vn.compare);
const dsBan = () => D.ban.map(b => [b.id, b.ten]);
const MAU = ['#8c1a20', '#0d5b45', '#7a4a06', '#1f4f7a', '#6a2c68', '#3f5a18'];
const mat = t => { const x = t.trim().split(/\s+/), c = (x.length > 1 ? x.at(-2)[0] : '') + x.at(-1)[0]; let h = 0; for (const k of t) h = (h * 31 + k.codePointAt(0)) % 997; return `<span class="mat" style="background:${MAU[h % MAU.length]}" aria-hidden="true">${e(c.toUpperCase())}</span>`; };
const soDT = t => !t.sdt ? '<span class="mo">Chưa có</span>' : T.hienSdt ? `<a href="tel:${e(t.sdt)}">${e(t.sdt)}</a>` : e(t.sdt.slice(0, 3) + '****' + t.sdt.slice(-3));
// Đủ các cột như trang HSV ICTU, cộng thêm Ban, Trình độ, Email, Chuyên cần
const trongO = v => v ? e(v) : '<span class="mo">Chưa có</span>';
const COT_TV = [
  ['mssv', 'Mã sinh viên', t => e(t.mssv), 1], ['ngay_sinh', 'Ngày sinh', t => trongO(ngay(t.ngay_sinh)), 1], ['gioi_tinh', 'Giới tính', t => trongO(t.gioi_tinh)], ['dan_toc', 'Dân tộc', t => trongO(t.dan_toc)],
  ['chi_hoi', 'Chi hội', t => trongO(t.chi_hoi)], ['lien_chi_hoi', 'Liên Chi hội', t => trongO(t.lien_chi_hoi)], ['chuc_vu', 'Chức vụ', t => t.chuc_vu === 'Thành viên' ? 'Thành viên' : the(t.chuc_vu)], ['sdt', 'SĐT', t => soDT(t), 1],
  ['ban', 'Ban', t => trongO(tenBan(t.ban_id))], ['trinh_do', 'Trình độ', t => trongO(t.trinh_do)], ['email', 'Email', t => trongO(t.email)], ['cc', 'Chuyên cần', (t, c) => { const k = c.get(t.id); return k?.tl == null ? '<span class="mo">Chưa có</span>' : the(k.tl + '%', k.tl >= 75 ? 'l' : k.tl >= 50 ? 'v' : 's') + ` <span class="mo nho">${k.den}/${k.tinh}</span>`; }, 1]];
const bangTV = () => {
  const r = locTV(), sl = T.sl || r.length || 1, st = Math.max(1, Math.ceil(r.length / sl)); T.tr = Math.min(T.tr, st); const dauTr = (T.tr - 1) * sl, x = r.slice(dauTr, dauTr + sl), c = chuyenCan().r, cot = COT_TV.filter(k => !T.anCot.has(k[0]));
  const th = (k, n) => `<th class="k-${k}" aria-sort="${T.sort === k ? (T.chieu > 0 ? 'ascending' : 'descending') : 'none'}"><button data-a="sx" data-id="${k}">${n}${T.sort === k ? (T.chieu > 0 ? ' ↑' : ' ↓') : ''}</button></th>`;
  const LN = { khoa: T.khoa, khoahoc: T.khoahoc, ban: T.ban === '0' ? 'Chưa vào ban' : tenBan(T.ban), cv: T.cv, tt: T.tt === 'Hoạt động' ? '' : T.tt || 'Mọi trạng thái' }, dl = Object.entries(LN).filter(x => x[1]);
  return `${dl.length || T.q ? `<div class="hang chip">${dl.map(([k, v]) => `<button data-a="boLoc" data-id="${k}" aria-label="Bỏ lọc ${e(v)}">${e(v)} <span aria-hidden="true">×</span></button>`).join('')}<button class="lk" data-a="boLoc" data-id="">Xóa hết bộ lọc</button></div>` : ''}${T.db ? `<p class="tin hang gian" style="margin-bottom:12px"><span>Đang lọc: ${T.db === 'vang' ? 'vắng từ 3 buổi liên tiếp' : 'hồ sơ thiếu thông tin'}</span><button class="lk" data-a="boDB">Bỏ lọc</button></p>` : ''}
  ${T.chon.size ? `<div class="chon hang"><b>Đã chọn ${T.chon.size}</b><button class="nut be" data-a="chonBan">Chuyển ban</button><button class="nut be" data-a="chonTT">Đổi trạng thái</button><button class="nut be" data-a="chepSDT">Chép SĐT</button>${quyenXoa() ? '<button class="nut be nguy" data-a="chonXoa">Xóa</button>' : ''}<button class="lk" data-a="boChon">Bỏ chọn</button></div>` : ''}
  <div class="cuon ds-tv gon-m"><table><thead><tr><th class="k-tich"><input type="checkbox" data-c="chonHet" aria-label="Chọn cả trang" ${x.length && x.every(t => T.chon.has(t.id)) ? 'checked' : ''}></th><th class="k-stt">STT</th>${th('ho_ten', 'Họ và tên')}${cot.map(k => th(k[0], k[1])).join('')}<th class="k-sua"></th></tr></thead><tbody>
  ${x.map((t, n) => `<tr><td class="k-tich"><input type="checkbox" data-c="chon1" data-id="${t.id}" aria-label="Chọn ${e(t.ho_ten)}" ${T.chon.has(t.id) ? 'checked' : ''}></td><td class="k-stt so mo">${dauTr + n + 1}</td><td class="chinh-td k-ho_ten"><div class="nguoi">${mat(t.ho_ten)}<div><button class="lk" data-a="xemTV" data-id="${t.id}">${e(t.ho_ten)}</button>${t.trang_thai !== 'Hoạt động' ? ' ' + the(t.trang_thai, 'x') : ''}${phu(t.mssv, t.chi_hoi)}</div></div></td>${cot.map(k => `<td class="k-${k[0]}${k[3] ? ' so' : ''}">${k[2](t, c)}</td>`).join('')}<td class="k-sua">${bc(t.ho_ten, [['Xem hồ sơ', 'xemTV', ma(t.id)], ['Sửa', 'suaTV', ma(t.id)], t.sdt && ['Nhắn Zalo', 'moZalo', ma(t.id)], quyenXoa() && ['Xóa', 'xoaTV', ma(t.id), 1]])}</td></tr>`).join('') || `<tr><td colspan="${cot.length + 4}" class="mo">Không có thành viên nào khớp. Thử bỏ bớt bộ lọc hoặc nhập danh sách từ Excel.</td></tr>`}</tbody></table></div>
  <div class="chan"><span class="mo">${r.length} người</span><div class="hang"><select data-c="soDong" aria-label="Số dòng mỗi trang">${[[25, '25 dòng'], [50, '50 dòng'], [100, '100 dòng'], [0, 'Hiện tất cả']].map(([a, b]) => `<option value="${a}" ${T.sl === a ? 'selected' : ''}>${b}</option>`).join('')}</select><button class="nut be" data-a="tr" data-id="-1" ${T.tr <= 1 ? 'disabled' : ''}>Trước</button><span class="so">${T.tr} / ${st}</span><button class="nut be" data-a="tr" data-id="1" ${T.tr >= st ? 'disabled' : ''}>Sau</button></div></div>`;
};
const pThanhVien = () => `${dau('Thành viên', '', `<button class="nut chi-mobi" data-a="chonNhieu">Chọn nhiều người</button><button class="nut" data-a="nhapXL">Nhập Excel</button><button class="nut" data-a="xuatTV">Xuất Excel</button><button class="nut chinh" data-a="themTV">Thêm thành viên</button>`)}
  <div class="loc"><input type="search" data-i="q" value="${e(T.q)}" placeholder="Tìm tên, mã SV, SĐT, chi hội" aria-label="Tìm thành viên"><button class="nut chi-mobi" data-a="moLoc">${hinh('loc')}Lọc</button><div class="loc-them">${tuyen('khoa', 'Tất cả khoa', duyNhat(tvs().map(t => t.lien_chi_hoi)))}${tuyen('khoahoc', 'Tất cả khóa', duyNhat(tvs().map(khoaHoc)))}${tuyen('ban', 'Tất cả ban', [...dsBan(), ['0', 'Chưa vào ban']])}${tuyen('cv', 'Tất cả chức vụ', CHUC_VU)}${tuyen('tt', 'Mọi trạng thái', TT)}<select class="chi-mobi" data-c="sapXep" aria-label="Sắp xếp">${[['ho_ten', 'Xếp theo tên'], ['chi_hoi', 'Xếp theo lớp'], ['ban', 'Xếp theo ban'], ['cc', 'Xếp theo chuyên cần']].map(([a, b]) => `<option value="${a}" ${T.sort === a ? 'selected' : ''}>${b}</option>`).join('')}</select><button class="nut" data-a="chonCot">Chọn cột</button><button class="nut" data-a="hienSDT">${T.hienSdt ? 'Ẩn SĐT' : 'Hiện SĐT'}</button></div></div><div id="bang">${bangTV()}</div>`;
const truongTV = () => [
  { k: 'ho_ten', n: 'Họ và tên', bb: 1 }, { k: 'mssv', n: 'Mã sinh viên', bb: 1 },
  { k: 'ngay_sinh', n: 'Ngày sinh', l: 'date', tt: `max="${nay()}"` }, { k: 'gioi_tinh', n: 'Giới tính', l: 'chon', ds: ['Nam', 'Nữ', 'Khác'], trong: 'Chưa chọn' },
  { k: 'sdt', n: 'Số điện thoại', l: 'tel', tt: 'pattern="0[0-9]{9}" title="10 chữ số, bắt đầu bằng 0"' }, { k: 'email', n: 'Email', l: 'email' },
  { k: 'chi_hoi', n: 'Chi hội / Lớp', goi: 'VD: CNTT K24B' }, { k: 'lien_chi_hoi', n: 'Khoa / Liên Chi hội', l: 'chon', ds: KHOA, trong: 'Chưa chọn' },
  { k: 'dan_toc', n: 'Dân tộc' }, { k: 'trinh_do', n: 'Trình độ tiếng Trung', l: 'chon', ds: TRINH_DO, trong: 'Chưa chọn' },
  { k: 'ban_id', n: 'Ban', l: 'chon', ds: dsBan(), trong: 'Chưa vào ban' }, { k: 'chuc_vu', n: 'Chức vụ', l: 'chon', ds: CHUC_VU },
  { k: 'trang_thai', n: 'Trạng thái', l: 'chon', ds: TT }, { k: 'ngay_tham_gia', n: 'Ngày tham gia', l: 'date', gy: 'Các buổi trước ngày này không tính vào chuyên cần' },
  { k: 'ghi_chu', n: 'Ghi chú', l: 'dai', ca: 1 }, { k: 'khong_chuc', n: 'Không chúc sinh nhật trong nhóm', l: 'tich', ca: 1, gy: 'Chọn khi bạn này không muốn công khai ngày sinh' }];
const suaTV = t => bieu({ ten: t ? 'Sửa thành viên' : 'Thêm thành viên', truong: truongTV(), gt: t || { ngay_tham_gia: nay() }, luu: async v => { v.mssv = v.mssv.toUpperCase().replace(/\s/g, ''); thayDong('thanh_vien', t ? await api.sua('thanh_vien', t.id, v) : await api.them('thanh_vien', v)); cc = null; bao(t ? 'Đã lưu' : 'Đã thêm ' + v.ho_ten); } });
const xemTV = t => {
  const c = chuyenCan(), k = c.r.get(t.id) || {}, zl = (t.sdt || '').replace(/\D/g, '');
  hop({ ten: 'Hồ sơ thành viên', than: `<div class="nguoi to">${mat(t.ho_ten)}<h2>${e(t.ho_ten)}</h2></div><div class="hang" style="margin:12px 0 16px">${the(t.chuc_vu)}${the(t.trang_thai, t.trang_thai === 'Hoạt động' ? 'l' : 'x')}${t.trinh_do ? the(t.trinh_do, 'x') : ''}</div>
  <dl><dt>Mã sinh viên</dt><dd>${e(t.mssv)}</dd><dt>Ngày sinh</dt><dd>${ngay(t.ngay_sinh) || 'Chưa có'}</dd><dt>Giới tính</dt><dd>${e(t.gioi_tinh || 'Chưa có')}</dd><dt>Dân tộc</dt><dd>${e(t.dan_toc || 'Chưa có')}</dd><dt>Chi hội</dt><dd>${e(t.chi_hoi || 'Chưa có')}</dd><dt>Khoa</dt><dd>${e(t.lien_chi_hoi || 'Chưa có')}</dd><dt>Ban</dt><dd>${e(tenBan(t.ban_id) || 'Chưa vào ban')}</dd><dt>SĐT</dt><dd>${zl ? `<a href="tel:${zl}">${e(t.sdt)}</a>, <a href="https://zalo.me/${zl}" target="_blank" rel="noopener">mở Zalo</a>` : 'Chưa có'}</dd><dt>Email</dt><dd>${e(t.email || 'Chưa có')}</dd><dt>Tham gia từ</dt><dd>${ngay(t.ngay_tham_gia) || 'Chưa ghi'}</dd>${t.ghi_chu ? `<dt>Ghi chú</dt><dd>${e(t.ghi_chu)}</dd>` : ''}</dl>
  <h3 style="margin:20px 0 8px">Chuyên cần ${k.tl == null ? '' : `${k.tl}% (${k.den}/${k.tinh} buổi)`}</h3><ul class="ds">${c.buoi.slice(-8).reverse().map(s => { const d = c.map.get(s.id + t.id); return `<li><div>${e(s.ten)} <span class="mo nho">${ngay(s.bat_dau)}</span></div>${d ? d.trang_thai === 'co_mat' ? the('Có mặt', 'l') : d.trang_thai === 'vang_phep' ? the('Vắng có phép', 'v') : the('Vắng không phép', 's') : the('Vắng', 's')}</li>`; }).join('') || '<li class="mo">Chưa có buổi nào</li>'}</ul>
  <h3 style="margin:20px 0 8px">Đóng quỹ</h3><ul class="ds">${D.dot_thu.map(d => { const q = D.dong_quy.find(x => x.dot_thu_id === d.id && x.thanh_vien_id === t.id); return `<li><div>${e(d.ten)}</div>${q ? the(q.hinh_thuc === 'Miễn' ? 'Miễn' : tien(q.so_tien), q.hinh_thuc === 'Miễn' || q.so_tien >= d.so_tien ? 'l' : 'v') + (quyenQuy() && q.so_tien > 0 && D.dot_thu.length > 1 ? `<button class="nut be" data-dong data-a="doiDong" data-id="${q.id}">Chuyển quý</button>` : '') : the('Chưa đóng', 's')}</li>`; }).join('') || '<li class="mo">Chưa có đợt thu</li>'}</ul>`,
  chan: `${quyenXoa() ? `<button class="nut nguy" data-dong data-a="xoaTV" data-id="${t.id}">Xóa</button>` : ''}<button class="nut chinh" data-dong data-a="suaTV" data-id="${t.id}">Sửa hồ sơ</button>` });
};

/* Nhập Excel: tự tìm dòng tiêu đề, nhận file xuất từ trang cũ */
const COT = { mssv: ['ma sinh vien', 'ma sv', 'mssv', 'msv'], ho_ten: ['ho va ten', 'ho ten'], ngay_sinh: ['ngay sinh'], gioi_tinh: ['gioi tinh'], dan_toc: ['dan toc'], chi_hoi: ['chi hoi', 'lop / chi hoi', 'lop', 'chi hoi / lop'], lien_chi_hoi: ['lien chi hoi', 'khoa / lien chi hoi', 'khoa'], chuc_vu: ['chuc vu'], sdt: ['sdt', 'so dien thoai', 'dien thoai'], email: ['email'], ban: ['ban'], trinh_do: ['trinh do'], trang_thai: ['trang thai'], ngay_tham_gia: ['ngay tham gia'], ghi_chu: ['ghi chu'] };
const docNgay = v => {
  if (v == null || v === '') return null;
  let d, m, y;
  if (typeof v === 'number') { const x = XLSX.SSF.parse_date_code(v); if (!x) return undefined; ({ y, m, d } = x); }
  else { const s = String(v).trim(); let k = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(s); if (k) [, d, m, y] = k; else if ((k = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s))) [, y, m, d] = k; else return undefined; }
  const x = new Date(+y, +m - 1, +d); return x.getMonth() === +m - 1 && +y > 1950 && +y < 2100 ? ymd(x) : undefined;
};
const phanTich = wb => {
  let dong, c, o;
  for (const n of wb.SheetNames) {
    dong = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' });
    o = dong.slice(0, 30).findIndex(r => { const x = r.map(v => khongDau(v).trim()); return x.some(v => COT.mssv.includes(v)) && x.some(v => COT.ho_ten.includes(v)); });
    if (o >= 0) { c = {}; dong[o].forEach((v, i) => { const s = khongDau(v).trim().replace(/\s+/g, ' '); for (const k in COT) if (COT[k].includes(s) && c[k] == null) c[k] = i; }); break; }
  }
  if (!c) throw new Error('Không tìm thấy dòng tiêu đề có "Mã sinh viên" và "Họ và tên".');
  const moi = [], sua = [], loi = [], thay = new Set(), cu = new Map(D.thanh_vien.map(t => [t.mssv, t]));
  dong.slice(o + 1).forEach((r, i) => {
    const so = o + i + 2, g = k => c[k] == null ? '' : String(r[c[k]] ?? '').trim().replace(/\s+/g, ' ');
    const mssv = g('mssv').toUpperCase().replace(/\s/g, ''), ten = g('ho_ten'); if (!mssv && !ten) return;
    if (!mssv || !ten) return loi.push(`Dòng ${so}: thiếu mã SV hoặc họ tên`);
    if (thay.has(mssv)) return loi.push(`Dòng ${so}: mã ${mssv} bị lặp trong file`); thay.add(mssv);
    const t = cu.get(mssv); if (t?.deleted_at) return loi.push(`Dòng ${so}: ${ten} đang ở thùng rác`);
    const v = { mssv, ho_ten: ten };
    for (const k of ['gioi_tinh', 'dan_toc', 'chi_hoi', 'chuc_vu', 'email', 'trinh_do', 'ghi_chu']) if (g(k)) v[k] = k === 'chuc_vu' ? gonCV(g(k)) : g(k);
    if (g('lien_chi_hoi')) v.lien_chi_hoi = KHOA.find(k => khongDau(k) === khongDau(g('lien_chi_hoi'))) || g('lien_chi_hoi');
    if (g('sdt')) { let s = g('sdt').replace(/\D/g, ''); if (s.length === 9) s = '0' + s; if (/^84\d{9}$/.test(s)) s = '0' + s.slice(2); if (/^0\d{9}$/.test(s)) v.sdt = s; else loi.push(`Dòng ${so}: SĐT của ${ten} chưa đúng, đã bỏ qua SĐT`); }
    for (const k of ['ngay_sinh', 'ngay_tham_gia']) if (c[k] != null) { const n = docNgay(r[c[k]]); if (n === undefined) loi.push(`Dòng ${so}: ngày của ${ten} chưa đúng, đã bỏ qua ngày`); else if (n) v[k] = n; }
    if (TT.includes(g('trang_thai'))) v.trang_thai = g('trang_thai');
    if (g('ban')) { const b = D.ban.find(x => khongDau(x.ten) === khongDau(g('ban'))); if (b) v.ban_id = b.id; }
    const cot = ['mssv', 'ho_ten', 'ngay_sinh', 'gioi_tinh', 'dan_toc', 'chi_hoi', 'lien_chi_hoi', 'chuc_vu', 'sdt', 'email', 'ban_id', 'trinh_do', 'trang_thai', 'ngay_tham_gia', 'ghi_chu'];
    const nen = t || { trang_thai: 'Hoạt động', chuc_vu: 'Thành viên' }, d = Object.fromEntries(cot.map(k => [k, v[k] ?? nen[k] ?? null]));
    if (!t) moi.push(d); else if (cot.some(k => (t[k] ?? null) !== d[k])) sua.push(d);
  });
  return { moi, sua, loi };
};
const nhapXL = () => {
  const d = hop({ ten: 'Nhập thành viên từ Excel', than: `<p>Dùng được file xuất từ trang HSV ICTU cũ. Cần có cột <b>Mã sinh viên</b> và <b>Họ và tên</b>. Người đã có sẽ được cập nhật theo mã sinh viên, ô trống không làm mất dữ liệu cũ.</p><p style="margin:14px 0"><input type="file" accept=".xlsx,.xls,.csv" aria-label="Chọn file Excel"></p><div id="xt"></div>`, chan: '<button class="nut" data-a="fileMau">Tải file mẫu</button><button class="nut chinh" data-nhap disabled>Nhập</button>' });
  let r; const n = $('[data-nhap]', d), x = $('#xt', d);
  $('input', d).onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return; n.disabled = true; x.textContent = 'Đang đọc...';
    try { if (f.size > 1e7) throw new Error('File quá lớn (tối đa 10 MB).'); await canXlsx(); r = phanTich(XLSX.read(await f.arrayBuffer())); const t = r.moi.length + r.sua.length; n.disabled = !t; n.textContent = t ? `Nhập ${t} người` : 'Nhập';
      x.innerHTML = `<p class="tin">Thêm mới <b>${r.moi.length}</b>, cập nhật <b>${r.sua.length}</b>, cần xem lại <b>${r.loi.length}</b>.</p>${r.loi.length ? `<ul class="nho">${r.loi.slice(0, 15).map(l => `<li>${e(l)}</li>`).join('')}</ul>${r.loi.length > 15 ? `<p class="mo nho">Và ${r.loi.length - 15} dòng khác</p>` : ''}` : ''}`;
    } catch (l) { x.innerHTML = `<p class="loi">${e(dichLoi(l))}</p>`; }
  };
  n.onclick = async () => {
    n.disabled = true; const a = [...r.moi, ...r.sua]; let xong = 0;
    try { for (let i = 0; i < a.length; i += 200) { const l = a.slice(i, i + 200); await api.ghiDe('thanh_vien', l, 'mssv'); xong += l.length; } await taiLai('thanh_vien', 'nhat_ky'); d.close(); bao(`Đã nhập ${xong} người`); ve(); }
    catch (l) { x.innerHTML = `<p class="loi">Đã nhập ${xong}/${a.length} người rồi dừng: ${e(dichLoi(l))}</p>`; n.disabled = false; }
  };
};
const TD = ['STT', 'Mã sinh viên', 'Họ và tên', 'Ngày sinh', 'Giới tính', 'Dân tộc', 'Chi hội', 'Liên Chi hội', 'Chức vụ', 'SĐT', 'Email', 'Ban', 'Trình độ', 'Trạng thái', 'Ngày tham gia'];
const dongTV = (t, i) => [i + 1, t.mssv, t.ho_ten, ngay(t.ngay_sinh), t.gioi_tinh, t.dan_toc, t.chi_hoi, t.lien_chi_hoi, t.chuc_vu, t.sdt, t.email, tenBan(t.ban_id), t.trinh_do, t.trang_thai, ngay(t.ngay_tham_gia)];

/* ---------- Ban ---------- */
const pBan = () => `${dau('Các ban', 'Chia thành viên theo ban và theo dõi từng ban', '<button class="nut chinh" data-a="themBan">Thêm ban</button>')}<div class="luoi l-ban vung">${D.ban.slice().sort((a, b) => vn.compare(a.ten, b.ten)).map(b => {
  const a = hd().filter(t => t.ban_id === b.id), k = a.map(t => chuyenCan().r.get(t.id)), v = D.cong_viec.filter(x => x.ban_id === b.id && x.trang_thai !== 'Xong').length;
  return `<section class="o"><div class="hang gian"><h2>${e(b.ten)}</h2>${quyen('ban') ? bc(b.ten, [['Xem thành viên', 'tvBan', ma(b.id)], ['Sửa', 'suaBan', ma(b.id)], ['Xóa', 'xoaBan', ma(b.id), 1]]) : ''}</div><p class="mo" style="margin-bottom:12px">${e(b.mo_ta)}</p><dl><dt>Trưởng ban</dt><dd>${b.truong_ban_id ? e(tenTV(b.truong_ban_id)) : '<span class="mo">Chưa có</span>'}</dd><dt>Thành viên</dt><dd><button class="lk" data-a="tvBan" data-id="${b.id}">${a.length} người</button></dd><dt>Chuyên cần</dt><dd>${tong(k, x => x.tinh) ? pt(tong(k, x => x.den), tong(k, x => x.tinh)) + '%' : 'Chưa có'}</dd><dt>Việc chưa xong</dt><dd><button class="lk" data-a="viecBan" data-id="${b.id}">${v} việc</button></dd></dl></section>`;
}).join('') || '<p class="trong">Chưa có ban nào.</p>'}</div><p class="tin" style="margin-top:14px">Còn <b>${hd().filter(t => !t.ban_id).length}</b> người chưa vào ban. <button class="lk" data-a="tvBan" data-id="0">Xem và chia ban</button></p>`;
const suaBan = b => bieu({ ten: b ? 'Sửa ban' : 'Thêm ban', lop: 'hep', gt: b, truong: [{ k: 'ten', n: 'Tên ban', bb: 1, ca: 1 }, { k: 'mo_ta', n: 'Nhiệm vụ', ca: 1, rong: '' }, { k: 'truong_ban_id', n: 'Trưởng ban', l: 'chon', ca: 1, trong: 'Chưa có', ds: hd().sort((x, y) => soTen(x.ho_ten, y.ho_ten)).map(t => [t.id, `${t.ho_ten} (${t.mssv})`]) }], luu: async v => { thayDong('ban', b ? await api.sua('ban', b.id, v) : await api.them('ban', v)); bao('Đã lưu'); } });

/* ---------- Công việc ---------- */
const pViec = () => `${dau('Công việc', '', `${tuyen('vb', 'Tất cả ban', dsBan())}<button class="nut chinh" data-a="themViec">Giao việc</button>`)}<div class="bang3">${['Cần làm', 'Đang làm', 'Xong'].map(tt => {
  const a = D.cong_viec.filter(v => v.trang_thai === tt && (!T.vb || v.ban_id === T.vb)).sort((x, y) => (y.uu_tien === 'Gấp') - (x.uu_tien === 'Gấp') || (x.han || '9') .localeCompare(y.han || '9'));
  return `<section><h2>${tt}<span class="mo">${a.length}</span></h2>${a.map(v => `<div class="viec"><div class="hang gian dau-v"><button class="lk" data-a="suaViec" data-id="${v.id}">${e(v.tieu_de)}</button>${bc(v.tieu_de, [['Sửa', 'suaViec', ma(v.id)], ['Xóa', 'xoaViec', ma(v.id), 1]])}</div><div class="mo nho">${[tenBan(v.ban_id), tenTV(v.phu_trach_id)].filter(Boolean).map(e).join(', ') || 'Chưa giao ai'}</div><div class="hang" style="margin-top:6px">${v.uu_tien === 'Gấp' && tt !== 'Xong' ? the('Gấp', 's') : ''}${v.han ? the((v.han < nay() && tt !== 'Xong' ? 'Quá hạn ' : 'Hạn ') + ngay(v.han), v.han < nay() && tt !== 'Xong' ? 's' : 'x') : ''}</div><select data-c="ttViec" data-id="${v.id}" aria-label="Trạng thái của ${e(v.tieu_de)}">${['Cần làm', 'Đang làm', 'Xong'].map(x => `<option ${x === tt ? 'selected' : ''}>${x}</option>`).join('')}</select></div>`).join('') || '<p class="mo nho">Không có việc nào</p>'}</section>`;
}).join('')}</div>`;
const suaViec = (v, gt) => {
  const d = bieu({ ten: v ? 'Sửa công việc' : 'Giao việc', gt: v || gt, truong: [{ k: 'tieu_de', n: 'Việc cần làm', bb: 1, ca: 1 }, { k: 'ban_id', n: 'Ban', l: 'chon', ds: dsBan(), trong: 'Chưa chọn' }, { k: 'phu_trach_id', n: 'Người phụ trách', l: 'chon', trong: 'Chưa chọn', ds: hd().sort((x, y) => soTen(x.ho_ten, y.ho_ten)).map(t => [t.id, `${t.ho_ten} (${t.mssv})`]) }, { k: 'han', n: 'Hạn', l: 'date', gy: 'Bot nhắc tên người phụ trách 3 ngày một lần đến khi xong' }, { k: 'uu_tien', n: 'Mức độ', l: 'chon', ds: ['Thường', 'Gấp'] }, { k: 'su_kien_id', n: 'Thuộc sự kiện', l: 'chon', ca: 1, trong: 'Không', ds: sks().sort((a, b) => a.bat_dau < b.bat_dau ? 1 : -1).map(s => [s.id, `${s.ten} (${ngay(s.bat_dau)})`]) }, { k: 'mo_ta', n: 'Mô tả', l: 'dai', ca: 1 }], luu: async x => { thayDong('cong_viec', v ? await api.sua('cong_viec', v.id, x) : await api.them('cong_viec', { ...x, trang_thai: 'Cần làm' })); bao('Đã lưu'); } });
  if (v) { $('.ch', d).insertAdjacentHTML('afterbegin', `<button class="nut nguy" data-dong data-a="xoaViec" data-id="${v.id}">Xóa</button>`); }
};

/* ---------- Thông báo: việc được giao, sắp đến hạn, quá hạn, tin cần chuyển ---------- */
const laToi = tv => !!tv && khongDau(tv.ho_ten).trim() === khongDau(toi.ho_ten || '').trim();
const hanViec = v => { const s = D.su_kien.find(x => x.id === v.su_kien_id && !x.deleted_at), k = s ? ymd(new Date(s.bat_dau)) : ''; return [v.han, k].filter(Boolean).sort()[0] || ''; };
const dsTB = () => {
  const r = [], n0 = new Date(nay() + 'T00:00'), moi = Date.now() - 7 * 864e5;
  for (const v of D.cong_viec.filter(x => x.trang_thai !== 'Xong')) {
    const tv = D.thanh_vien.find(t => t.id === v.phu_trach_id), cua = laToi(tv), h = hanViec(v), con = h ? Math.round((new Date(h + 'T00:00') - n0) / 864e5) : null, loai = con !== null && con < 0 ? 'qua' : con !== null && con <= 3 ? 'gan' : cua || new Date(v.created_at) > moi ? 'giao' : '';
    if (!loai || (loai === 'giao' && !cua && !laCN())) continue;
    r.push({ k: `${v.id}:${v.phu_trach_id || ''}:${loai}`, cua, loai, con: con ?? 999, t: v.tieu_de, m: `${cua ? 'Giao cho bạn' : tv ? tv.ho_ten : 'Chưa giao ai'}${h ? `, ${con < 0 ? `quá hạn ${-con} ngày` : con === 0 ? 'đến hạn hôm nay' : `còn ${con} ngày`} (${ngay(h).slice(0, 5)})` : ''}`, a: 'suaViec', id: v.id });
  }
  if (ZL?.bat && ZL.nguoi_sn) { const b = D.bcn.find(x => x.id === ZL.nguoi_sn); for (const x of dsSN(0, 0).filter(y => !y.th?.gui_boi)) { const cua = !!b && b.email === toi.email; if (cua) r.push({ k: `sn:${x.t.id}:${x.nam}`, cua, loai: 'gan', con: 0, t: `Chuyển thiệp sinh nhật ${x.t.ho_ten}`, m: 'Giao cho bạn, chuyển sang cộng đồng trong hôm nay', a: 'di', id: 'sinh-nhat' }); } }
  return r.sort((a, b) => b.cua - a.cua || a.con - b.con);
};
const daXem = () => { try { return new Set(JSON.parse(localStorage.tbXem || '[]')); } catch { return new Set(); } };
const soTB = () => { const x = daXem(); return dsTB().filter(t => !x.has(t.k)).length; };
const moTB = () => {
  const a = dsTB(), x = daXem(), dong = t => `<li><button class="tb ${x.has(t.k) ? '' : 'moi'}" data-dong data-a="${t.a}" data-id="${t.id}"><b>${e(t.t)}</b><span class="mo nho">${e(t.m)}</span></button>${the({ qua: 'Quá hạn', gan: 'Sắp đến hạn', giao: 'Mới giao' }[t.loai], { qua: 's', gan: 'v', giao: 'l' }[t.loai])}</li>`, cua = a.filter(t => t.cua), khac = a.filter(t => !t.cua);
  hop({ ten: 'Thông báo', lop: 'hep', than: `${cua.length ? `<h3>Việc của bạn</h3><ul class="ds">${cua.map(dong).join('')}</ul>` : ''}${khac.length ? `<h3 ${cua.length ? 'style="margin-top:18px"' : ''}>Việc của Ban Chủ nhiệm</h3><ul class="ds">${khac.map(dong).join('')}</ul>` : ''}${a.length ? '' : '<p class="mo">Không có việc nào mới giao, sắp đến hạn hay quá hạn.</p>'}`, dong: ve });
  try { localStorage.tbXem = JSON.stringify(a.map(t => t.k)); } catch {}
};
let daBaoTB = false;
const baoViec = () => { if (daBaoTB || !toi || toi.doi_mk) return; daBaoTB = true; const x = daXem(), n = dsTB().filter(t => t.cua && !x.has(t.k)).length; if (n) bao(`Bạn có ${n} việc cần xem`, 0, { ten: 'Xem', lam: moTB }); };

/* ---------- Sự kiện, điểm danh ---------- */
const pSuKien = () => {
  if (T.sk && T.sk !== 'da-qua') { const s = sks().find(x => x.id === T.sk); if (s) return pMotSK(s); T.sk = null; }
  const a = sks().sort((x, y) => x.bat_dau < y.bat_dau ? -1 : 1), gioN = new Date(), sau = a.filter(s => new Date(s.ket_thuc || +new Date(s.bat_dau) + 72e5) >= gioN), truoc = a.filter(s => !sau.includes(s)).reverse();
  if (T.sk) return `${dau('Các buổi đã diễn ra', '', '<button class="nut" data-a="xuatCC">Xuất chuyên cần</button>')}<div class="cuon lan gon-m"><table><thead><tr><th>Sự kiện</th><th>Loại</th><th>Thời gian</th><th class="p">Có mặt</th><th class="p">Có phép</th><th class="p">Không phép</th><th></th></tr></thead><tbody>${truoc.map(s => { const d = D.diem_danh.filter(x => x.su_kien_id === s.id); return `<tr><td class="chinh-td"><button class="lk" data-a="moSK" data-id="${s.id}">${e(s.ten)}</button>${phu(ngayGio(s.bat_dau), `${d.filter(x => x.trang_thai === 'co_mat').length} có mặt`, `${d.filter(x => x.trang_thai === 'vang').length} không phép`)}</td><td>${e(s.loai)}</td><td>${ngayGio(s.bat_dau)}</td><td class="p">${d.filter(x => x.trang_thai === 'co_mat').length}</td><td class="p">${d.filter(x => x.trang_thai === 'vang_phep').length}</td><td class="p">${d.filter(x => x.trang_thai === 'vang').length}</td><td>${bc(s.ten, [['Mở điểm danh', 'moSK', ma(s.id)], ['Sửa', 'suaSK', ma(s.id)], quyenXoa() && ['Xóa', 'xoaSK', ma(s.id), 1]])}</td></tr>`; }).join('') || '<tr><td colspan="7" class="mo">Chưa có</td></tr>'}</tbody></table></div>`;
  return `${dau('Sự kiện và điểm danh', '', `<button class="nut" data-a="xuatCC">Xuất chuyên cần</button><button class="nut chinh" data-a="themSK">Tạo sự kiện</button>`)}
  <div class="luoi sk-2"><section class="o vung">${lich(1)}</section><div class="luoi"><section class="o"><h2>Sắp tới</h2><ul class="ds">${sau.map(dongSK).join('') || '<li class="mo">Chưa có sự kiện sắp tới.</li>'}</ul></section>
  <button class="o mo-trang" data-a="di" data-id="su-kien" data-phu="da-qua"><span class="o-h">${hinh('nhat-ky')}</span><span><b>Đã diễn ra</b><small>${truoc.length} buổi, xem điểm danh từng buổi</small></span><em>Xem${hinh('di')}</em></button>${!THU && quyen('su_kien') ? (['chu_nhiem', 'pho'].includes(toi.vai_tro)
      ? `<a class="o mo-trang" style="text-decoration:none" href="su-kien/quan-tri.html"><span class="o-h">${hinh('su-kien')}</span><span><b>Check-in kỷ niệm 3 năm</b><small>Khách mời, màn LED chào khách, trang lễ tân</small></span><em>Mở${hinh('di')}</em></a>`
      : `<a class="o mo-trang" style="text-decoration:none" href="su-kien/le-tan.html"><span class="o-h">${hinh('su-kien')}</span><span><b>Check-in kỷ niệm 3 năm</b><small>Trang lễ tân: check-in khách, nhắn tin với ban tổ chức</small></span><em>Mở${hinh('di')}</em></a>`) : ''}</div></div>`;
};
const TT_DD = { co_mat: 'Có mặt', vang_phep: 'Vắng có phép', vang: 'Vắng không phép' };
const NUT_DD = [['co_mat', 'Có mặt', 'dd'], ['vang_phep', 'Có phép', 'phep'], ['vang', 'Không phép', 'kphep']];
const bangDD = s => {
  const m = new Map(D.diem_danh.filter(d => d.su_kien_id === s.id).map(d => [d.thanh_vien_id, d])), q = khongDau(T.skq);
  const a = tvs().filter(t => (t.trang_thai === 'Hoạt động' || m.has(t.id)) && (!q || khongDau(`${t.ho_ten} ${t.mssv} ${t.chi_hoi}`).includes(q)) && (!T.skl || (T.skl === 'chua' ? !m.has(t.id) : m.get(t.id)?.trang_thai === T.skl))).sort((x, y) => soTen(x.ho_ten, y.ho_ten));
  return `<div class="cuon lan dd-b gon-m"><table><thead><tr><th class="k-stt">STT</th><th>Họ và tên</th><th>Mã SV</th><th>Chi hội</th><th>Ghi nhận</th><th class="dd-d"><div><span>Có mặt</span><span>Vắng mặt</span></div></th></tr></thead><tbody>${a.map((t, i) => { const d = m.get(t.id); return `<tr><td class="k-stt so mo">${i + 1}</td><td class="chinh-td">${e(t.ho_ten)}${phu(t.mssv, d && gio(d.luc) + (d.hinh_thuc === 'QR' ? ' QR' : ''))}</td><td>${e(t.mssv)}</td><td>${e(t.chi_hoi)}</td><td class="nho mo">${d ? `${gio(d.luc)} ${d.hinh_thuc === 'QR' ? 'quét QR' : 'BCN ghi'}` : ''}</td><td class="dd-o"><div class="dd-n" role="group" aria-label="Điểm danh ${e(t.ho_ten)}">${NUT_DD.map(([k, n, act]) => `<button class="${k}" data-a="${act}" data-id="${t.id}" aria-pressed="${d?.trang_thai === k}" aria-label="${n}"><span class="dai-m">${n}</span><span class="ngan-m">${{ co_mat: 'Có mặt', vang_phep: 'Phép', vang: 'Vắng' }[k]}</span></button>`).join('')}</div></td></tr>`; }).join('') || '<tr><td colspan="6" class="mo">Không có ai khớp</td></tr>'}</tbody></table></div>`;
};
const chuaDD = s => { const c = new Set(D.diem_danh.filter(x => x.su_kien_id === s.id).map(x => x.thanh_vien_id)); return hd().filter(t => !c.has(t.id)); };
const demDD = s => { const d = D.diem_danh.filter(x => x.su_kien_id === s.id), n = k => d.filter(x => x.trang_thai === k).length, c = chuaDD(s).length; return `<span><b class="so">${n('co_mat')}</b> có mặt, <b class="so">${n('vang_phep')}</b> vắng có phép, <b class="so">${n('vang')}</b> vắng không phép, <b class="so">${c}</b> chưa điểm danh</span>${c && d.length && new Date(s.bat_dau) <= new Date() ? `<button class="nut be" data-a="chotVang">Ghi ${c} người còn lại là vắng không phép</button>` : ''}`; };
const pMotSK = s => `${dau(e(s.ten), `${ngayGio(s.bat_dau)}${s.ket_thuc ? ' đến ' + (ngay(s.ket_thuc) === ngay(s.bat_dau) ? gio(s.ket_thuc) : ngayGio(s.ket_thuc)) : ''}${s.dia_diem ? ', ' + e(s.dia_diem) : ''}`, `<button class="nut" data-a="xuatDD">Xuất danh sách</button><button class="nut chinh" data-a="qr">${s.mo_diem_danh ? 'Chiếu mã QR' : 'Mở điểm danh QR'}</button>${bc(s.ten, [new Date(s.bat_dau) <= new Date() && ['Gửi kết quả vào nhóm', 'guiKQ'], ['Sửa', 'suaSK', ma(s.id)], quyenXoa() && ['Xóa', 'xoaSK', ma(s.id), 1]], 'to')}`)}
  ${s.mo_ta ? `<p style="margin-bottom:14px;white-space:pre-line">${e(s.mo_ta)}</p>` : ''}${s.mo_diem_danh ? '<p class="tin v hang gian" style="margin-bottom:14px"><span>Đang mở điểm danh QR. Hết giờ 5 phút, bot tự đóng mã, chốt danh sách và gửi kết quả vào nhóm BCN.</span><button class="nut be" data-a="dongQR">Đóng điểm danh</button></p>' : ''}
  <p id="dem" class="hang gian">${demDD(s)}</p><div class="loc"><input type="search" data-i="skq" value="${e(T.skq)}" placeholder="Tìm tên, mã SV, chi hội" aria-label="Tìm để điểm danh">${tuyen('skl', 'Tất cả', [...Object.entries(TT_DD), ['chua', 'Chưa điểm danh']])}</div><div id="bang">${bangDD(s)}</div>`;
const suaSK = (s, ng) => bieu({ ten: s ? 'Sửa sự kiện' : 'Tạo sự kiện', gt: s || { tinh_chuyen_can: true, bat_dau: ng ? new Date(ng + 'T19:00').toISOString() : null }, truong: [{ k: 'ten', n: 'Tên sự kiện', bb: 1, ca: 1 }, { k: 'bat_dau', n: 'Bắt đầu', l: 'datetime-local', bb: 1 }, { k: 'ket_thuc', n: 'Kết thúc', l: 'datetime-local', gy: 'Bỏ trống thì tính là 2 tiếng' }, { k: 'loai', n: 'Loại', l: 'chon', ds: LOAI_SK }, { k: 'dia_diem', n: 'Địa điểm' }, { k: 'mo_ta', n: 'Nội dung', l: 'dai', ca: 1 }, { k: 'tinh_chuyen_can', n: 'Tính vào chuyên cần', l: 'tich', ca: 1, gy: 'Bỏ chọn với họp riêng BCN hoặc sự kiện không bắt buộc' }], luu: async v => { if (v.ket_thuc && v.ket_thuc <= v.bat_dau) throw new Error('Giờ kết thúc phải sau giờ bắt đầu.'); const r = s ? await api.sua('su_kien', s.id, v) : await api.them('su_kien', v); thayDong('su_kien', r); cc = null; if (!s) di('su-kien', r[0].id); bao('Đã lưu'); } });
const skNay = () => D.su_kien.find(s => s.id === T.sk);
const giuCuon = h => { const c = $('#bang .cuon'), t = c?.scrollTop || 0, l = c?.scrollLeft || 0; $('#bang').innerHTML = h; ganNhan(); vuaKhung(1); const m = $('#bang .cuon'); if (m) { m.scrollTop = t; m.scrollLeft = l; } };
const veDD = () => { const s = skNay(); if (s && $('#dem')) { $('#dem').innerHTML = demDD(s); giuCuon(bangDD(s)); } };
const datDD = async (tid, tt) => {
  const c = D.diem_danh.find(d => d.su_kien_id === T.sk && d.thanh_vien_id === tid);
  try {
    if (c?.trang_thai === tt) { await api.xoa('diem_danh', c.id); D.diem_danh = D.diem_danh.filter(d => d.id !== c.id); }
    else thayDong('diem_danh', await api.ghiDe('diem_danh', { su_kien_id: T.sk, thanh_vien_id: tid, trang_thai: tt, hinh_thuc: 'BCN', luc: new Date().toISOString() }, 'su_kien_id,thanh_vien_id'));
  } catch (x) { bao(dichLoi(x), 1); await taiLai('diem_danh').catch(() => {}); }
  cc = null; veDD();
};
const maQR = t => { const q = qrcode(0, 'M'); q.addData(t); q.make(); return q.createSvgTag({ cellSize: 8, margin: 16, scalable: true }); };
// Tên Hội, Ban Chấp hành, CLB và ba logo: mọi khung cho người ngoài xem đều phải có
const dauTruong = `<header class="dau-truong"><p>Hội Sinh viên Việt Nam Đại học Thái Nguyên</p><p class="mot-dong"><span>Ban Chấp hành Hội Sinh viên</span> <span>Trường Đại học</span> <span>Công nghệ Thông tin</span> <span>và Truyền thông</span></p><p class="clb">Câu lạc bộ Tiếng Trung</p></header><div class="ba-logo"><img src="logo-truong.webp?v=2" alt="Logo Trường Đại học Công nghệ Thông tin và Truyền thông" width="320" height="320"><img src="logo-hoi.webp?v=2" alt="Logo Hội Sinh viên Việt Nam" width="320" height="320"><img src="logo-clb-tron.webp" alt="Logo Câu lạc bộ Tiếng Trung" width="320" height="320"></div>`;
const canhCLB = (ten, kh, ban) => `<aside class="dk-canh"><div class="co-quan">${dauTruong}</div><div class="cuoi-canh">${khauHieu(kh || SLOGAN, 'h2')}${ban.length ? `<ul>${ban.map(b => `<li>${e(b.ten)}</li>`).join('')}</ul>` : ''}</div></aside>`;
// Ảnh để gửi đi: vẽ lại khung mời bằng canvas, hoặc chỉ riêng mã
const veMa = (g, lk, x, y, r) => { const q = qrcode(0, 'M'); q.addData(lk); q.make(); const n = q.getModuleCount(), o = Math.floor(r / (n + 8)), le = Math.floor((r - o * n) / 2); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x, y, r, r, r * .04); g.fill(); g.fillStyle = '#000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) g.fillRect(x + le + j * o, y + le + i * o, o, o); };
const anhMa = async lk => { const k = document.createElement('canvas'); k.width = k.height = 1200; const g = k.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1200, 1200); veMa(g, lk, 0, 0, 1200); return xuatAnh(k); };
const xuatAnh = k => new Promise((ok, hong) => k.toBlob(b => b ? ok(b) : hong(new Error('Chưa tạo được ảnh. Thử lại.')), 'image/png'));
const napAnh = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
const anhMoi = async (lk, c, ban) => {
  const kh = c.khau_hieu || SLOGAN, chu = '"Be Vietnam Pro",sans-serif', han = '"Be Vietnam Pro","Ma Shan Zheng","Kaiti SC",KaiTi,serif';
  const rc = '"Roboto Condensed","Be Vietnam Pro",sans-serif', [canh, ...logo] = await Promise.all([napAnh('canh-ngay-doc.webp'), napAnh('logo-truong.webp?v=2'), napAnh('logo-hoi.webp?v=2'), napAnh('logo-clb-tron.webp'), ...[['600 30px ' + rc, 'HỘI ĐẠI'], ['700 40px ' + rc, 'CÂU LẠC BỘ'], ['700 60px ' + chu, 'Đăng ký'], ['600 30px ' + chu, 'Đăng ký'], ['400 30px ' + chu, 'Đăng ký'], ['400 60px "Ma Shan Zheng"', kh]].map(([f, t]) => document.fonts.load(f, t).then(() => 0, () => 0))]);
  const W = 1800, H = 1200, T1 = 740, k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d');
  const dong = (t, rong) => { const a = []; let d = ''; for (const m of t.match(/\p{Script=Han}+[^\p{Script=Han}\s]*|\S+\s*/gu) || []) { if (d && g.measureText((d + m).trim()).width > rong) { a.push(d.trim()); d = ''; } d += m; } return d.trim() ? [...a, d.trim()] : a; };
  g.fillStyle = '#f7e6d3'; g.fillRect(0, 0, W, H);
  const tl = Math.max(T1 / canh.width, H / canh.height), cw = T1 / tl, ch = H / tl; g.drawImage(canh, (canh.width - cw) * .46, (canh.height - ch) * .62, cw, ch, 0, 0, T1, H);
  const m = g.createLinearGradient(0, 0, 0, H); [[0, .86], [.22, .66], [.44, .06], [.6, .24], [1, .92]].forEach(([v, a]) => m.addColorStop(v, `rgba(66,7,13,${a})`)); g.fillStyle = m; g.fillRect(0, 0, T1, H);
  g.fillStyle = '#fff'; g.textAlign = 'center'; const giua = T1 / 2, vua = (t, y, co, dam) => { g.font = `${dam} ${co}px ${rc}`; const w = g.measureText(t).width; if (w > T1 - 64) g.font = `${dam} ${Math.floor(co * (T1 - 64) / w * 10) / 10}px ${rc}`; g.fillText(t, giua, y); };
  vua('HỘI SINH VIÊN VIỆT NAM ĐẠI HỌC THÁI NGUYÊN', 76, 31, 600); vua('BAN CHẤP HÀNH HỘI SINH VIÊN TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN VÀ TRUYỀN THÔNG', 116, 30, 600); vua('CÂU LẠC BỘ TIẾNG TRUNG', 170, 40, 700);
  logo.slice(0, 3).forEach((l, i) => { const x = giua + (i - 1) * 176; g.beginPath(); g.arc(x, 272, 66, 0, 7); g.fill(); g.drawImage(l, x - 66, 206, 132, 132); }); g.textAlign = 'left';
  // Phần chữ bên trái xếp từ dưới lên
  let y = H - 56; g.textBaseline = 'middle'; g.font = '500 25px ' + chu; const hang = [[]]; let w = 0;
  for (const b of ban) { const r = g.measureText(b.ten).width + 40; if (w + r > T1 - 100 && w) { hang.push([]); w = 0; } hang.at(-1).push([b.ten, w, r]); w += r + 12; }
  for (const h of hang.filter(h => h.length).reverse()) { y -= 50; for (const [t, x, r] of h) { g.beginPath(); g.roundRect(56 + x, y, r, 50, 25); g.fillStyle = 'rgba(255,240,220,.2)'; g.fill(); g.strokeStyle = 'rgba(255,240,220,.5)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#fff6ea'; g.fillText(t, 76 + x, y + 27); } y -= 12; }
  g.textBaseline = 'alphabetic'; g.fillStyle = '#fff6ea'; g.font = '400 64px ' + han; y -= 34; for (const d of dong(kh, T1 - 100).reverse()) { g.fillText(d, 56, y); y -= 80; }
  const x = (W + T1) / 2; g.textAlign = 'center'; g.fillStyle = '#3d090d'; g.font = '700 62px ' + chu; g.fillText('Đăng ký tham gia', x, 142); g.fillStyle = '#7a4a45'; g.font = '400 31px ' + chu; g.fillText('Quét mã bằng camera điện thoại hoặc Zalo', x, 198);
  veMa(g, lk, x - 400, 250, 800); g.fillStyle = '#a5121c'; g.font = '600 30px ' + chu; g.fillText(lk.replace(/^https?:\/\//, ''), x, 1122, 960);
  return xuatAnh(k);
};
const luuTep = (b, ten) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = ten; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); };
const moQRTuyen = () => {
  const c = { ten_clb: 'CLB Tiếng Trung', ...D.cai_dat[0] }, ban = D.ban.filter(b => !b.deleted_at), lk = goc() + '?tham-gia';
  const thu = matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] });
  const d = hop({ ten: 'Mã QR đăng ký tham gia', lop: 'qr-moi', than: `${canhCLB(c.ten_clb, c.khau_hieu, ban)}<section><h1>Đăng ký tham gia</h1><p class="mo">Quét mã bằng camera điện thoại hoặc Zalo.</p>${c.mo_tuyen ? '' : '<p class="tin v">Đăng ký đang đóng. Bấm Mở đăng ký trước khi gửi mã.</p>'}<div class="qr">${maQR(lk)}</div><div class="nut-qr"><button class="nut chinh" data-t="moi">${hinh('tai')}Tải ảnh về</button>${thu ? `<button class="nut" data-t="gui">Gửi ảnh</button>` : ''}<button class="nut" data-t="ma">Chỉ tải mã QR</button><button class="nut" data-t="lk">Chép đường dẫn</button></div></section>` });
  canDong();
  d.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-t]'), t = b?.dataset.t; if (!b) return; if (t === 'lk') return chep(lk);
    b.disabled = true;
    try {
      if (t === 'ma') luuTep(await anhMa(lk), 'ma-qr-dang-ky-icc.png');
      else { const a = await anhMoi(lk, c, ban); if (t === 'gui') await navigator.share({ files: [new File([a], 'moi-tham-gia-icc.png', { type: 'image/png' })] }); else luuTep(a, 'moi-tham-gia-icc.png'); }
      if (t !== 'gui') bao('Đã tải ảnh về máy');
    } catch (x) { if (x.name !== 'AbortError') bao(dichLoi(x), 1); }
    b.disabled = false;
  });
};
const chieuQR = async () => {
  let s = skNay();
  if (!s.mo_diem_danh && !await lam(async () => thayDong('su_kien', await api.sua('su_kien', s.id, { mo_diem_danh: true })))) return;
  if (location.protocol === 'file:') bao('Mã QR chỉ dùng được khi web đã đưa lên GitHub Pages.', 1);
  const d = hop({ ten: s.ten, lop: 'rong', than: '<div class="qr"><div id="ma">Đang tạo mã...</div><p style="font-size:20px;margin-top:12px">Quét mã, nhập mã sinh viên</p><p class="mo">Mã tự đổi mỗi phút. <b id="dm"></b></p></div>', dong: () => { clearInterval(boDem); taiLai('diem_danh').catch(() => {}).then(veDD); } });
  const ve1 = async () => { try { const m = await api.goi('ma_qr', { p_sk: s.id }); $('#ma', d).innerHTML = maQR(`${goc()}?dd=${s.id}&ma=${m}`); await taiLai('diem_danh'); $('#dm', d).textContent = D.diem_danh.filter(x => x.su_kien_id === s.id && x.trang_thai === 'co_mat').length + ' người đã có mặt.'; } catch (x) { const o = $('#ma', d); if (o) o.innerHTML = `<p class="loi">${e(dichLoi(x))}</p>`; } };
  clearInterval(boDem); boDem = setInterval(ve1, 20000); ve1();
};

/* ---------- Quỹ ---------- */
// Sổ từng quý: đóng quỹ, thu chi đã xếp vào quý, chuyển đến, chuyển đi. id null là khoản chưa xếp quý
const soQuy = id => { const n = x => +x.so_tien, g = gds().filter(x => (x.dot_thu_id || null) === id), c = D.chuyen_quy.filter(x => !x.deleted_at && !x.chi_tiet), r = { thu: tong(D.dong_quy.filter(x => x.dot_thu_id === id), n) + tong(g.filter(x => x.loai === 'Thu'), n), chi: tong(g.filter(x => x.loai === 'Chi'), n), den: tong(c.filter(x => id && x.den_dot === id), n), di: tong(c.filter(x => id && x.tu_dot === id), n), n: g.length }; r.con = r.thu - r.chi + r.den - r.di; return r; };
const xepDot = () => D.dot_thu.slice().sort((x, y) => (x.han_nop || '9').localeCompare(y.han_nop || '9') || vn.compare(x.ten, y.ten));
const tenDot = id => D.dot_thu.find(d => d.id === id)?.ten || '';
const dotNay = () => (xepDot().find(d => d.han_nop && d.han_nop >= nay()) || xepDot().at(-1))?.id || '';
const dongSo = o => `Thu ${tien(o.thu + o.den - o.di)}, chi ${tien(o.chi)}`; // tiền chuyển đi tính cho quý nhận
const chuyenQuy = tu => {
  const ds = xepDot(); if (ds.length < 2) return bao('Cần ít nhất hai quý. Bấm Tạo đợt thu để thêm quý mới.', 1);
  tu = tu || ds.find(d => soQuy(d.id).con > 0)?.id || ds[0].id; const i = ds.findIndex(d => d.id === tu), den = (ds[i + 1] || ds[i - 1]).id, ten = d => [d.id, `${d.ten}, còn ${tien(soQuy(d.id).con)}`];
  const d = bieu({ ten: 'Chuyển quỹ sang quý khác', lop: 'hep', nut: 'Chuyển', gt: { tu, den, kieu: 'ca', ngay: nay() }, truong: [{ k: 'tu', n: 'Từ quý', l: 'chon', ca: 1, ds: ds.map(ten) }, { k: 'den', n: 'Sang quý', l: 'chon', ca: 1, ds: ds.map(ten) }, { k: 'kieu', n: 'Chuyển', l: 'chon', ca: 1, ds: [['ca', 'Toàn bộ quý'], ['phan', 'Một số tiền']], gy: ' ' }, { k: 'so_tien', n: 'Số tiền', l: 'number', ca: 1, tt: 'min="1" step="1"' }, { k: 'ngay', n: 'Ngày', l: 'date', bb: 1, ca: 1 }, { k: 'ghi_chu', n: 'Ghi chú', ca: 1, goi: 'VD: Kết chuyển cuối quý', tt: 'maxlength="300"' }, { k: 'khep', n: 'Kết thúc quý chuyển đi', l: 'tich', ca: 1, gy: 'Không nhắc đóng quỹ của quý đó nữa' }],
    luu: async v => {
      if (v.tu === v.den) throw new Error('Chọn hai quý khác nhau.');
      if (v.kieu === 'ca') await api.goi('quy_gop', { p_tu: v.tu, p_den: v.den, p_ngay: v.ngay, p_ghi_chu: v.ghi_chu || '', p_khep: !!v.khep }); else await api.goi('quy_chuyen', { p_tu: v.tu, p_den: v.den, p_tien: +v.so_tien, p_ngay: v.ngay, p_ghi_chu: v.ghi_chu || '', p_khep: !!v.khep });
      await taiLai('chuyen_quy', 'dot_thu', 'dong_quy', 'giao_dich'); bao(v.kieu === 'ca' ? `Đã chuyển toàn bộ ${tenDot(v.tu)} sang ${tenDot(v.den)}` : `Đã chuyển ${tien(+v.so_tien)} sang ${tenDot(v.den)}`);
    } });
  const o = k => $(`[name=${k}]`, d), veLai = () => {
    const ca = o('kieu').value === 'ca', t = o('tu').value, n = D.dong_quy.filter(x => x.dot_thu_id === t).length, g = gds().filter(x => x.dot_thu_id === t).length;
    o('so_tien').closest('label').hidden = ca; o('so_tien').required = !ca; if (!ca) o('so_tien').value = Math.max(0, soQuy(t).con) || '';
    $('small', o('kieu').closest('label')).textContent = ca ? `${n} người đóng và ${g} khoản thu chi về quý nhận. ${tenDot(t)} sẽ trống.` : 'Chỉ chuyển tiền, danh sách người đóng giữ nguyên';
  };
  o('tu').addEventListener('change', veLai); o('kieu').addEventListener('change', veLai); veLai();
};
// Một người đóng nhầm hoặc đóng dư: chuyển khoản của họ sang quý khác
const doiDong = i => {
  const q = D.dong_quy.find(x => x.id === i), d = D.dot_thu.find(x => x.id === q.dot_thu_id), ds = xepDot(), o = ds.filter(x => x.id !== d.id), k = ds.findIndex(x => x.id === d.id), co = x => D.dong_quy.find(y => y.dot_thu_id === x.id && y.thanh_vien_id === q.thanh_vien_id);
  if (!o.length) return bao('Chưa có quý nào khác. Bấm Tạo đợt thu để thêm.', 1);
  const du = q.so_tien - d.so_tien, den = (ds.slice(k + 1).find(x => !co(x)) || o.find(x => !co(x)) || ds[k + 1] || o[0]).id;
  bieu({ ten: 'Chuyển khoản đóng: ' + tenTV(q.thanh_vien_id), lop: 'hep', nut: 'Chuyển', dau: `<p style="margin-bottom:14px">Đang ghi <b>${tien(q.so_tien)}</b> ở <b>${e(d.ten)}</b>. Tổng quỹ không đổi.</p>`, gt: { den, so_tien: du > 0 ? du : q.so_tien },
    truong: [{ k: 'den', n: 'Sang quý', l: 'chon', ca: 1, ds: o.map(x => { const c = co(x); return [x.id, `${x.ten}, ${!c ? 'chưa đóng' : c.hinh_thuc === 'Miễn' ? 'được miễn' : 'đã đóng ' + tien(c.so_tien)}`]; }) }, { k: 'so_tien', n: 'Số tiền', l: 'number', ca: 1, bb: 1, tt: `min="1" max="${q.so_tien}" step="1"`, gy: du > 0 ? `Điền sẵn phần đóng dư so với ${tien(d.so_tien)}` : 'Quý kia đã đóng rồi thì cộng thêm vào' }],
    luu: async v => { await api.goi('quy_doi_dong', { p_id: q.id, p_den: v.den, p_tien: +v.so_tien }); await taiLai('dong_quy'); bao(`Đã chuyển ${tien(+v.so_tien)} của ${tenTV(q.thanh_vien_id)} sang ${tenDot(v.den)}`); } });
};
const theQuy = q => {
  const ds = xepDot(), o = soQuy(null), c = D.chuyen_quy.filter(x => !x.deleted_at).sort((x, y) => x.created_at < y.created_at ? 1 : -1);
  return `<section class="o" style="margin-bottom:16px"><div class="hang gian"><h2>Quỹ theo quý</h2>${q && ds.length > 1 ? '<button class="nut be" data-a="chuyenQuy">Chuyển quỹ</button>' : ''}</div><ul class="ds">${ds.map(d => { const a = daDong(d), n = a.filter(x => x.du).length, k = soQuy(d.id); return `<li><div style="flex:1"><button class="lk" data-a="moDT" data-id="${d.id}">${e(d.ten)}</button>${d.ket_thuc ? ' ' + the('Đã kết thúc', 'x') : ''}<div class="mo nho">${dongSo(k)}. ${n}/${a.length} người đã đóng ${tien(d.so_tien)}${d.han_nop ? ', hạn ' + ngay(d.han_nop) : ''}</div><div class="tien" style="margin-top:7px"><i style="width:${pt(n, a.length)}%"></i></div></div><div class="hang cuoi"><span class="con-quy ${k.con < 0 ? 'am' : ''}"><small>Còn</small><b>${tien(k.con)}</b></span>${bc(d.ten, [['Xem người đóng', 'moDT', ma(d.id)], q && ds.length > 1 && ['Chuyển quỹ sang quý khác', 'chuyenQuy', ma(d.id)], q && ['Sửa', 'suaDT', ma(d.id)], q && ['Xóa', 'xoaDT', ma(d.id), 1]])}</div></li>`; }).join('') || '<li class="mo">Chưa có đợt thu nào.</li>'}${o.n ? `<li><div style="flex:1"><b>Chưa xếp quý</b><div class="mo nho">${dongSo(o)}. ${o.n} khoản ghi trước đây, chưa tính vào quý nào</div></div><div class="hang cuoi"><span class="con-quy ${o.con < 0 ? 'am' : ''}"><small>Còn</small><b>${tien(o.con)}</b></span>${q ? bc('khoản chưa xếp quý', [['Xem các khoản', 'thuChi'], ['Xếp tất cả vào một quý', 'xepQuy']]) : ''}</div></li>` : ''}</ul>
  ${c.length ? `<button class="lk nho" data-a="lsQuy" style="margin-top:10px">Lịch sử chuyển quỹ (${c.length})</button>` : ''}</section>`;
};
const lsQuy = () => { const q = quyenQuy(), c = D.chuyen_quy.filter(x => !x.deleted_at).sort((x, y) => x.created_at < y.created_at ? 1 : -1); hop({ ten: 'Lịch sử chuyển quỹ', lop: 'hep', than: `<ul class="ds">${c.map(x => `<li><div><b>${e(tenDot(x.tu_dot))}</b> sang <b>${e(tenDot(x.den_dot))}</b><div class="mo nho">${ngay(x.ngay)}, ${x.chi_tiet ? `toàn bộ quý: ${x.chi_tiet.dong.length} người đóng, ${x.chi_tiet.gd.length} khoản thu chi` : 'một số tiền'}${x.ghi_chu ? ', ' + e(x.ghi_chu) : ''}</div></div><div class="hang cuoi"><span class="so">${tien(x.so_tien)}</span>${q ? `<button class="nut be nguy" data-dong data-a="huyChuyen" data-id="${x.id}">Hủy</button>` : ''}</div></li>`).join('')}</ul>` }); };
const bangGD = () => {
  const q = khongDau(T.gdq), so = T.gdq.replace(/\D/g, ''), a = gds().filter(x => (!T.gdl || x.loai === T.gdl) && (!q || khongDau(`${x.noi_dung} ${x.danh_muc} ${ngay(x.ngay)}`).includes(q) || (so && String(x.so_tien).includes(so)))).sort((x, y) => x.ngay < y.ngay ? 1 : x.ngay > y.ngay ? -1 : x.created_at < y.created_at ? 1 : -1), sua = quyenQuy(), t = tong(a, x => x.loai === 'Thu' ? x.so_tien : 0), c = tong(a, x => x.loai === 'Chi' ? x.so_tien : 0);
  return `<div class="cuon lan gom gon-m"><table><thead><tr><th class="k-stt">STT</th><th>Ngày</th><th>Nội dung</th><th>Danh mục</th><th>Quý</th><th class="p">Số tiền</th><th></th></tr></thead><tbody>${a.map((x, n) => `<tr><td class="k-stt so mo">${n + 1}</td><td>${ngay(x.ngay)}</td><td class="dai-chu chinh-td">${e(x.noi_dung)}${phu(ngay(x.ngay), x.danh_muc, tenDot(x.dot_thu_id))}</td><td>${e(x.danh_muc)}</td><td>${e(tenDot(x.dot_thu_id)) || '<span class="mo">Chưa xếp</span>'}</td><td class="p m-phai" style="color:var(--${x.loai === 'Thu' ? 'luc' : 'son'})">${x.loai === 'Thu' ? '+' : '-'}${tien(x.so_tien)}</td><td>${sua ? bc(x.noi_dung, [['Sửa', 'suaGD', ma(x.id)], ['Xóa', 'xoaGD', ma(x.id), 1]]) : ''}</td></tr>`).join('') || '<tr><td colspan="7" class="mo">Không có khoản nào</td></tr>'}</tbody></table></div><div class="chan"><span class="mo">${a.length} khoản</span><span class="mo so">Thu ${tien(t)}, chi ${tien(c)}</span></div>`;
};
const pQuy = () => {
  if (T.dt === 'thu-chi') return pThuChi();
  if (T.dt) { const d = D.dot_thu.find(x => x.id === T.dt); if (d) return pMotDT(d); T.dt = null; }
  const g = gds().sort((a, b) => a.ngay < b.ngay ? 1 : -1), q = quyenQuy();
  return `${dau('Quỹ CLB', q ? '' : 'Bạn chỉ xem được. Chủ nhiệm có thể giao quyền quản lý quỹ trong Cài đặt.', `<button class="nut" data-a="xuatQuy">Xuất sổ quỹ</button>${q ? '<button class="nut" data-a="nhapQuy">Nhập Excel</button><button class="nut" data-a="themDT">Tạo đợt thu</button><button class="nut chinh" data-a="themGD">Ghi thu chi</button>' : ''}`)}
  <div class="dai ba"><div><b>${tien(soDu())}</b><span>Số dư hiện tại</span></div><div><b>${tien(tong(D.dong_quy, x => x.so_tien) + tong(g, x => x.loai === 'Thu' ? x.so_tien : 0))}</b><span>Tổng thu</span></div><div><b>${tien(tong(g, x => x.loai === 'Chi' ? x.so_tien : 0))}</b><span>Tổng chi</span></div></div>
  ${theQuy(q)}
  <button class="o mo-trang" data-a="thuChi"><span class="o-h">${hinh('quy')}</span><span><b>Thu chi khác</b><small>${g.length} khoản: thu ${tien(tong(g, x => x.loai === 'Thu' ? x.so_tien : 0))}, chi ${tien(tong(g, x => x.loai === 'Chi' ? x.so_tien : 0))}</small></span><em>Xem danh sách${hinh('di')}</em></button>`;
};
const pThuChi = () => `${dau('Thu chi khác', 'Các khoản ngoài tiền đóng quỹ của từng người', `<button class="nut" data-a="xuatQuy">Xuất sổ quỹ</button><button class="nut chinh" data-a="themGD">Ghi thu chi</button>`)}
  <div class="loc"><input type="search" data-i="gdq" value="${e(T.gdq)}" placeholder="Tìm nội dung, danh mục, số tiền" aria-label="Tìm khoản thu chi">${tuyen('gdl', 'Cả thu và chi', [['Thu', 'Chỉ khoản thu'], ['Chi', 'Chỉ khoản chi']])}</div><div id="bang">${bangGD()}</div>`;
const pMotDT = d => {
  const a = daDong(d), q = quyenQuy(), x = a.filter(y => T.dtl === 'chua' ? !y.du : T.dtl === 'roi' ? y.du : true).sort((m, n) => soTen(m.t.ho_ten, n.t.ho_ten)), n = a.filter(y => y.du).length;
  return `${dau(e(d.ten), `${tien(d.so_tien)} mỗi người${d.han_nop ? ', hạn ' + ngay(d.han_nop) : ''}`, `<button class="nut" data-a="chepNo">Chép tin nhắc đóng</button>${q && D.dot_thu.length > 1 ? `<button class="nut" data-a="chuyenQuy" data-id="${d.id}">Chuyển quỹ</button>` : ''}${q ? bc(d.ten, [['Sửa', 'suaDT', ma(d.id)], ['Xóa', 'xoaDT', ma(d.id), 1]], 'to') : ''}`)}
  <p style="margin-bottom:12px"><b>${n}/${a.length}</b> người đã đóng đủ, thu được <b>${tien(tong(D.dong_quy.filter(y => y.dot_thu_id === d.id), y => y.so_tien))}</b>. Quỹ quý này còn <b>${tien(soQuy(d.id).con)}</b></p><div class="tab">${[['chua', `Chưa đủ (${a.length - n})`], ['roi', `Đã đóng (${n})`], ['het', 'Tất cả']].map(([k, t]) => `<button data-a="dtl" data-id="${k}" aria-pressed="${T.dtl === k}">${t}</button>`).join('')}</div>
  <div class="cuon lan gon-m"><table><thead><tr><th>Họ và tên</th><th>Mã SV</th><th>Ban</th><th>Tình trạng</th><th></th></tr></thead><tbody>${x.map(({ t, q: k, du }) => `<tr><td class="chinh-td">${e(t.ho_ten)}${phu(t.mssv, k ? (k.hinh_thuc === 'Miễn' ? '' : k.hinh_thuc) : '', k && ngay(k.ngay))}</td><td>${e(t.mssv)}</td><td>${e(tenBan(t.ban_id))}</td><td class="${k ? 'm-phai' : ''}">${k ? the(k.hinh_thuc === 'Miễn' ? 'Miễn' : tien(k.so_tien), du ? 'l' : 'v') + ` <span class="mo nho">${k.hinh_thuc === 'Miễn' ? '' : e(k.hinh_thuc) + ', '}${ngay(k.ngay)}</span>` : the('Chưa đóng', 's')}</td><td>${q ? (k ? bc(t.ho_ten, [k.so_tien > 0 && D.dot_thu.length > 1 && ['Chuyển sang quý khác', 'doiDong', ma(k.id)], ['Sửa khoản đóng', 'dongKhac', ma(t.id)], ['Hủy khoản đóng', 'huyDong', ma(k.id), 1]]) : `<span class="bc chi-mobi"><button class="nut be" data-a="baCham" aria-haspopup="menu" aria-expanded="false">Ghi đóng</button><template>${['Tiền mặt', 'Chuyển khoản'].map(h => `<button role="menuitem" data-a="dongNhanh" data-id="${t.id}" data-ht="${h}">${h}</button>`).join('')}<button role="menuitem" data-a="dongKhac" data-id="${t.id}">Khác</button></template></span><button class="nut be" data-a="dongNhanh" data-id="${t.id}" data-ht="Tiền mặt">Tiền mặt</button> <button class="nut be" data-a="dongNhanh" data-id="${t.id}" data-ht="Chuyển khoản">Chuyển khoản</button> <button class="nut be" data-a="dongKhac" data-id="${t.id}">Khác</button>`) : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="mo">Không có ai</td></tr>'}</tbody></table></div>`;
};
const suaDT = d => bieu({ ten: d ? 'Sửa đợt thu' : 'Tạo đợt thu', lop: 'hep', gt: d, truong: [{ k: 'ten', n: 'Tên đợt thu', bb: 1, ca: 1, goi: 'VD: Hội phí học kỳ 2' }, { k: 'so_tien', n: 'Số tiền mỗi người', l: 'number', bb: 1, tt: 'min="1000" step="1000"' }, { k: 'han_nop', n: 'Hạn nộp', l: 'date' }, { k: 'ghi_chu', n: 'Nội dung chuyển khoản, người thu', l: 'dai', ca: 1, gy: 'Được thêm vào tin nhắc đóng quỹ' }, { k: 'ket_thuc', n: 'Đã kết thúc', l: 'tich', ca: 1, gy: 'Không nhắc ở trang Tổng quan nữa' }], luu: async v => { thayDong('dot_thu', d ? await api.sua('dot_thu', d.id, v) : await api.them('dot_thu', v)); bao('Đã lưu'); } });
const suaGD = g => bieu({ ten: g ? 'Sửa khoản thu chi' : 'Ghi thu chi', lop: 'hep', gt: g || { ngay: nay(), loai: 'Chi', dot_thu_id: dotNay() }, truong: [{ k: 'loai', n: 'Loại', l: 'chon', ds: ['Thu', 'Chi'] }, { k: 'so_tien', n: 'Số tiền', l: 'number', bb: 1, tt: 'min="1" step="1"' }, { k: 'ngay', n: 'Ngày', l: 'date', bb: 1 }, { k: 'danh_muc', n: 'Danh mục', l: 'chon', ds: DM }, { k: 'dot_thu_id', n: 'Tính vào quý', l: 'chon', ca: 1, trong: 'Chưa xếp quý', ds: xepDot().map(d => [d.id, d.ten]) }, { k: 'noi_dung', n: 'Nội dung', bb: 1, ca: 1 }], luu: async v => { thayDong('giao_dich', g ? await api.sua('giao_dich', g.id, v) : await api.them('giao_dich', v)); bao('Đã ghi'); } });
/* Nhập sổ quỹ: 3 sheet "Đợt thu", "Đóng quỹ", "Thu chi" */
const docSheet = (wb, ten, can) => {
  const n = wb.SheetNames.find(x => khongDau(x).trim() === khongDau(ten)); if (!n) return [];
  const d = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }), o = d.findIndex(r => r.some(v => khongDau(v).trim() === khongDau(can)));
  if (o < 0) throw new Error(`Sheet "${ten}" thiếu cột "${can}".`);
  const h = d[o].map(v => khongDau(v).trim());
  return d.slice(o + 1).map((r, i) => ({ so: o + i + 2, g: k => { const j = h.indexOf(khongDau(k)); return j < 0 ? '' : typeof r[j] === 'string' ? r[j].trim().replace(/\s+/g, ' ') : r[j]; } })).filter(x => x.g(can) !== '');
};
const docTien = v => typeof v === 'number' ? Math.round(v) : Number(String(v).replace(/[^\d]/g, '') || 0);
const phanTichQuy = wb => {
  const loi = [], dot = new Map(D.dot_thu.map(d => [khongDau(d.ten), d])), dotMoi = [], dong = [], gd = [], khoa = g => [g.loai, Number(g.so_tien), g.noi_dung].join('|');
  const cu = new Map(); D.giao_dich.forEach(g => cu.set(khoa(g), (cu.get(khoa(g)) || 0) + 1));
  const themGD = g => { const k = khoa(g), n = cu.get(k) || 0; if (n) cu.set(k, n - 1); else gd.push(g); };
  for (const x of docSheet(wb, 'Đợt thu', 'Tên đợt thu')) {
    const ten = String(x.g('Tên đợt thu')), st = docTien(x.g('Số tiền mỗi người')); if (dot.has(khongDau(ten))) continue;
    if (!st) { loi.push(`Đợt thu, dòng ${x.so}: thiếu số tiền`); continue; }
    const d = { ten, so_tien: st, han_nop: docNgay(x.g('Hạn nộp')) || null, ket_thuc: khongDau(x.g('Đã kết thúc')) === 'co' }; dotMoi.push(d); dot.set(khongDau(ten), d);
  }
  const tvm = new Map(tvs().map(t => [t.mssv, t])), thay = new Set(); let ngoaiN = 0;
  for (const x of docSheet(wb, 'Đóng quỹ', 'Mã sinh viên')) {
    const mssv = String(x.g('Mã sinh viên')).toUpperCase().replace(/\s/g, ''), ten = String(x.g('Họ và tên')), d = dot.get(khongDau(x.g('Đợt thu'))), st = docTien(x.g('Số tiền')), k = mssv + '|' + d?.ten;
    if (!d) { loi.push(`Đóng quỹ, dòng ${x.so}: không có đợt thu "${x.g('Đợt thu')}"`); continue; }
    if (!st) { loi.push(`Đóng quỹ, dòng ${x.so}: thiếu số tiền`); continue; }
    if (thay.has(k)) { loi.push(`Đóng quỹ, dòng ${x.so}: ${ten} bị lặp ở ${d.ten}`); continue; } thay.add(k);
    const ng = docNgay(x.g('Ngày')) || nay(), t = tvm.get(mssv), g = { loai: 'Thu', so_tien: st, ngay: ng, danh_muc: 'Hội phí', noi_dung: `Đóng ${d.ten}: ${ten} (${mssv})` };
    if (!t) { ngoaiN++; themGD(g); continue; }
    if (gds().some(y => khoa(y) === khoa(g))) { loi.push(`Đóng quỹ, dòng ${x.so}: khoản của ${ten} đã có ở Thu chi khác, xóa khoản đó rồi nhập lại`); continue; }
    const c = d.id && D.dong_quy.find(q => q.dot_thu_id === d.id && q.thanh_vien_id === t.id); if (c && Number(c.so_tien) === st) continue;
    const ht = String(x.g('Hình thức')); dong.push({ d, thanh_vien_id: t.id, so_tien: st, ngay: ng, hinh_thuc: ['Tiền mặt', 'Chuyển khoản'].includes(ht) ? ht : 'Chuyển khoản' });
  }
  for (const x of docSheet(wb, 'Thu chi', 'Nội dung')) {
    const loai = khongDau(x.g('Loại')) === 'thu' ? 'Thu' : khongDau(x.g('Loại')) === 'chi' ? 'Chi' : '', st = docTien(x.g('Số tiền'));
    if (!loai || !st) { loi.push(`Thu chi, dòng ${x.so}: thiếu loại hoặc số tiền`); continue; }
    themGD({ loai, so_tien: st, ngay: docNgay(x.g('Ngày')) || nay(), danh_muc: String(x.g('Danh mục')) || 'Khác', noi_dung: String(x.g('Nội dung')) });
  }
  const doi = tong(dong, q => q.so_tien - (D.dong_quy.find(c => q.d.id && c.dot_thu_id === q.d.id && c.thanh_vien_id === q.thanh_vien_id)?.so_tien || 0));
  return { dotMoi, dong, gd, loi, ngoaiN, sau: soDu() + doi + tong(gd, g => g.loai === 'Thu' ? g.so_tien : -g.so_tien) };
};
const nhapQuy = () => {
  const d = hop({ ten: 'Nhập sổ quỹ từ Excel', than: '<p>File có 3 sheet: <b>Đợt thu</b>, <b>Đóng quỹ</b>, <b>Thu chi</b>. Khoản đã có trên web sẽ được bỏ qua, nên nhập lại không bị cộng đôi. Người không có trong danh sách thành viên được ghi vào Thu chi khác để giữ đúng tổng.</p><p style="margin:14px 0"><input type="file" accept=".xlsx,.xls" aria-label="Chọn file sổ quỹ"></p><div id="xt"></div>', chan: '<button class="nut" data-a="mauQuy">Tải file mẫu</button><button class="nut chinh" data-nhap disabled>Nhập</button>' });
  let r; const n = $('[data-nhap]', d), x = $('#xt', d);
  $('input', d).onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return; n.disabled = true; x.textContent = 'Đang đọc...';
    try {
      if (f.size > 1e7) throw new Error('File quá lớn (tối đa 10 MB).'); await canXlsx(); await taiLai('dot_thu', 'dong_quy', 'giao_dich', 'thanh_vien'); r = phanTichQuy(XLSX.read(await f.arrayBuffer())); n.disabled = !(r.dotMoi.length + r.dong.length + r.gd.length);
      x.innerHTML = `<dl class="tin"><dt>Đợt thu mới</dt><dd>${r.dotMoi.length}</dd><dt>Khoản đóng quỹ</dt><dd>${r.dong.length}</dd><dt>Thu chi khác</dt><dd>${r.gd.length}${r.ngoaiN ? `, gồm khoản của người ngoài danh sách (${r.ngoaiN})` : ''}</dd><dt>Số dư hiện tại</dt><dd>${tien(soDu())}</dd><dt>Số dư sau nhập</dt><dd><b>${tien(r.sau)}</b></dd></dl>${r.loi.length ? `<p style="margin-top:12px"><b>${r.loi.length}</b> dòng bị bỏ qua:</p><ul class="nho">${r.loi.slice(0, 15).map(l => `<li>${e(l)}</li>`).join('')}</ul>` : ''}`;
    } catch (l) { x.innerHTML = `<p class="loi">${e(dichLoi(l))}</p>`; }
  };
  n.onclick = async () => {
    n.disabled = true; n.textContent = 'Đang nhập...';
    try {
      if (r.dotMoi.length) { const m = await api.them('dot_thu', r.dotMoi); r.dotMoi.forEach(o => { o.id = m.find(y => y.ten === o.ten).id; }); }
      for (let i = 0; i < r.dong.length; i += 200) await api.ghiDe('dong_quy', r.dong.slice(i, i + 200).map(({ d: o, ...q }) => ({ ...q, dot_thu_id: o.id })), 'dot_thu_id,thanh_vien_id');
      for (let i = 0; i < r.gd.length; i += 200) await api.them('giao_dich', r.gd.slice(i, i + 200));
      await taiLai('dot_thu', 'dong_quy', 'giao_dich', 'nhat_ky'); d.close(); bao('Đã nhập sổ quỹ, số dư ' + tien(soDu())); ve();
    } catch (l) { await taiLai('dot_thu', 'dong_quy', 'giao_dich').catch(() => {}); x.innerHTML = `<p class="loi">Dừng giữa chừng: ${e(dichLoi(l))} Chọn lại file để nhập tiếp phần còn thiếu.</p>`; n.textContent = 'Nhập'; $('input', d).value = ''; }
  };
};
const MAU_QUY = { 'Đợt thu': [['Tên đợt thu', 'Số tiền mỗi người', 'Hạn nộp', 'Đã kết thúc'], ['Quý I/2027', 100000, '31/03/2027', '']], 'Đóng quỹ': [['Mã sinh viên', 'Họ và tên', 'Đợt thu', 'Số tiền', 'Ngày', 'Hình thức'], ['DTC000000000', 'Nguyễn Văn Mẫu', 'Quý I/2027', 100000, '05/01/2027', 'Chuyển khoản']], 'Thu chi': [['Ngày', 'Loại', 'Danh mục', 'Nội dung', 'Số tiền'], ['06/01/2027', 'Chi', 'Nước uống', 'Nước buổi sinh hoạt', 50000]] };
const dongTien = (t, so_tien, hinh_thuc, ng = nay()) => api.ghiDe('dong_quy', { dot_thu_id: T.dt, thanh_vien_id: t, so_tien, hinh_thuc, ngay: ng }, 'dot_thu_id,thanh_vien_id').then(r => thayDong('dong_quy', r));

/* ---------- Tuyển thành viên ---------- */
const locDon = () => { const q = khongDau(T.dq); return D.don_dang_ky.filter(d => d.trang_thai === T.don && (!q || khongDau(`${d.ho_ten} ${d.mssv} ${d.sdt} ${d.chi_hoi || ''} ${d.email || ''}`).includes(q)) && (!T.dkhoa || d.lien_chi_hoi === T.dkhoa) && (!T.dban || (T.dban === '0' ? !d.ban_id : d.ban_id === T.dban))).sort((x, y) => x.created_at < y.created_at ? 1 : -1); };
const viecDon = d => d.trang_thai === 'Chờ duyệt' ? [['Nhận vào CLB', 'nhan', ma(d.id)], ['Từ chối', 'tuChoi', ma(d.id), 1]] : d.trang_thai === 'Từ chối' ? [['Xét lại', 'xetLai', ma(d.id)], ['Xóa đơn', 'xoaDon', ma(d.id), 1]] : [];
const bangDon = () => {
  const r = locDon(), sl = T.sl || r.length || 1, st = Math.max(1, Math.ceil(r.length / sl)); T.dtr = Math.min(T.dtr, st); const d0 = (T.dtr - 1) * sl, x = r.slice(d0, d0 + sl), cho = T.don === 'Chờ duyệt' && quyen('tuyen'); for (const i of T.chonD) if (!r.some(d => d.id === i)) T.chonD.delete(i);
  return `${T.chonD.size ? `<div class="chon hang"><b>Đã chọn ${T.chonD.size}</b><button class="nut be" data-a="nhanNhieu">Nhận vào CLB</button><button class="nut be nguy" data-a="tuChoiNhieu">Từ chối</button><button class="lk" data-a="boChonD">Bỏ chọn</button></div>` : ''}
  <div class="cuon ds-tv gon-m"><table><thead><tr>${cho ? `<th class="k-tich"><input type="checkbox" data-c="chonHetD" aria-label="Chọn cả trang" ${x.length && x.every(d => T.chonD.has(d.id)) ? 'checked' : ''}></th>` : ''}<th class="k-stt">STT</th><th>Họ và tên</th><th>Mã sinh viên</th><th>Ban mong muốn</th><th>Trình độ</th><th>Lớp</th><th>Khoa</th><th>SĐT</th><th>Ngày nộp</th><th>Ngày sinh</th><th>Giới tính</th><th>Dân tộc</th><th class="k-sua"></th></tr></thead><tbody>
  ${x.map((d, n) => `<tr>${cho ? `<td class="k-tich"><input type="checkbox" data-c="chonD" data-id="${d.id}" aria-label="Chọn ${e(d.ho_ten)}" ${T.chonD.has(d.id) ? 'checked' : ''}></td>` : ''}<td class="k-stt so mo">${d0 + n + 1}</td><td class="chinh-td k-ho_ten"><div class="nguoi">${mat(d.ho_ten)}<div><button class="lk" data-a="xemDon" data-id="${d.id}">${e(d.ho_ten)}</button>${phu(d.mssv, tenBan(d.ban_id) || d.chi_hoi)}</div></div></td><td class="so">${e(d.mssv)}</td><td>${trongO(tenBan(d.ban_id))}</td><td>${trongO(d.trinh_do)}</td><td>${trongO(d.chi_hoi)}</td><td>${trongO(d.lien_chi_hoi)}</td><td class="so">${soDT(d)}</td><td class="so">${ngay(d.created_at)}</td><td class="so">${trongO(ngay(d.ngay_sinh))}</td><td>${trongO(d.gioi_tinh)}</td><td>${trongO(d.dan_toc)}</td><td class="k-sua">${bc(d.ho_ten, [['Xem đơn', 'xemDon', ma(d.id)], ...viecDon(d)])}</td></tr>`).join('') || `<tr><td colspan="14" class="mo">${T.dq || T.dkhoa || T.dban ? 'Không có đơn nào khớp. Thử bỏ bớt bộ lọc.' : { 'Chờ duyệt': 'Chưa có đơn nào chờ duyệt. Gửi đường dẫn hoặc mã QR để nhận đơn.', 'Đã nhận': 'Chưa nhận đơn nào.', 'Từ chối': 'Chưa từ chối đơn nào.' }[T.don]}</td></tr>`}</tbody></table></div>
  <div class="chan"><span class="mo">${r.length} đơn</span><div class="hang"><select data-c="soDongD" aria-label="Số dòng mỗi trang">${[[25, '25 dòng'], [50, '50 dòng'], [100, '100 dòng'], [0, 'Hiện tất cả']].map(([a, b]) => `<option value="${a}" ${T.sl === a ? 'selected' : ''}>${b}</option>`).join('')}</select><button class="nut be" data-a="trD" data-id="-1" ${T.dtr <= 1 ? 'disabled' : ''}>Trước</button><span class="so">${T.dtr} / ${st}</span><button class="nut be" data-a="trD" data-id="1" ${T.dtr >= st ? 'disabled' : ''}>Sau</button></div></div>`;
};
const xemDon = d => hop({ ten: 'Đơn đăng ký', lop: 'hep', than: `<div class="nguoi to">${mat(d.ho_ten)}<div><h2>${e(d.ho_ten)}</h2><span class="mo">Nộp ${ngayGio(d.created_at)}</span></div></div><dl style="margin-top:16px">${[['Mã sinh viên', e(d.mssv)], ['Ngày sinh', ngay(d.ngay_sinh)], ['Giới tính', e(d.gioi_tinh || '')], ['Dân tộc', e(d.dan_toc || '')], ['Lớp', e(d.chi_hoi || '')], ['Khoa', e(d.lien_chi_hoi || '')], ['SĐT', d.sdt ? `<a href="tel:${e(d.sdt)}">${e(d.sdt)}</a>` : ''], ['Email', e(d.email || '')], ['Trình độ', e(d.trinh_do || '')], ['Ban mong muốn', e(tenBan(d.ban_id) || '')], ['Lý do tham gia', e(d.ly_do || '')], ['Tình trạng', e(d.trang_thai)], d.ghi_chu && ['Ghi chú của BCN', e(d.ghi_chu)]].filter(Boolean).map(([k, v]) => `<dt>${k}</dt><dd style="white-space:pre-line">${v || '<span class="mo">Chưa có</span>'}</dd>`).join('')}</dl>`,
  chan: viecDon(d).filter(x => duocLam(x[1])).reverse().map(([n, a, , ng]) => `<button class="nut ${ng ? 'nguy' : 'chinh'}" data-dong data-a="${a}" data-id="${d.id}">${n}</button>`).join('') });
const pTuyen = () => {
  const c = D.cai_dat[0] || {}, lk = goc() + '?tham-gia';
  return `${dau('Tuyển thành viên', '', (quyen('tuyen') ? '<button class="nut chi-mobi" data-a="chonNhieu">Chọn nhiều đơn</button>' : '') + (quyen('cai_dat') ? `<button class="nut ${c.mo_tuyen ? 'nguy' : 'chinh'}" data-a="moTuyen">${c.mo_tuyen ? 'Đóng đăng ký' : 'Mở đăng ký'}</button>` : ''))}
  <div class="o hang gian lk-dk" style="margin-bottom:16px"><div><b>${c.mo_tuyen ? 'Đang nhận đơn' : 'Đang đóng'}</b><p class="mo nho" style="overflow-wrap:anywhere">${e(lk)}</p></div><div class="hang"><button class="nut" data-a="chepLK">Chép đường dẫn</button><button class="nut" data-a="qrTuyen">Mã QR</button><a class="nut" href="?tham-gia" target="_blank" style="text-decoration:none;color:inherit">Xem form</a></div></div>
  <div class="loc"><input type="search" data-i="dq" value="${e(T.dq)}" placeholder="Tìm tên, mã SV, SĐT, lớp" aria-label="Tìm đơn đăng ký"><div class="tab" style="margin:0">${['Chờ duyệt', 'Đã nhận', 'Từ chối'].map(x => `<button data-a="don" data-id="${x}" aria-pressed="${T.don === x}">${x} (${D.don_dang_ky.filter(d => d.trang_thai === x).length})</button>`).join('')}</div><button class="nut chi-mobi" data-a="moLoc">${hinh('loc')}Lọc</button><div class="loc-them">${tuyen('dkhoa', 'Tất cả khoa', duyNhat(D.don_dang_ky.map(d => d.lien_chi_hoi)))}${tuyen('dban', 'Tất cả ban', [...dsBan(), ['0', 'Chưa chọn ban']])}<button class="nut" data-a="hienSDT">${T.hienSdt ? 'Ẩn SĐT' : 'Hiện SĐT'}</button></div></div><div id="bang">${bangDon()}</div>`;
};

/* ---------- Nhật ký, thùng rác, cài đặt ---------- */
const TEN_COT = { quyen: 'quyền', ho_ten: 'họ tên', mssv: 'mã SV', ngay_sinh: 'ngày sinh', gioi_tinh: 'giới tính', dan_toc: 'dân tộc', chi_hoi: 'chi hội', lien_chi_hoi: 'khoa', chuc_vu: 'chức vụ', sdt: 'SĐT', ban_id: 'ban', trang_thai: 'trạng thái', trinh_do: 'trình độ', khong_chuc: 'không chúc sinh nhật', ngay_tham_gia: 'ngày tham gia', ghi_chu: 'ghi chú', deleted_at: 'xóa lúc', ten: 'tên', mo_ta: 'mô tả', truong_ban_id: 'trưởng ban', loai: 'loại', bat_dau: 'bắt đầu', ket_thuc: 'kết thúc', dia_diem: 'địa điểm', mo_diem_danh: 'mở điểm danh', tinh_chuyen_can: 'tính chuyên cần', tieu_de: 'việc', phu_trach_id: 'người phụ trách', su_kien_id: 'sự kiện', han: 'hạn', uu_tien: 'mức độ', so_tien: 'số tiền', han_nop: 'hạn nộp', hinh_thuc: 'hình thức', ngay: 'ngày', danh_muc: 'danh mục', noi_dung: 'nội dung', vai_tro: 'quyền', quan_ly_quy: 'quản lý quỹ', hoat_dong: 'hoạt động', ten_dang_nhap: 'tên đăng nhập', doi_mk: 'phải đổi mật khẩu', mk_tam_den: 'hạn mật khẩu tạm', ten_clb: 'tên CLB', khau_hieu: 'khẩu hiệu', mo_tuyen: 'mở đăng ký', loi_moi: 'lời mời', ly_do: 'lý do' };
const bangNK = () => { const q = khongDau(T.nk), a = D.nhat_ky.filter(n => (!T.nkl || n.hanh_dong === T.nkl) && (!q || khongDau(`${n.email} ${n.hanh_dong} ${TEN_BANG[n.bang]} ${n.doi_tuong} ${D.bcn.find(b => b.email === n.email)?.ho_ten || ''} ${ngay(n.luc)}`).includes(q))), g = v => v == null || v === '' ? 'trống' : v === true ? 'có' : v === false ? 'không' : typeof v === 'object' ? Object.entries(v).map(([k, x]) => `${x === true ? 'bật' : x === false ? 'tắt' : x} ${QUYEN.find(q => q[0] === k)?.[1] || k}`).join(', ') || 'theo vai trò' : /^\d{4}-\d\d-\d\dT/.test(v) ? ngayGio(v) : /^\d{4}-\d\d-\d\d$/.test(v) ? ngay(v) : String(v); return `<div class="cuon lan gom nk gon-m"><table><thead><tr><th class="k-stt">STT</th><th>Thời gian</th><th>Người làm</th><th>Thao tác</th><th>Thay đổi</th></tr></thead><tbody>${a.slice(0, T.nkn).map((n, i) => `<tr><td class="k-stt so mo">${i + 1}</td><td>${ngayGio(n.luc)}</td><td>${e(D.bcn.find(b => b.email === n.email)?.ho_ten || n.email || (n.bang === 'don_dang_ky' ? 'Trang công khai' : 'Hệ thống'))}</td><td class="chinh-td"><span>${e(n.hanh_dong)} ${e(TEN_BANG[n.bang] || n.bang)} <b>${e(n.doi_tuong)}</b></span>${phu(ngayGio(n.luc), D.bcn.find(b => b.email === n.email)?.ho_ten || n.email || 'Hệ thống')}</td><td class="dai-chu nho"><div>${n.hanh_dong === 'Sửa' && n.chi_tiet ? Object.entries(n.chi_tiet).map(([k, v]) => n.bang === 'vai_tro_quyen' && k === 'quyen' ? `<p>${e(QUYEN.filter(([q]) => v[0]?.[q] !== v[1]?.[q]).map(([q, t]) => `${v[1]?.[q] ? 'Bật' : 'Tắt'} ${t}`).join(', '))}</p>` : `<p>${e(TEN_COT[k] || k.replace('_id', ''))}${/_id$/.test(k) ? '' : `: <s>${e(g(v[0]))}</s> → <b>${e(g(v[1]))}</b>`}</p>`).join('') : ''}</div></td></tr>`).join('') || '<tr><td colspan="5" class="mo">Không có thao tác nào khớp</td></tr>'}</tbody></table></div><div class="chan"><span class="mo">${a.length} thao tác</span></div>`; };
// Nhật ký dài: dựng 50 dòng đầu, cuộn gần hết thì thêm, để mở trang không bị khựng
document.addEventListener('scroll', ev => { const c = ev.target; if (trang !== 'nhat-ky' || !c.matches?.('.cuon.nk') || c.scrollTop + c.clientHeight < c.scrollHeight - 300 || c.querySelectorAll('tbody tr').length < T.nkn) return; T.nkn += 100; giuCuon(bangNK()); }, { capture: true, passive: true });
const pNhatKy = () => `${dau('Nhật ký', '500 thao tác gần nhất. Không ai sửa hay xóa được từ web.')}<div class="loc"><input type="search" data-i="nk" value="${e(T.nk)}" placeholder="Tìm người, thao tác, tên" aria-label="Tìm nhật ký">${tuyen('nkl', 'Mọi thao tác', duyNhat(D.nhat_ky.map(n => n.hanh_dong)))}</div><div id="bang">${bangNK()}</div>`;
const pThungRac = () => { const a = [['thanh_vien', 'ho_ten'], ['su_kien', 'ten'], ['giao_dich', 'noi_dung']].flatMap(([b, k]) => D[b].filter(x => x.deleted_at).map(x => ({ b, ten: x[k], x }))).sort((m, n) => m.x.deleted_at < n.x.deleted_at ? 1 : -1); return `${dau('Thùng rác', 'Mục đã xóa được giữ ở đây cho đến khi Chủ nhiệm xóa hẳn.')}<div class="cuon lan gon-m"><table><thead><tr><th>Tên</th><th>Loại</th><th>Xóa lúc</th><th></th></tr></thead><tbody>${a.map(({ b, ten, x }) => `<tr><td class="chinh-td">${e(ten)}${phu(TEN_BANG[b], 'xóa ' + ngayGio(x.deleted_at))}</td><td>${e(TEN_BANG[b])}</td><td>${ngayGio(x.deleted_at)}</td><td>${bc(ten, [(b === 'giao_dich' ? quyenQuy() : quyenXoa()) && ['Khôi phục', 'khoiPhuc', `data-b="${b}" ${ma(x.id)}`], laCN() && b !== 'giao_dich' && ['Xóa hẳn', 'xoaHan', `data-b="${b}" ${ma(x.id)}`, 1]])}</td></tr>`).join('') || '<tr><td colspan="4" class="mo">Thùng rác trống</td></tr>'}</tbody></table></div>`; };
// Thêm ra màn hình chính: Android/Chrome có hộp cài sẵn, iPhone phải làm tay trong Safari
// Cài thẳng: giữ sẵn lời mời của trình duyệt, bấm nút là hiện ngay bảng xác nhận của máy
let moiCai = null, khiMoi = null;
addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); moiCai = ev; khiMoi?.(); });
addEventListener('appinstalled', () => { moiCai = null; $('dialog[open]')?.close(); bao('Đã thêm ICC ra màn hình chính'); });
const laUD = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const caiNgay = async () => { const m = moiCai; if (!m) return false; moiCai = null; try { await m.prompt(); } catch { moiCai = m; return false; } return true; };
const daCai = async () => { try { return (await navigator.getInstalledRelatedApps()).length > 0; } catch { return false; } };
const qrUD = () => hop({ ten: 'Mở trên điện thoại', lop: 'hep', than: `<div class="qr nho-qr">${maQR(goc().replace(/index\.html$/, '') + '?cai')}<p class="mo">Quét bằng camera điện thoại, rồi bấm Thêm ra màn hình chính.</p></div>` });
const themUD = async () => {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), an = /Android/.test(ua), nhung = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\//i.test(ua), lk = goc().replace(/index\.html$/, '') + '?cai', tron = lk.replace(/^https?:\/\//, '');
  if (!nhung && await caiNgay()) return;
  if (!nhung && await daCai()) return bao('Máy này đã có ICC. Mở từ biểu tượng ngoài màn hình chính.');
  // Trong Zalo, Facebook, Firefox không có lệnh cài: chuyển thẳng sang Chrome hoặc Safari
  if (an && (nhung || !('onbeforeinstallprompt' in window))) {
    const mo = `intent://${tron}#Intent;scheme=https;package=com.android.chrome;end`; location.href = mo;
    setTimeout(() => { if (!document.hidden) hop({ ten: 'Mở bằng Chrome để thêm', lop: 'hep', than: '<p>Trình duyệt đang dùng không cho thêm ứng dụng.</p>', chan: `<a class="nut chinh" href="${e(mo)}">Mở bằng Chrome</a>` }); }, 1500); return;
  }
  if (ios) {
    const chiaSe = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg>';
    return void hop({ ten: 'Thêm ra màn hình chính', lop: 'hep', than: `${nhung ? '<p class="tin v" style="margin-bottom:14px">Mở trang này bằng Safari trước đã.</p>' : ''}<p>iPhone không cho web tự thêm, cần hai lần bấm:</p><ol class="buoc buoc-ios"><li>Bấm <b>Chia sẻ</b> ${chiaSe} của trình duyệt. Không thấy thì bấm <b>•••</b> trước</li><li>Chọn <b>Thêm vào MH chính</b>, bấm <b>Thêm</b></li></ol>`, chan: nhung ? `<a class="nut chinh" href="x-safari-${e(lk)}">Mở bằng Safari</a>` : '' });
  }
  if (!('onbeforeinstallprompt' in window)) return void qrUD();
  // Trình duyệt chỉ cấp quyền cài sau khi trang được dùng một lúc: chờ, có là cho bấm ngay
  const d = hop({ ten: 'Thêm ra màn hình chính', lop: 'hep', than: `<div class="cho-cai"><img src="icon-192.png" alt="" width="192" height="192"><p data-tt role="status">Đang chuẩn bị, chờ trong giây lát…</p></div>`, chan: '<button class="nut chinh" data-cai disabled>Thêm ngay</button>' });
  const n = $('[data-cai]', d), tt = $('[data-tt]', d), san = () => { n.disabled = false; tt.textContent = 'Đã sẵn sàng.'; n.focus(); };
  n.onclick = async () => { if (await caiNgay()) d.close(); };
  khiMoi = san; if (moiCai) san();
  const h = setTimeout(() => { if (n.disabled) tt.innerHTML = an ? 'Trình duyệt chưa cho thêm tự động. Nếu máy đã có ICC, mở từ màn hình chính. Nếu chưa, bấm <b>⋮</b> ở góc trên, chọn <b>Thêm vào màn hình chính</b>.' : 'Trình duyệt chưa cho thêm tự động. Có thể máy này đã cài ICC, hãy tìm trong danh sách ứng dụng.'; }, 35e3);
  d.addEventListener('close', () => { clearTimeout(h); khiMoi = null; });
};
const theQuyen = () => {
  const v = T.vtq, cn = v === 'chu_nhiem', n = khacMD(v), ai = k => D.bcn.filter(b => b.vai_tro === k).sort((a, b) => soTen(a.ho_ten, b.ho_ten));
  return `<div class="tab tab-tk">${Object.entries(VAI).map(([k, t]) => `<button data-a="xemQuyen" data-id="${k}" aria-pressed="${k === v}">${t} (${ai(k).length})</button>`).join('')}</div>
  <div class="hang gian dau-q"><p class="mo nho">${ai(v).length ? `Áp dụng cho: <b>${ai(v).map(b => e(b.ho_ten || b.email)).join(', ')}</b>.` : 'Chưa có tài khoản nào ở vai trò này.'} ${cn ? 'Chủ nhiệm luôn có toàn quyền nên không tắt được.' : 'Gạt là lưu ngay cho mọi tài khoản cùng vai trò.'}</p>${n ? `<button class="nut be" data-a="quyenMD" data-id="${v}">Về mặc định (${n} mục đã chỉnh)</button>` : ''}</div>
  <div class="cong-tac hai-cot">${QUYEN.map(([k, t, m]) => `<label><span><b>${t}</b><small>${m}</small></span><input type="checkbox" role="switch" data-c="quyen" data-k="${k}" data-id="${v}" ${vtCo(v, k) ? 'checked' : ''} ${cn ? 'disabled' : ''}></label>`).join('')}</div>
  <p class="mo nho" style="margin-top:12px">Cấp tài khoản, phân quyền, xóa hẳn và tải bản sao lưu luôn chỉ dành cho Chủ nhiệm. Muốn đổi vai trò của một người, bấm Sửa ở danh sách tài khoản trong Cài đặt.</p>`;
};
const veDon = () => { if ($('#bang')) giuCuon(bangDon()); };
const pPhanQuyen = () => `${dau('Phân quyền theo vai trò', 'Bật hoặc tắt quyền cho cả vai trò, áp dụng cho mọi tài khoản thuộc vai trò đó.')}${laCN() ? `<section class="o" id="quyen">${theQuyen()}</section>` : '<p class="trong">Chỉ Chủ nhiệm mở được trang này.</p>'}`;
const veQuyen = () => { const o = $('#quyen'); if (o) o.innerHTML = theQuyen(); };
const luuQuyen = async (v, q) => { thayDong('vai_tro_quyen', await api.sua('vai_tro_quyen', v, { quyen: q })); };
const pCaiDat = () => { const c = D.cai_dat[0] || {}; const bot = quyen('bot') ? '<button class="nut" data-a="di" data-id="bot-zalo">Bot Zalo</button>' : ''; return `${dau('Cài đặt')}<div class="luoi"><div class="luoi hai-o"><section class="o"><div class="hang gian"><h2>Thông tin CLB</h2><div class="hang">${quyen('xem_tk') ? '' : bot}${laCN() ? '<button class="nut be" data-a="saoLuu">Sao lưu Excel</button>' : ''}${quyen('cai_dat') ? '<button class="nut be" data-a="suaCD">Sửa</button>' : ''}</div></div><dl><dt>Tên</dt><dd>${e(c.ten_clb)}</dd><dt>Khẩu hiệu</dt><dd>${e(c.khau_hieu)}</dd><dt>Lời mời ở form</dt><dd>${e(c.loi_moi)}</dd><dt>Phiên bản</dt><dd>${PHIEN_BAN}, cập nhật ${ngay(NGAY_PB)}</dd></dl></section>
  <section class="o ung-dung"><img src="icon-192.png" alt="" width="192" height="192"><div><h2>Ứng dụng trên điện thoại</h2><p class="mo">${laUD() ? 'Bạn đang dùng bản ứng dụng.' : 'Thêm ICC ra màn hình chính để mở nhanh, toàn màn hình như app.'} Dữ liệu tự cập nhật 5 phút một lần, lần gần nhất lúc ${gio(new Date(lucTai))}.</p></div>${laUD() ? '' : `<button class="nut chinh" data-a="themUD">${hinh('dt')}Thêm ra màn hình chính</button>${matchMedia('(pointer: fine)').matches ? '<button class="nut" data-a="qrUD">Mở trên điện thoại</button>' : ''}`}</section></div>
  ${quyen('xem_tk') ? `<section class="o"><div class="hang gian"><h2>Tài khoản Ban Chủ nhiệm</h2><div class="hang">${bot}${laCN() ? '<button class="nut" data-a="di" data-id="phan-quyen">Phân quyền</button><button class="nut chinh" data-a="themBCN">Cấp tài khoản</button>' : ''}</div></div><div class="cuon gon-m"><table><thead><tr><th>Họ tên</th><th>Tên đăng nhập</th><th>Email</th><th>Vai trò</th><th></th></tr></thead><tbody>${D.bcn.slice().sort((a, b) => soTen(a.ho_ten || a.email, b.ho_ten || b.email)).map(b => `<tr><td class="chinh-td">${e(b.ho_ten)}${b.id === toi.id ? ' ' + the('Bạn', 'x') : ''}${phu(b.ten_dang_nhap || emailThat(b), VAI[b.vai_tro], !b.hoat_dong && 'đã khóa', b.doi_mk && 'chưa đổi mật khẩu')}</td><td>${trongO(b.ten_dang_nhap)}</td><td>${trongO(emailThat(b))}</td><td>${VAI[b.vai_tro]}${b.hoat_dong ? '' : ' ' + the('Đã khóa', 's')}${b.doi_mk ? ' ' + the('Chưa đổi mật khẩu', 'v') : ''}</td><td>${laCN() ? bc(b.ho_ten, [['Sửa', 'suaBCN', ma(b.id)], b.id !== toi.id && ['Đặt lại mật khẩu', 'datLaiMK', ma(b.id)], b.id !== toi.id && ['Xóa', 'xoaBCN', ma(b.id), 1]]) : ''}</td></tr>`).join('')}</tbody></table></div></section>` : ''}
</div>`; };
const pBot = () => { if (quyen('bot')) setTimeout(taiZL); return `${dau('Bot Zalo', 'Bot nhắn tự động vào nhóm Zalo của Ban Chủ nhiệm')}${quyen('bot') ? `<section class="o" id="zalo">${theZL()}</section>` : '<p class="trong">Vai trò của bạn chưa được bật mục Bot Zalo.</p>'}`; };
/* Bot Zalo trong nhóm Ban Chủ nhiệm */
let ZL = null, dangTim = false;
const taiZL = () => api.goi('zalo_tt').then(z => { ZL = z; veZL(); }).catch(x => { const o = $('#zalo'); if (o) o.innerHTML = `<p class="loi">${e(dichLoi(x))}</p>`; });
// Sinh nhật trong khoảng từ a đến b ngày tính từ hôm nay. Sinh 29/2 thì năm thường tính 28/2
const dsSN = (a, b) => {
  const r = [], ds = hd().filter(t => t.ngay_sinh && !t.khong_chuc);
  for (let i = a; i <= b; i++) { const n = new Date(); n.setHours(0, 0, 0, 0); n.setDate(n.getDate() + i); const k = ymd(n).slice(5), nh = k === '02-28' && new Date(n.getFullYear(), 1, 29).getMonth() !== 1;
    ds.filter(t => t.ngay_sinh.slice(5) === k || (nh && t.ngay_sinh.slice(5) === '02-29')).sort((x, y) => soTen(x.ho_ten, y.ho_ten)).forEach(t => r.push({ t, n, i, nam: n.getFullYear(), th: D.thiep_sn.find(x => x.thanh_vien_id === t.id && x.nam === n.getFullYear()) })); }
  return r;
};
const VIEC_BOT = [['bat', 'Chúc sinh nhật', 'Gửi thiệp và nhờ người phụ trách chuyển sang cộng đồng'], ['bat_don', 'Đơn đăng ký mới', 'Báo trong vài phút, ban đêm thì để đến 7 giờ sáng'], ['bat_sk', 'Buổi sinh hoạt', 'Nhắc trước một ngày. Hết giờ 5 phút gửi tổng, có mặt, vắng có phép, không phép'], ['bat_chot', 'Tự chốt vắng khi hết giờ', 'Ai chưa điểm danh thì ghi vắng không phép, đồng thời đóng mã QR'], ['bat_viec', 'Công việc', 'Việc có hạn chưa xong: 3 ngày nhắc tên người phụ trách một lần, quá hạn vẫn nhắc'], ['bat_canh', 'Cảnh báo sớm', 'Buổi đã qua chưa điểm danh, buổi mai chưa có địa điểm, thành viên mới vắng 2 buổi, quỹ dưới mức'], ['bat_thang', 'Báo cáo tháng', 'Sáng ngày 1: thành viên, chuyên cần, thu chi, việc xong của tháng trước'], ['bat_tuan', 'Tổng kết thứ Hai', '8 giờ sáng: quỹ, lịch, việc, đơn, sinh nhật, người vắng nhiều'], ['bat_hoi', 'Hỏi nhanh trong nhóm', 'Nhắc tên bot kèm từ khóa như quỹ, lịch, đơn'], ['bat_ghi', 'Ghi qua bot', 'Cần bật Hỏi nhanh và liên kết Zalo. Ghi theo quyền của từng vai trò: xong việc, vắng có phép, đóng quỹ']];
const chonNguoi = (k, n, cn) => `<label class="nguoi-c"><span><b>${n}</b></span><select data-c="zlNguoi" data-k="${k}" ${cn ? '' : 'disabled'}><option value="">Chưa chọn ai</option>${D.bcn.filter(b => b.hoat_dong).map(b => `<option value="${b.id}" ${ZL[k] === b.id ? 'selected' : ''}>${e(b.ho_ten)}</option>`).join('')}</select></label>`;
const tenSN = t => t.ho_ten + (t.chi_hoi ? ` (${t.chi_hoi})` : '');
const theZL = () => {
  const z = ZL; if (!z) return '<p class="mo">Đang tải...</p>'; const cn = quyen('bot'), chay = VIEC_BOT.filter(x => z[x[0]]).length, tt = !z.co_bot ? the('Chưa kết nối', 'x') : !z.co_nhom ? the('Chưa có nhóm', 'v') : chay ? the('Đang chạy', 'l') : the('Đang tắt', 'x');
  if (!z.co_bot || !z.co_nhom) return `<div class="hang gian"><h2>Bot Zalo</h2>${tt}</div>${!z.co_bot ? `<p style="margin-top:8px">Bot nhắn vào nhóm Zalo của Ban Chủ nhiệm: sinh nhật, đơn mới, lịch sinh hoạt, tổng kết tuần. Cần làm một lần duy nhất:</p><ol class="buoc"><li>Mở <a href="https://bot.zaloplatforms.com" target="_blank" rel="noopener">bot.zaloplatforms.com</a>, đăng nhập Zalo và tạo một bot.</li><li>Chép mã bot (Bot Token), bấm nút bên dưới rồi dán vào.</li></ol>${cn ? '<button class="nut chinh" data-a="zlBot">Kết nối bot</button>' : '<p class="mo">Nhờ Chủ nhiệm kết nối.</p>'}`
    : `<p style="margin-top:8px">Đã kết nối <b>${e(z.ten_bot)}</b>. Giờ chọn nhóm nhận tin:</p><ol class="buoc"><li>Trong Zalo Bot Creator, mở bot, vào mục Mời Bot vào nhóm, gửi liên kết vào nhóm Ban Chủ nhiệm rồi để trưởng nhóm bấm xác nhận.</li><li>Bấm Tìm nhóm, web sẽ hiện một mã 6 số để nhắn trong nhóm.</li></ol>${cn ? '<div class="hang"><button class="nut chinh" data-a="zlNhom">Tìm nhóm</button><button class="nut" data-a="zlBot">Đổi bot</button></div>' : ''}`}`;
  return `<div class="hang gian"><h2>Bot Zalo</h2>${tt}</div><div class="zl-c"><div class="vung"><p class="mo">${e(z.ten_bot)}, ${e(z.nhom_ten)}. Tháng này đã gửi ${z.thang_nay} tin, gói miễn phí được 3.000.</p>
  <div class="cong-tac">${VIEC_BOT.map(([k, n, m]) => `<label><span><b>${n}</b><small>${m}</small>${k === 'bat_hoi' ? `<button type="button" class="lk" data-a="di" data-id="hoi-nhanh">${cn ? 'Thêm, sửa câu hỏi' : 'Xem câu hỏi'}</button>` : ''}</span><input type="checkbox" role="switch" data-c="zlBat" data-k="${k}" ${z[k] ? 'checked' : ''} ${cn ? '' : 'disabled'}></label>`).join('')}</div>
  <label class="nguoi-c"><span><b>Báo khi quỹ dưới</b><small class="mo nho" style="display:block">Để trống nếu không cần</small></span><input type="text" inputmode="numeric" data-c="zlMin" placeholder="Ví dụ 500.000" value="${z.quy_min != null ? Number(z.quy_min).toLocaleString('vi-VN') : ''}" ${cn ? '' : 'disabled'}></label><p class="mo nho" style="margin-top:12px">Đã liên kết Zalo: <b>${(z.lien_ket || []).length}/${D.bcn.filter(b => b.hoat_dong).length}</b> tài khoản${(z.lien_ket || []).length ? ` (${z.lien_ket.map(x => e(x.ho_ten)).join(', ')})` : ''}. Mỗi người tự liên kết ở trang Tài khoản, rồi mới ghi được qua bot.${cn && (z.lien_ket || []).length < D.bcn.filter(b => b.hoat_dong).length ? (z.lk_nhac ? ' Bot đang nhắc hôm nay lúc 9, 12, 15, 21 giờ.' : ' <button type="button" class="lk" data-a="zlLkNhac">Nhắc trong nhóm hôm nay</button>') : ''}</p><h3 style="margin-top:18px">Người chuyển tin sang cộng đồng</h3><p class="mo nho">Bot tự làm mọi bước còn lại, gọi tên người này trong nhóm và nhắc lại lúc 12 giờ, 19 giờ nếu chưa xong. Chuyển xong, người đó nhắc tên bot kèm chữ "xong".</p>${chonNguoi('nguoi_sn', 'Thiệp sinh nhật', cn)}${chonNguoi('nguoi_sk', 'Thông báo sinh hoạt', cn)}
  ${cn ? `<div class="hang"><button class="nut chinh" data-a="di" data-id="sinh-nhat">Thiệp sinh nhật</button><button class="nut" data-a="zlSua">Sửa lời chúc, giờ gửi</button><button class="nut" data-a="zlThu">Gửi thử</button>${bc('Zalo', [['Đổi nhóm', 'zlNhom'], ['Đổi bot', 'zlBot']])}</div>` : '<div class="hang"><button class="nut chinh" data-a="di" data-id="sinh-nhat">Thiệp sinh nhật</button></div>'}</div>
  <div class="vung"><h3>Lời chúc, gửi lúc ${p2(z.gio)}:00</h3><p class="mau-chuc">${e(z.mau.replaceAll('{ten}', 'Nguyễn Văn A (lớp)'))}</p><h3>Tin gần đây</h3><ul class="ds">${z.gan_day.map(g => { const ck = g.tv || cn; return `<li class="tin-b"><div><span>${e(g.loai)}${g.ten ? `: ${e(g.ten)}` : ''}</span><small class="${g.loi ? 'loi' : 'mo'}">${g.xong ? ngayGio(g.luc) : g.cho ? 'Đang chờ gửi' : 'Không gửi được'}${g.loi ? `. ${e(g.loi)}` : ''}</small></div><div class="hang">${ck ? `<button class="nut be" data-a="tinLai" data-id="${g.id}">${g.xong || !g.cho ? 'Gửi lại' : 'Gửi ngay'}</button>` : ''}${g.tv || (cn && g.cho) ? `<button class="nut be nguy" data-a="tinHuy" data-id="${g.id}">Hủy</button>` : ''}</div></li>`; }).join('') || '<li class="mo">Chưa có tin tự động nào.</li>'}</ul></div></div>`;
};
const veZL = () => { const o = $('#zalo'); if (o) o.innerHTML = theZL(); };
const suaZL = v => api.goi('zalo_luu', { p: v }).then(z => { ZL = z; });
const batNghe = () => api.goi('zalo_nghe', { p_goc: CH.SUPABASE_URL, p_khoa: CH.SUPABASE_KEY }).then(z => { ZL = z; if (z.kiem?.ok === false) throw new Error('Zalo chưa gọi được về web: ' + (z.kiem.hint || z.kiem.outcome || '')); });
const timNhom = () => {
  const ma6 = String(100000 + crypto.getRandomValues(new Uint32Array(1))[0] % 900000); dangTim = true;
  const d = hop({ ten: 'Tìm nhóm Zalo', lop: 'hep', dong: () => { dangTim = false; }, than: `<p>Vào nhóm Zalo của Ban Chủ nhiệm, gõ <b>@</b>, chọn tên bot <b>${e(ZL.ten_bot)}</b> rồi nhắn mã này:</p><p class="ma-6">${ma6}</p><p class="mo" id="zl-tt" role="status">Đang chờ tin trong nhóm...</p>`, chan: `<button class="nut" data-dong>Hủy</button>` });
  (async () => {
    const o = $('#zl-tt', d), het = Date.now() + 29e4;
    try {
      await batNghe(); let z = await api.goi('zalo_tim_nhom', { p_ma: ma6 });
      while (dangTim && d.isConnected && z.dang_cho && !THU && Date.now() < het) { await new Promise(ok => setTimeout(ok, 3000)); z = await api.goi('zalo_tt'); }
      if (!d.isConnected) return;
      if (z.co_nhom && !z.dang_cho) { ZL = z; d.close(); veZL(); bao('Đã kết nối ' + z.nhom_ten + '. Bấm Gửi thử để kiểm tra.'); } else o.textContent = 'Chưa thấy tin nào. Kiểm tra bot đã ở trong nhóm chưa, rồi đóng hộp này và bấm Tìm nhóm lại.';
    } catch (x) { o.className = 'loi'; o.textContent = dichLoi(x); }
  })();
};

/* Thiệp sinh nhật */
const thiep = async t => {
  const [canh, ...logo] = await Promise.all([napAnh('canh-ngay-doc.webp'), napAnh('logo-truong.webp?v=2'), napAnh('logo-hoi.webp?v=2'), napAnh('logo-clb-tron.webp'), napChu('生日快乐' + SLOGAN)]);
  const chu = '"Be Vietnam Pro",sans-serif', rc = '"Roboto Condensed","Be Vietnam Pro",sans-serif', han = '"Ma Shan Zheng","Kaiti SC",KaiTi,serif';
  const ph = await Promise.all([['400 60px "Ma Shan Zheng"', '生日快乐共同'], ['700 60px ' + chu, 'Đặng ệ'], ['500 30px ' + chu, 'Đặng ệ'], ['600 30px ' + rc, 'HỘI ĐẠI'], ['700 40px ' + rc, 'CÂU LẠC BỘ']].map(([f, c]) => document.fonts.load(f, c).catch(() => [])));
  const W = 1080, H = 1350, k = document.createElement('canvas'); k.width = W; k.height = H; const g = k.getContext('2d'); g.textAlign = 'center';
  const vua = (c, y, co, dam, f, rong) => { g.font = `${dam} ${co}px ${f}`; const w = g.measureText(c).width; if (w > rong) g.font = `${dam} ${Math.floor(co * rong / w * 10) / 10}px ${f}`; g.fillText(c, W / 2, y); };
  const ch = H * canh.width / W; g.drawImage(canh, 0, (canh.height - ch) * .62, canh.width, ch, 0, 0, W, H);
  const m = g.createLinearGradient(0, 0, 0, H); [[0, .9], [.17, .74], [.33, .08], [.5, .1], [.62, .5], [1, .94]].forEach(([v, a]) => m.addColorStop(v, `rgba(66,7,13,${a})`)); g.fillStyle = m; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff6ea'; vua('HỘI SINH VIÊN VIỆT NAM ĐẠI HỌC THÁI NGUYÊN', 66, 33, 600, rc, 980); vua('BAN CHẤP HÀNH HỘI SINH VIÊN TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN VÀ TRUYỀN THÔNG', 108, 30, 600, rc, 980); vua('CÂU LẠC BỘ TIẾNG TRUNG', 162, 44, 700, rc, 980);
  logo.slice(0, 3).forEach((l, i) => { const x = W / 2 + (i - 1) * 156; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, 252, 58, 0, 7); g.fill(); g.drawImage(l, x - 58, 194, 116, 116); });
  // Tấm thiệp kem: chữ Hán, tên, lời chúc
  g.shadowColor = 'rgba(40,4,8,.45)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = '#fdf3e3'; g.beginPath(); g.roundRect(70, 668, W - 140, 560, 56); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = '#dcae72'; g.lineWidth = 3; g.beginPath(); g.roundRect(90, 688, W - 180, 520, 42); g.stroke();
  g.fillStyle = '#a5121c'; vua('生日快乐', 828, 134, 400, han, 800); g.fillStyle = '#7a4a45'; vua('Chúc mừng sinh nhật', 892, 36, 500, chu, 800);
  g.fillStyle = '#3d090d'; vua(t.ho_ten, 984, 76, 700, chu, 800); if (t.chi_hoi) { g.fillStyle = '#7a4a45'; vua(t.chi_hoi, 1036, 34, 500, chu, 800); }
  g.fillStyle = '#4a1a1c'; vua('Chúc bạn tuổi mới thật nhiều sức khỏe,', 1108, 35, 500, chu, 840); vua('học tốt và luôn vui vẻ!', 1156, 35, 500, chu, 840);
  g.fillStyle = '#ffdcae'; vua(SLOGAN, 1304, 48, 400, '"Be Vietnam Pro",' + han, 960);
  k.du = ph[0].length > 0 && ph[1].length > 0; return k;
};
const raTep = (k, loai = 'image/jpeg') => new Promise((ok, hong) => k.toBlob(b => b ? ok(b) : hong(new Error('Chưa tạo được thiệp. Thử lại.')), loai, .9));
// Vẽ sẵn thiệp 14 ngày tới và cất lên kho, để bot có ảnh gửi lúc sáng sớm khi không ai mở web
const catThiep = async (x, tep) => {
  const ten = crypto.randomUUID() + '.jpg', { error } = await sb.storage.from('thiep').upload(ten, tep, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (error) throw error;
  const anh = `${CH.SUPABASE_URL}/storage/v1/object/public/thiep/${ten}`; await api.goi('thiep_luu', { p_tv: x.t.id, p_nam: x.nam, p_anh: anh });
  const c = D.thiep_sn.find(y => y.thanh_vien_id === x.t.id && y.nam === x.nam); c ? Object.assign(c, { anh, ten: x.t.ho_ten }) : D.thiep_sn.push({ id: ten, thanh_vien_id: x.t.id, nam: x.nam, anh, ten: x.t.ho_ten });
};
// Gửi thiệp kèm lời chúc vào nhóm BCN; chưa có ảnh trên kho thì vẽ và cất trước
const guiNhom = async (v, tep) => {
  const c = D.thiep_sn.find(y => y.thanh_vien_id === v.t.id && y.nam === v.nam);
  if (!THU && !(c?.anh && c.ten === v.t.ho_ten)) await catThiep(v, tep || await raTep(await thiep(v.t)));
  const r = await api.goi('thiep_ve_nhom', { p_tv: v.t.id, p_nam: v.nam }); if (r !== 'ok') throw new Error(r);
};
const tinLai = x => lam(async () => {
  const g = ZL.gan_day.find(y => y.id === +x.id); if (!g) return;
  if (g.tv) { const t = D.thanh_vien.find(y => y.id === g.tv && !y.deleted_at); if (!t) throw new Error('Thành viên này không còn trong danh sách'); await guiNhom({ t, nam: g.nam }); }
  else { const r = await api.goi('zalo_tin_lai', { p_id: g.id }); if (r !== 'ok') throw new Error(r); }
}, 'Đã gửi vào nhóm BCN');
const tinHuy = async x => {
  const g = ZL.gan_day.find(y => y.id === +x.id); if (!g) return;
  const con = g.tv && dsSN(0, 30).some(y => y.t.id === g.tv);
  if (!await hoi('Hủy tin này', g.tv ? `${con ? `Đưa ${g.ten} về trang Sinh nhật để chờ gửi?` : `Bỏ tin của ${g.ten} khỏi danh sách? Sinh nhật đã qua nên không vào mục chờ gửi nữa.`}${g.xong ? ' Tin đã nằm trong nhóm Zalo thì web không rút lại được, cần thì anh chị xóa trong Zalo.' : ''}` : 'Bot sẽ không gửi tin này nữa.', 'Hủy tin', 1)) return;
  await lam(async () => { const r = await api.goi('zalo_tin_huy', { p_id: g.id }); if (r.tv) await taiLai('thiep_sn'); }, con ? 'Đã đưa về danh sách chờ gửi ở trang Sinh nhật' : 'Đã hủy');
};
let dangVeThiep = false;
const veThiepTruoc = async () => {
  if (THU || !toi || toi.doi_mk || dangVeThiep) return; dangVeThiep = true;
  try {
    for (const x of dsSN(0, 14).filter(x => !(x.th?.anh && x.th.ten === x.t.ho_ten))) {
      const k = await thiep(x.t); if (!k.du) break;
      await catThiep(x, await raTep(k));
    }
  } catch (x) { console.warn('Chưa vẽ sẵn được thiệp:', x?.message); } finally { dangVeThiep = false; }
};
const loiChuc = t => (ZL?.mau || `🎂 生日快乐! Chúc mừng sinh nhật {ten}!\nCLB Tiếng Trung ICTU chúc bạn tuổi mới thật nhiều sức khỏe, học tốt và luôn vui vẻ 🎉\n${SLOGAN}`).replaceAll('{ten}', tenSN(t));
const daChuc = x => x.th?.gui_boi ? `<p class="da-chuc">${hinh('xong')}${e(x.th.gui_boi)} đã gửi lúc ${ngayGio(x.th.gui_luc)}</p>` : '';
const oSN = x => {
  const { t, th } = x, tt = th?.gui_boi ? ['l', 'Đã chúc'] : x.i === 0 ? ['s', 'Hôm nay'] : x.i < 0 || th?.cho_gui ? ['v', 'Chờ gửi'] : ['x', x.i === 1 ? 'Ngày mai' : `Còn ${x.i} ngày`], d = `data-id="${t.id}" data-n="${x.i}"`;
  return `<li class="bc"><button class="o-sn" data-a="baCham" aria-haspopup="menu" aria-expanded="false" aria-label="${e(t.ho_ten)}, ${ngay(ymd(x.n)).slice(0, 5)}, ${tt[1]}"><span class="lich"><small>Th ${x.n.getMonth() + 1}</small><b>${x.n.getDate()}</b></span><b class="ten">${e(t.ho_ten)}</b><span class="mo nho">${e(t.chi_hoi || '')}</span>${the(tt[1], tt[0])}</button><template><button role="menuitem" data-a="moThiep" ${d}>Xem thiệp</button><button role="menuitem" data-a="snNhom" ${d}>Gửi vào nhóm BCN</button><button role="menuitem" data-a="snLoi" ${d}>Chép lời chúc</button>${th?.gui_boi ? `<button role="menuitem" data-a="snCho" ${d}>Đưa về chờ gửi</button>` : `<button role="menuitem" data-a="snXong" ${d}>Đã gửi sang cộng đồng</button>`}</template></li>`;
};
const luoiSN = a => `<ul class="luoi-sn vung">${a.map(oSN).join('')}</ul>`;
const timSN = x => dsSN(+x.n, +x.n).find(y => y.t.id === x.id);
const ghiChuc = async v => { const r = await api.goi('thiep_gui', { p_tv: v.t.id, p_nam: v.nam }), c = D.thiep_sn.find(y => y.thanh_vien_id === v.t.id && y.nam === v.nam); c ? Object.assign(c, r) : D.thiep_sn.push(r); return r; };
const snNhom = x => { const v = timSN(x); if (v) lam(() => guiNhom(v), `Đã gửi thiệp của ${v.t.ho_ten} vào nhóm BCN`); };
const snLoi = x => { const v = timSN(x); if (v) chep(loiChuc(v.t)); };
const snXong = x => { const v = timSN(x); if (v) lam(async () => { const r = await ghiChuc(v); if (!r.moi) throw new Error(`${r.gui_boi} đã gửi trước rồi`); }, `Đã ghi nhận bạn chúc ${v.t.ho_ten}`); };
const snCho = x => { const v = timSN(x); if (v) lam(async () => { await api.goi('thiep_cho', { p_tv: v.t.id, p_nam: v.nam }); await taiLai('thiep_sn'); }, `Đã đưa ${v.t.ho_ten} về chờ gửi`); };
const pSinhNhat = () => {
  const nayD = dsSN(0, 0), toiD = dsSN(1, 30); if (!ZL) setTimeout(() => api.goi('zalo_tt').then(z => { ZL = z; }).catch(() => {}));
  return `${dau('Sinh nhật', 'Bấm vào một ô để xem thiệp, gửi vào nhóm BCN hoặc đánh dấu đã chúc.')}
  <section class="o"><h2>Hôm nay, ${ngay(nay())}</h2>${nayD.length ? luoiSN(nayD) : `<p class="mo">Hôm nay không có ai sinh nhật.${toiD[0] ? ` Gần nhất là ${e(toiD[0].t.ho_ten)}, ngày ${ngay(ymd(toiD[0].n)).slice(0, 5)}.` : ''}</p>`}</section>
  <section class="o" style="margin-top:16px"><h2>30 ngày tới</h2>${toiD.length ? luoiSN(toiD) : '<p class="mo">Không có ai.</p>'}</section>`;
};
const moThiep = x => {
  const v = dsSN(+x.n, +x.n).find(y => y.t.id === x.id); if (!v) return; const { t } = v, ten = `thiep-sinh-nhat-${khongDau(t.ho_ten).replace(/\s+/g, '-')}.jpg`; let tep = null, khung = null;
  const chiaDc = coChuot.matches ? false : navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] });
  const d = hop({ ten: 'Thiệp sinh nhật', lop: 'thiep', than: `<div class="khung-thiep"><p class="mo">Đang vẽ thiệp...</p></div><div class="nut-thiep"><h2>${e(t.ho_ten)}</h2><p class="mo">${[t.chi_hoi, ngay(ymd(v.n)).slice(0, 5)].filter(Boolean).map(e).join(', ')}</p><div id="da-chuc">${daChuc(v)}</div>
    <button class="nut chinh" data-t="nhom" disabled>${hinh('di')}Gửi vào nhóm BCN</button><button class="nut" data-t="gui" disabled>${chiaDc ? 'Gửi sang cộng đồng' : 'Chép thiệp để dán vào Zalo'}</button><button class="nut" data-t="loi">Chép lời chúc</button><button class="nut" data-t="tai" disabled>Tải thiệp về</button>
    <button class="nut" data-t="xong" ${v.th?.gui_boi ? 'hidden' : ''}>${hinh('xong')}Đã gửi sang cộng đồng</button><p class="mo nho">Bot gửi thiệp kèm lời chúc vào nhóm BCN. Trong Zalo, nhấn giữ thiệp rồi chọn Chuyển tiếp sang cộng đồng CLB. Chuyển xong bấm Đã gửi để người khác không gửi trùng.</p></div>` });
  thiep(t).then(async k => { khung = k; tep = new File([await raTep(k)], ten, { type: 'image/jpeg' }); const o = $('.khung-thiep', d); if (!o) return; o.replaceChildren(k); k.setAttribute('role', 'img'); k.setAttribute('aria-label', 'Thiệp chúc mừng sinh nhật ' + t.ho_ten); d.querySelectorAll('[data-t]:disabled').forEach(b => { b.disabled = false; }); }).catch(y => { const o = $('.khung-thiep', d); if (o) o.innerHTML = `<p class="loi">${e(dichLoi(y))}</p>`; });
  const xong = async () => { const r = await ghiChuc(v); bao(r.moi ? 'Đã ghi nhận, cảm ơn bạn' : `${r.gui_boi} đã gửi trước rồi`); if (d.isConnected) d.close(); ve(); };
  d.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-t]'), k = b?.dataset.t; if (!b) return;
    try {
      if (k === 'nhom') {
        b.disabled = true; try { await guiNhom(v, tep); } finally { b.disabled = false; } return void bao('Đã gửi thiệp và lời chúc vào nhóm BCN');
      }
      if (k === 'loi') return void chep(loiChuc(t)); if (k === 'tai') { luuTep(tep, ten); return void bao('Đã tải thiệp về máy'); } if (k === 'xong') { b.disabled = true; return void await xong(); }
      if (chiaDc) { navigator.clipboard?.writeText(loiChuc(t)).catch(() => {}); await navigator.share({ files: [tep], text: loiChuc(t) }); if (!v.th?.gui_boi && await hoi('Đã gửi sang cộng đồng chưa?', `Ghi nhận bạn đã chúc ${t.ho_ten}? Bot sẽ báo trong nhóm Ban Chủ nhiệm.`, 'Đã gửi')) await xong(); }
      else { if (!window.ClipboardItem) throw new Error('Trình duyệt này chưa chép được ảnh. Bấm Tải thiệp về rồi gửi.'); await navigator.clipboard.write([new ClipboardItem({ 'image/png': raTep(khung, 'image/png') })]); bao('Đã chép thiệp. Mở Zalo, bấm Ctrl V rồi gửi.'); }
    } catch (y) { b.disabled = false; if (y.name !== 'AbortError') bao(y.name === 'NotAllowedError' ? 'Trình duyệt chặn thao tác này. Bấm Tải thiệp về rồi gửi.' : dichLoi(y), 1); }
  });
};
/* Câu hỏi nhanh trong nhóm */
let HQ = null;
const NHOM_SL = [
  ['Điểm danh buổi gần nhất', [['điểm danh', 'Số lượng', 'Đếm số có mặt, có phép, không phép, chưa điểm danh'], ['có mặt', 'Có mặt', 'Tên người có mặt'], ['vắng mặt', 'Vắng mặt', 'Tên người vắng, tách có phép và không phép'], ['có phép', 'Vắng có phép', 'Tên người vắng có phép'], ['không phép', 'Vắng không phép', 'Tên người vắng không phép'], ['chưa điểm danh', 'Chưa điểm danh', 'Tên người chưa được ghi nhận']]],
  ['Chuyên cần', [['chuyên cần', 'Tỷ lệ có mặt', 'Tỷ lệ trung bình và 6 buổi gần nhất'], ['vắng', 'Vắng 3 buổi liên tiếp', 'Tên và số buổi vắng liên tiếp']]],
  ['Thành viên', [['thành viên', 'Thống kê', 'Tổng số, mới tháng này, theo ban, theo khoa'], ['các ban', 'Các ban', 'Số người và trưởng ban'], ['ban chủ nhiệm', 'Ban Chủ nhiệm', 'Tên và chức vụ'], ['tìm', 'Tra một người', 'Người hỏi nhắn kèm tên. Bot báo lớp, ban, điểm danh, quỹ']]],
  ['Quỹ', [['quỹ', 'Số dư', 'Số dư và tiến độ các đợt thu'], ['quỹ từng quý', 'Từng quý', 'Mỗi quý còn bao nhiêu'], ['chưa đóng quỹ', 'Chưa đóng', 'Tên người chưa đóng từng đợt'], ['thu chi', 'Thu chi tháng này', 'Tổng thu, tổng chi và 5 khoản gần nhất']]],
  ['Lịch và việc', [['lịch', 'Lịch 14 ngày', 'Các buổi sắp tới'], ['buổi tới', 'Buổi kế tiếp', 'Giờ, địa điểm, nội dung'], ['việc', 'Việc gấp', 'Quá hạn và đến hạn trong 7 ngày'], ['việc chưa xong', 'Việc chưa xong', 'Mọi việc còn mở, người phụ trách']]],
  ['Tuyển và sinh nhật', [['đơn', 'Đơn chờ duyệt', 'Tên người đang chờ'], ['đăng ký', 'Link đăng ký', 'Đang mở hay đóng, đường dẫn'], ['sinh nhật hôm nay', 'Sinh nhật hôm nay', ''], ['sinh nhật', 'Sinh nhật 14 ngày', ''], ['sinh nhật tháng', 'Sinh nhật tháng này', '']]],
  ['Chung', [['tổng kết', 'Tổng kết nhanh', 'Mọi số chính trong một tin'], ['web', 'Đường dẫn web', '']]]];
const SO_LIEU = new Map(NHOM_SL.flatMap(([n, a]) => a.map(([k, t]) => [k, t])));
const chuBot = t => e(t).replace(/\{\/?(red|orange|yellow|green|big|underline)\}/g, '').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const pHoi = () => {
  setTimeout(() => api.goi('zalo_hoi_ds').then(r => { HQ = r; const o = $('#ds-hoi'); if (o) o.innerHTML = dsHoi(); }).catch(x => { const o = $('#ds-hoi'); if (o) o.innerHTML = `<p class="loi">${e(dichLoi(x))}</p>`; }));
  return `${dau('Câu hỏi nhanh', 'Trong nhóm BCN, nhắc tên bot kèm một từ khóa thì bot trả lời theo danh sách này.', quyen('bot') ? '<button class="nut chinh" data-a="themHoi">Thêm câu hỏi</button>' : '')}
  <section class="o"><h2>Thử hỏi bot</h2><p class="mo nho" style="margin:2px 0 10px">Xem trước câu trả lời, không gửi vào nhóm.</p><form class="thu-hoi" id="thu-hoi"><input type="text" name="q" maxlength="300" placeholder="VD: quỹ còn bao nhiêu" aria-label="Câu hỏi thử" autocomplete="off"><button class="nut chinh">Hỏi thử</button></form><div id="tra-thu" role="status"></div></section>
  <section class="o" style="margin-top:16px"><h2>Danh sách câu hỏi</h2><div id="ds-hoi">${dsHoi()}</div></section>`;
};
const dsHoi = () => !HQ ? '<p class="mo">Đang tải...</p>' : `<ul class="ds">${HQ.map(h => { const [k, ...khac] = h.tu_khoa.split(/[,;\n]/).map(x => x.trim()).filter(Boolean); return `<li class="${h.bat ? '' : 'tat'}"><div class="cau"><b>${e(k)}</b>${khac.length ? `<span class="mo nho"> hoặc ${khac.map(e).join(', ')}</span>` : ''}${h.mo_ta ? `<div class="nho mo">${e(h.mo_ta)}</div>` : ''}<p>${chuBot(h.tra_loi).replace(/\{([^{}]+)\}/g, (m, k) => SO_LIEU.has(k) ? `<span class="the x">${SO_LIEU.get(k)}</span>` : m)}</p></div>${quyen('bot') ? `<div class="hang cong-tac" style="flex-wrap:nowrap"><input type="checkbox" role="switch" data-c="batHoi" data-id="${h.id}" ${h.bat ? 'checked' : ''} aria-label="Bật câu ${e(k)}">${bc('câu ' + k, [['Sửa', 'suaHoi', `data-id="${h.id}"`], ['Xóa', 'xoaHoi', `data-id="${h.id}"`, 1]])}</div>` : h.bat ? '' : the('Đang tắt', 'x')}</li>`; }).join('') || '<li class="mo">Chưa có câu hỏi nào.</li>'}</ul>`;
const suaHoi = h => {
  const d = bieu({ ten: h ? 'Sửa câu hỏi' : 'Thêm câu hỏi', gt: h || {}, lop: 'soan-hoi', truong: [{ k: 'tu_khoa', n: 'Từ khóa', bb: 1, ca: 1, goi: 'VD: nội quy, quy định', tt: 'maxlength="200"', gy: 'Nhiều từ cách nhau bằng dấu phẩy. Không cần phân biệt dấu và chữ hoa.' }, { k: 'mo_ta', n: 'Mô tả ngắn', ca: 1, goi: 'VD: nội quy buổi sinh hoạt', tt: 'maxlength="100"', gy: 'Hiện trong danh sách hướng dẫn khi có người hỏi sai từ khóa' }, { k: 'tra_loi', n: 'Bot trả lời', l: 'dai', bb: 1, ca: 1, tt: 'maxlength="1500" rows="5"', gy: 'Bấm một mục để chèn vào chỗ con trỏ, bot tự điền số mới nhất lúc có người hỏi. Chữ nằm giữa hai cặp ** sẽ in đậm.' }], luu: async v => { HQ = await api.goi('zalo_hoi_luu', { p: { ...v, ...(h ? { id: h.id } : {}) } }); bao('Đã lưu. Bot dùng ngay câu trả lời mới.'); } });
  const o = $('[name=tra_loi]', d); o.insertAdjacentHTML('afterend', `<span class="chen"><b>Chèn số liệu tự động</b>${NHOM_SL.map(([n, a]) => `<span class="chen-n"><i>${n}</i><span>${a.map(([k, t, m]) => `<button type="button" data-chen="{${k}}" title="${e(m || t)}">${t}</button>`).join('')}</span></span>`).join('')}</span>`);
  d.addEventListener('click', ev => { const b = ev.target.closest('[data-chen]'); if (!b) return; ev.preventDefault(); o.setRangeText(b.dataset.chen, o.selectionStart, o.selectionEnd, 'end'); o.dispatchEvent(new Event('input', { bubbles: true })); o.focus(); });
};
document.addEventListener('submit', async ev => {
  if (ev.target.id !== 'thu-hoi') return; ev.preventDefault(); const q = ev.target.q.value.trim(), o = $('#tra-thu'); if (!q) return ev.target.q.focus(); o.innerHTML = '<p class="mo">Đang hỏi...</p>';
  try { o.innerHTML = `<p class="mau-chuc">${chuBot(await api.goi('zalo_hoi_thu', { p: q }))}</p>`; } catch (x) { o.innerHTML = `<p class="loi">${e(dichLoi(x))}</p>`; }
});
const emailThat = b => /\.invalid$/.test(b.email) ? '' : b.email;
const dangNhapBang = b => [b.ten_dang_nhap, emailThat(b)].filter(Boolean).join(' hoặc ');
const tinTK = (b, mk) => `Tài khoản web CLB của ${b.ho_ten}\nĐịa chỉ: ${goc()}\nĐăng nhập bằng: ${dangNhapBang(b)}\nMật khẩu tạm: ${mk}\nLần đầu đăng nhập, web sẽ yêu cầu đổi mật khẩu. Mật khẩu tạm dùng được trong 7 ngày.`;
const baoTK = (ten, b, mk) => { const d = hop({ ten, lop: 'hep', than: `<dl><dt>Họ tên</dt><dd>${e(b.ho_ten)}</dd><dt>Đăng nhập bằng</dt><dd><b>${e(dangNhapBang(b))}</b></dd><dt>Mật khẩu tạm</dt><dd><b class="mk-tam">${e(mk)}</b></dd></dl><p class="tin v" style="margin-top:16px">Nhắn người này đăng nhập và đổi mật khẩu sớm. Trước khi đổi, tài khoản chưa xem được dữ liệu nào. Sau 7 ngày mật khẩu tạm hết hạn.</p>`, chan: '<button class="nut chinh" data-chep>Chép tin gửi người này</button>' }); $('[data-chep]', d).onclick = () => chep(tinTK(b, mk)); };
const TEN_DN = { k: 'ten_dang_nhap', n: 'Tên đăng nhập', ca: 1, goi: 'VD: duchieu', tt: 'pattern="[a-z0-9._]{3,30}" maxlength="30" autocapitalize="none" title="3 đến 30 ký tự: chữ thường không dấu, số, dấu chấm, gạch dưới"' };
const QUYEN_TK = [{ k: 'vai_tro', n: 'Vai trò', l: 'chon', ca: 1, md: 'uy_vien', ds: Object.entries(VAI), gy: 'Quyền đi theo vai trò, bấm Phân quyền để chỉnh' }];
const suaBCN = b => b ? bieu({ ten: 'Sửa tài khoản', lop: 'hep', gt: b, dau: `<p class="mo" style="margin-bottom:14px">Email: ${e(emailThat(b) || 'Chưa có')}</p>`, truong: [{ k: 'ho_ten', n: 'Họ tên', bb: 1, ca: 1 }, { ...TEN_DN, bb: !emailThat(b) }, ...QUYEN_TK, { k: 'hoat_dong', n: 'Đang hoạt động', l: 'tich', ca: 1, gy: 'Bỏ chọn để khóa quyền truy cập ngay' }], luu: async v => { thayDong('bcn', await api.sua('bcn', b.id, v)); toi = D.bcn.find(x => x.id === toi.id) || toi; bao('Đã lưu'); } })
  : bieu({ ten: 'Cấp tài khoản', lop: 'hep', nut: 'Cấp tài khoản', dau: '<p class="tin" style="margin-bottom:14px">Điền tên đăng nhập, email, hoặc cả hai. Web tự tạo mật khẩu tạm riêng cho từng người.</p>', truong: [{ k: 'ho_ten', n: 'Họ tên', bb: 1, ca: 1 }, TEN_DN, { k: 'email', n: 'Email', l: 'email', ca: 1, gy: 'Có email thì người này tự lấy lại được mật khẩu' }, ...QUYEN_TK], luu: async v => { if (!v.ten_dang_nhap && !v.email) throw new Error('Nhập tên đăng nhập hoặc email.'); const x = await api.tk('tao', v); thayDong('bcn', x.dong); setTimeout(() => baoTK('Đã cấp tài khoản', x.dong, x.mat_khau), 60); } });

/* Thông tin tài khoản của người đang đăng nhập */
/* Liên kết Zalo: bot biết ai đang nhắn để ghi đúng quyền */
let LK = null, lkHen = 0;
const veLK = () => {
  const o = $('#lk-zalo'); if (!o || !LK) return; const s = LK;
  o.innerHTML = `<h2>Liên kết Zalo</h2>${s.lk ? `<p style="margin-top:8px">Đã liên kết với Zalo <b>${e(s.lk.ten || '')}</b> từ ${ngay(s.lk.luc.slice(0, 10))}.</p><p class="mo nho">Trong nhóm Ban Chủ nhiệm, bạn ghi được việc xong, vắng có phép, đóng quỹ qua bot, theo đúng quyền của tài khoản này.</p><div class="hang"><button class="nut nguy" data-a="lkBo">Bỏ liên kết</button></div>`
    : s.ma ? `<p style="margin-top:8px">Trong nhóm Zalo Ban Chủ nhiệm, gõ <b>@</b>, chọn <b>${e(s.ten_bot || 'bot CLB')}</b> rồi nhắn:</p><p class="ma-lk">liên kết <b>${e(s.ma)}</b></p><p class="mo nho" role="status">Mã dùng trong 10 phút. Trang tự cập nhật khi xong.</p>${s.co_nhom ? '' : '<p class="tin v">Bot chưa bật Hỏi nhanh trong nhóm. Nhờ Chủ nhiệm bật ở Cài đặt, Bot Zalo.</p>'}<div class="hang"><button class="nut" data-a="lkMa">Lấy mã khác</button></div>`
    : `<p class="mo" style="margin-top:8px">Liên kết một lần để ghi việc xong, vắng có phép, đóng quỹ bằng cách nhắn bot trong nhóm Zalo Ban Chủ nhiệm.</p><div class="hang"><button class="nut chinh" data-a="lkMa">Liên kết Zalo</button></div>`}`;
};
const taiLK = () => api.goi('zalo_lk_tt').then(z => { LK = z; veLK(); if (z.ma && !z.lk) choLK(); }).catch(x => { const o = $('#lk-zalo'); if (o) o.innerHTML = `<h2>Liên kết Zalo</h2><p class="loi">${e(dichLoi(x))}</p>`; });
const choLK = () => {
  clearTimeout(lkHen); const het = Date.now() + 6e5;
  const vong = async () => { if (!$('#lk-zalo') || !LK?.ma || Date.now() > het) return; try { const z = await api.goi('zalo_lk_tt'); if (z.lk) { LK = z; veLK(); bao('Đã liên kết Zalo'); return; } } catch { } lkHen = setTimeout(vong, 3000); };
  lkHen = setTimeout(vong, 3000);
};

const pTaiKhoan = () => { setTimeout(taiLK); return `${dau('Tài khoản của bạn')}<div class="luoi l22"><section class="o"><div class="nguoi to">${mat(toi.ho_ten || toi.email)}<div><h2>${e(toi.ho_ten)}</h2><span class="mo">${VAI[toi.vai_tro]}</span></div></div><dl style="margin-top:18px"><dt>Tên đăng nhập</dt><dd>${trongO(toi.ten_dang_nhap)}</dd><dt>Email</dt><dd>${trongO(emailThat(toi))}</dd><dt>Quản lý quỹ</dt><dd>${quyenQuy() ? 'Có' : 'Không'}</dd></dl><p class="mo nho" style="margin-top:14px">${laCN() ? 'Đổi tên đăng nhập hoặc quyền ở Cài đặt.' : 'Cần đổi tên đăng nhập hoặc quyền, nhờ Chủ nhiệm.'}</p></section>
  <section class="o" id="lk-zalo"><h2>Liên kết Zalo</h2><p class="mo">Đang tải...</p></section>
  <section class="o"><h2>Đổi họ tên</h2><form class="bieu" data-tk="ten"><label class="ca">Họ tên<input name="ten" required minlength="2" maxlength="80" value="${e(toi.ho_ten)}" autocomplete="name"></label><p class="loi an ca" role="alert"></p><div class="ca"><button class="nut chinh" type="submit">Lưu họ tên</button></div></form></section>
  <section class="o"><h2>Đổi mật khẩu</h2><form class="bieu" data-tk="mk">${oMK('cu', 'Mật khẩu hiện tại', 'current-password')}${oMK('a', 'Mật khẩu mới', 'new-password')}${dsQT}${oMK('b', 'Nhập lại mật khẩu mới', 'new-password')}<p class="loi an ca" role="alert"></p><div class="ca"><button class="nut chinh" type="submit">Đổi mật khẩu</button></div></form></section></div>`; };
// Quy tắc mật khẩu: ít nhất 6 ký tự, có chữ hoa, chữ thường và ký tự đặc biệt (máy chủ kiểm tra lại)
const QT_MK = [['Ít nhất 6 ký tự', t => t.length >= 6], ['Có chữ in hoa', t => /\p{Lu}/u.test(t)], ['Có chữ thường', t => /\p{Ll}/u.test(t)], ['Có ký tự đặc biệt, ví dụ @ # ! ?', t => /[^\p{L}\p{N}\s]/u.test(t)]];
const kiemMK = t => { const x = QT_MK.filter(q => !q[1](t)); if (x.length) throw new Error('Mật khẩu mới chưa đạt: ' + x.map(q => q[0].toLowerCase()).join('; ') + '.'); };
const dsQT = '<ul class="qt ca" aria-label="Yêu cầu mật khẩu">' + QT_MK.map(q => `<li>${q[0]}</li>`).join('') + '</ul>';
document.addEventListener('input', ev => { if (ev.target.name !== 'a') return; const u = ev.target.closest('form')?.querySelector('.qt'); if (u) QT_MK.forEach((q, i) => u.children[i].classList.toggle('dat', q[1](ev.target.value))); });
const oMK = (k, n, ac, gy = '') => `<label class="ca">${n}<input name="${k}" type="password" required autocomplete="${ac}" ${ac === 'new-password' ? 'minlength="6" maxlength="72"' : ''}>${gy ? `<small>${gy}</small>` : ''}</label>`;
const datMK = async f => {
  const g = k => f.elements[k]?.value || ''; if (g('a') !== g('b')) throw new Error('Hai mật khẩu mới chưa giống nhau.'); kiemMK(g('a'));
  await api.tk('doi-mat-khau', { cu: g('cu'), moi: g('a') });
  kq(await sb.auth.signInWithPassword({ email: toi.email, password: g('a') }));
};
document.addEventListener('submit', async ev => {
  const f = ev.target.closest('[data-tk]'); if (!f) return; ev.preventDefault();
  const b = $('button[type=submit]', f), l = $('.loi', f); b.disabled = true; l.classList.add('an');
  try { if (f.dataset.tk === 'ten') { toi = await api.goi('sua_ten_toi', { p_ten: f.elements.ten.value.trim() }); thayDong('bcn', toi); bao('Đã lưu họ tên'); } else { await datMK(f); bao('Đã đổi mật khẩu'); } ve(); }
  catch (x) { l.textContent = dichLoi(x); l.classList.remove('an'); b.disabled = false; }
});
// Lần đầu đăng nhập bằng mật khẩu tạm
const trangDoiMK = () => {
  chiaDoi(`<p class="muc">Lần đầu đăng nhập</p><h2>Đặt mật khẩu của bạn</h2><p class="mo" style="margin:6px 0 16px">Chào ${e(toi.ho_ten)}. Bạn đang dùng mật khẩu tạm, hãy đổi sang mật khẩu riêng để vào web.</p><form class="bieu">${oMK('a', 'Mật khẩu mới', 'new-password')}${dsQT}${oMK('b', 'Nhập lại', 'new-password')}<p class="loi an ca" role="alert"></p><button class="nut chinh ca" type="submit">Lưu và vào web</button></form><p style="margin-top:14px"><button class="lk" id="ra">Đăng xuất</button></p>`);
  const f = $('form'); guiNgoai(f, async () => { await datMK(f); toi = null; await vao(); }); $('#ra').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); location.reload(); };
};
// Từ đường dẫn quên mật khẩu trong email
const doiMK = () => bieu({ ten: 'Đặt mật khẩu mới', lop: 'hep', truong: [{ k: 'a', n: 'Mật khẩu mới', l: 'password', bb: 1, ca: 1, tt: 'minlength="6" autocomplete="new-password"', gy: 'Ít nhất 6 ký tự, có chữ hoa, chữ thường và ký tự đặc biệt' }, { k: 'b', n: 'Nhập lại', l: 'password', bb: 1, ca: 1, tt: 'autocomplete="new-password"' }], luu: async v => { if (v.a !== v.b) throw new Error('Hai mật khẩu chưa giống nhau.'); kiemMK(v.a); kq(await sb.auth.updateUser({ password: v.a })); bao('Đã đổi mật khẩu'); } });

/* ---------- Khung trang ---------- */
const MUC = [['tong-quan', 'Tổng quan', pTongQuan], ['thanh-vien', 'Thành viên', pThanhVien], ['ban', 'Các ban', pBan], ['viec', 'Công việc', pViec], ['su-kien', 'Sự kiện, điểm danh', pSuKien], ['quy', 'Quỹ CLB', pQuy], ['tuyen', 'Tuyển thành viên', pTuyen], null, ['nhat-ky', 'Nhật ký', pNhatKy], ['thung-rac', 'Thùng rác', pThungRac], ['cai-dat', 'Cài đặt', pCaiDat], ['tai-khoan', 'Tài khoản của bạn', pTaiKhoan], ['sinh-nhat', 'Sinh nhật, thiệp chúc mừng', pSinhNhat], ['hoi-nhanh', 'Câu hỏi nhanh của bot', pHoi], ['phan-quyen', 'Phân quyền theo vai trò', pPhanQuyen], ['bot-zalo', 'Bot Zalo', pBot]];
const an = '<img src="logo-ngan.webp" alt="Logo ICC" width="560" height="317">';
const DAY = [['tong-quan', 'Tổng quan'], ['thanh-vien', 'Thành viên'], ['su-kien', 'Điểm danh'], ['quy', 'Quỹ']];
const nutMuc = (k, t, them = '', act = 'di') => `<button data-a="${act}" data-id="${k}" ${k === trang && act === 'di' ? 'aria-current="page"' : ''}>${hinh(k === 'menu' ? 'them' : k)}<span>${t}</span>${them}</button>`;
const ve = () => {
  if (!toi) return; dungVao(); apQuyen(); const m = MUC.find(x => x?.[0] === trang) || MUC[0], don = D.don_dang_ky.filter(d => d.trang_thai === 'Chờ duyệt').length, y = scrollY, ten = D.cai_dat[0]?.ten_clb || 'CLB Tiếng Trung', so = don ? `<i>${don}</i>` : '', soT = soTB();
  dongMenu(); dongChon(); dongLich(); choVe = false; const noi = trang + (T.sk || '') + (T.dt || ''), moi = noi !== ve.noi, navCu = moi && viTriNav(), cuonCu = noi === ve.noi ? [...document.querySelectorAll('main .cuon')].map(x => [x.scrollTop, x.scrollLeft]) : []; ve.noi = noi;
  $('#app').innerHTML = `${THU ? '<div class="mau">Bản xem thử với dữ liệu mẫu. Mọi thay đổi mất khi tải lại trang. Điền config.js để dùng thật.</div>' : ''}<div class="mobi"><img src="logo-ngan.webp" alt="Logo ICC" width="560" height="317"><b>${e(ten)}</b><button data-a="moTB" class="chuong-m" aria-label="Thông báo${soT ? `, ${soT} mục mới` : ''}">${hinh('chuong')}${soT ? `<i>${soT}</i>` : ''}</button><button data-a="timNhanh" aria-label="Tìm nhanh">${hinh('tim')}</button></div><div class="khung"><nav class="thanh" aria-label="Menu chính"><div class="hieu">${an}<img class="tron-l" src="logo-clb-tron.webp" alt="" width="200" height="200"><b>${e(ten)}</b></div><button class="tim" data-a="timNhanh">${hinh('tim')}<span>Tìm nhanh</span><kbd>Ctrl K</kbd></button><button data-a="moTB" aria-label="Thông báo${soT ? `, ${soT} mục mới` : ''}">${hinh('chuong')}<span>Thông báo</span>${soT ? `<i>${soT}</i>` : ''}</button>${MUC.filter(x => !['tai-khoan', 'sinh-nhat', 'hoi-nhanh', 'phan-quyen', 'bot-zalo'].includes(x?.[0])).map(x => x ? nutMuc(x[0], x[1], x[0] === 'tuyen' ? so : '') : '<hr>').join('')}<div class="day"><button class="toi" data-a="di" data-id="tai-khoan" ${trang === 'tai-khoan' ? 'aria-current="page"' : ''}>${mat(toi.ho_ten || toi.email)}<span><b>${e(toi.ho_ten || toi.email)}</b><br>Xem tài khoản</span></button><button class="khong-mobi" data-a="phimTat">${hinh('phim')}Phím tắt</button><button data-a="nen">${hinh('nen')}Đổi nền sáng / tối</button><button data-a="thoat">${hinh('thoat')}Đăng xuất</button></div></nav><main>${m[2]()}</main></div><nav class="duoi" aria-label="Menu nhanh">${DAY.map(([k, t]) => nutMuc(k, t)).join('')}${nutMuc('menu', 'Thêm', so, 'themNua')}</nav>`;
  document.body.classList.remove('cong'); document.body.classList.add('tq'); document.body.classList.toggle('con', m[0] !== 'tong-quan'); document.title = `${m[1]} - ${ten}`; gonDau(); ganNhan(); vuaKhung(); scrollTo(0, y); document.querySelectorAll('main .cuon').forEach((x, i) => { if (cuonCu[i]) [x.scrollTop, x.scrollLeft] = cuonCu[i]; }); if (moi) { vaoTrang(huong); truotNav(navCu); } huong = 0;
};
// Hiệu ứng: chỉ đổi độ mờ và vị trí (card đồ họa lo), chạy một lần khi sang trang khác. Máy bật giảm chuyển động thì bỏ qua
const it = matchMedia('(prefers-reduced-motion:reduce)'), EM = 'cubic-bezier(.22,.8,.3,1)'; let huong = 0, dangVao = [];
const dungVao = () => { dangVao.forEach(a => a.finish()); dangVao = []; };
const vaoTrang = h => {
  const main = $('main'); if (!main || it.matches || document.hidden) return; const K = '.dau,.tren,.loi-chao,.the-k,.dai,.loc,.tab,.o,.cuon,.bang3>section,.chan,.mo-trang,.tin,.trong,main>h2,main>p', cao = innerHeight;
  const tu = h ? `translate3d(${h * (innerWidth <= 820 ? 14 : 24)}px,0,0)` : 'translate3d(0,14px,0)', o = [...main.querySelectorAll(K)].filter(x => !x.parentElement.closest('.o,.the-k,.cuon,.loc,.bang3>section,.chan')).map(x => [x, x.getBoundingClientRect()]).filter(([, r]) => r.height && r.top < cao).slice(0, 12);
  dangVao = o.map(([x], i) => x.animate([{ opacity: 0, transform: tu }, { opacity: 1, transform: 'none' }], { duration: 300, delay: Math.min(i, 6) * 32, easing: EM, fill: 'backwards' }));
  const thanh = [...main.querySelectorAll('.tien i,.cot i')].filter(x => { const r = x.getBoundingClientRect(); return r.width && r.top < cao; }).slice(0, 14); thanh.forEach((x, i) => { x.style.transformOrigin = '0 50%'; dangVao.push(x.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 520, delay: 140 + i * 25, easing: EM, fill: 'backwards' })); });
  const ds = dangVao; Promise.allSettled(ds.map(a => a.finished)).then(() => { if (dangVao === ds) { dangVao = []; henKhung(); } });
};
// Ô đỏ đánh dấu mục đang mở trượt từ mục cũ sang mục mới
const viTriNav = () => { const mb = innerWidth <= 820, b = $(mb ? '.duoi [aria-current]' : '.thanh [aria-current]'); return b ? (mb ? b.offsetLeft : b.offsetTop) : null; };
const truotNav = cu => {
  const mb = innerWidth <= 820, hop = $(mb ? '.duoi' : '.thanh'), b = hop?.querySelector('[aria-current]'), vt = b && (mb ? b.offsetLeft : b.offsetTop); if (cu == null || !b || it.matches || vt === cu || b.classList.contains('toi')) return;
  const v = document.createElement('span'); v.className = 'vien-nav'; Object.assign(v.style, { top: b.offsetTop + 'px', left: b.offsetLeft + 'px', width: b.offsetWidth + 'px', height: b.offsetHeight + 'px' }); b.classList.add('cho-vien'); hop.append(v);
  const xong = () => { v.remove(); b.classList.remove('cho-vien'); }; v.animate([{ transform: `translate${mb ? 'X' : 'Y'}(${cu - vt}px)` }, { transform: 'none' }], { duration: 340, easing: EM }).finished.then(xong, xong);
};
// Đổi thẻ, lật trang trong cùng một màn hình: chỉ làm mờ nhẹ phần vừa đổi
const VUNG_DOI = { dtl: 'main .cuon', don: '#bang', cc: '.tam-n', xemQuyen: '#quyen .cong-tac', tr: '#bang tbody', trD: '#bang tbody', sx: '#bang tbody', thang: '.lich-t' };
const doiNhe = a => { if (VUNG_DOI[a] && !it.matches) $(VUNG_DOI[a])?.animate([{ opacity: .25 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' }); };
// Trên điện thoại mỗi dòng bảng thành một thẻ, nhãn lấy từ tiêu đề cột
const gonDau = () => {
  if (innerWidth > 820) return; $('main .dau')?.classList.toggle('an-p', !(T.sk && T.sk !== 'da-qua') && !(trang === 'quy' && T.dt !== 'thu-chi')); const g = $('main .dau .hang:not([data-g])'); if (!g) return; g.dataset.g = 1;
  const n = [...g.children].filter(x => x.matches('button.nut') && duocLam(x.dataset.a)), chinh = n.find(x => x.matches('.chinh')) || (n.length === 1 ? n[0] : n.find(x => !x.matches('.chi-mobi') && x.matches('.nguy'))), p = n.filter(x => x !== chinh); if (!p.length) return;
  let b = g.querySelector(':scope>.bc'); if (!b) { g.insertAdjacentHTML('beforeend', bc('trang này', [['', 'di']], 'to')); b = g.querySelector(':scope>.bc'); b.querySelector('template').innerHTML = ''; }
  b.querySelector('template').innerHTML = p.map(x => `<button role="menuitem" ${[...x.attributes].filter(y => y.name.startsWith('data-')).map(y => `${y.name}="${e(y.value)}"`).join(' ')}>${e(x.textContent.trim())}</button>`).join('') + b.querySelector('template').innerHTML; p.forEach(x => x.remove());
};
const ganNhan = () => document.querySelectorAll('main table:not([data-n])').forEach(b => { b.dataset.n = 1; const h = [...b.querySelectorAll('thead th')].map(x => x.textContent.replace(/[↑↓]/g, '').trim()); b.querySelectorAll('tbody tr').forEach(r => [...r.cells].forEach((o, i) => { if (h[i] && o.colSpan < 2) o.dataset.l = h[i]; if (!o.textContent.trim() && !o.querySelector('button,input')) o.classList.add('rong'); })); });
// Bảng và danh sách dài thì cuộn ngay trong khung. Mốc dưới là đáy thanh menu (máy tính) hoặc mép trên thanh dưới (điện thoại)
const vuaKhung = ep => {
  if (dangVao.length) { if (ep !== 1) return; dungVao(); } // đang chạy hiệu ứng thì đo sau
  const main = $('main'); if (!main || !toi) return; const mb = innerWidth <= 820, t = $(mb ? '.mobi' : '.thanh')?.getBoundingClientRect(), d = $('.duoi')?.getBoundingClientRect(); if (!t || (mb && !d)) return;
  const tren = mb ? t.height + 8 : Math.max(16, t.top), day = mb ? d.top - 10 : t.bottom, hep = mb ? 260 : 240; main.style.paddingBottom = innerHeight - day + 'px'; const cd = $('.canh-dau'); if (cd) { cd.style.minHeight = Math.floor(day - cd.getBoundingClientRect().top - scrollY) + 'px'; cd.style.setProperty('--cao-tam', Math.max(260, Math.floor(day - cd.getBoundingClientRect().top - scrollY - (mb ? 268 : 166))) + 'px'); }
  const v = [...main.querySelectorAll('.cuon,.ds,.bang3>section,.vung')].filter(x => !x.parentElement.closest('.cuon,.ds,.vung,.tam-n') && !(mb && x.matches('.zl-c>.vung,.sk-2>.vung,.sk-2 .ds'))), cu = v.map(x => [x.scrollTop, x.scrollLeft]); v.forEach(x => { x.style.maxHeight = ''; x.classList.remove('vua'); });
  v.forEach((x, i) => {
    const h = x.getBoundingClientRect(); if (!h.height) return; const o = x.closest('.o')?.getBoundingClientRect() || h, chan = x.nextElementSibling?.matches('.chan') ? x.nextElementSibling.offsetHeight + 14 : 0, le = o.bottom - h.bottom > 60 ? 24 : Math.max(0, o.bottom - h.bottom), hop0 = x.closest('.o') || x; let duoiO = o.bottom;
    for (let n = hop0; n && n !== main; n = n.parentElement) for (let m = n.nextElementSibling; m; m = m.nextElementSibling) { const k = m.getBoundingClientRect(); if (k.height && k.top >= o.bottom - 2) duoiO = Math.max(duoiO, k.bottom); }
    let cao = day - (h.top + scrollY) - (duoiO - h.bottom); if (cao < (mb ? 200 : 170)) cao = day - tren - le - chan - Math.min(120, h.top - o.top); 
    if (h.height > cao + 2) { x.style.maxHeight = Math.max(mb ? 200 : 170, Math.floor(cao)) + 'px'; x.classList.add('vua'); [x.scrollTop, x.scrollLeft] = cu[i]; }
  });
};
let choKhung = 0; const henKhung = () => { cancelAnimationFrame(choKhung); choKhung = requestAnimationFrame(() => vuaKhung()); };
new MutationObserver(() => { gonDau(); ganNhan(); henKhung(); }).observe(document.documentElement, { childList: true, subtree: true }); let rongCu = innerWidth; addEventListener('resize', () => { if ((innerWidth > 820) !== (rongCu > 820) && toi && !$('dialog[open]')) ve(); else if (innerWidth > 820 || innerWidth !== rongCu) henKhung(); rongCu = innerWidth; }); document.addEventListener('toggle', henKhung, true); document.fonts?.ready.then(henKhung);
// Điện thoại: chạm đúp vào một nút chỉ tính một lần, kể cả khi màn hình vừa đổi dưới ngón tay
let vuot = null; document.addEventListener('touchstart', ev => { const o = ev.target.closest('.tam-k'); vuot = o && ev.touches.length === 1 ? [ev.touches[0].clientX, ev.touches[0].clientY] : null; }, { passive: true });
document.addEventListener('touchend', ev => { if (!vuot) return; const x = ev.changedTouches[0].clientX - vuot[0], y = ev.changedTouches[0].clientY - vuot[1]; vuot = null; if (Math.abs(x) > 55 && Math.abs(x) > 2 * Math.abs(y)) $(x < 0 ? '.mui-t.phai' : '.mui-t.trai')?.click(); }, { passive: true });
let chamCuoi = { t: 0 }; document.addEventListener('click', ev => {
  if (!ev.isTrusted || !ev.detail || !matchMedia('(pointer:coarse)').matches) return; const n = ev.target.closest('button,a,[data-a]'); if (!n) return;
  const c = chamCuoi, lap = ev.timeStamp - c.t < 380 && Math.hypot(ev.clientX - c.x, ev.clientY - c.y) < 28; chamCuoi = { t: ev.timeStamp, x: ev.clientX, y: ev.clientY };
  if (lap && !n.closest('#o-lich') && !['thang', 'tr', 'trD', 'qua', 'tam'].includes(n.dataset.a)) { ev.preventDefault(); ev.stopImmediatePropagation(); }
}, true);
// Địa chỉ riêng cho từng trang, sự kiện, đợt thu: nút Quay lại dùng được
const docDuong = () => { const [h, i] = location.hash.slice(1).split('/'); if (MUC.some(x => x?.[0] === h)) trang = h; else trang = 'tong-quan'; T.sk = trang === 'su-kien' ? i || null : null; T.dt = trang === 'quy' ? i || null : null; };
// Vết các trang đã xem trong tab này (giữ cả khi tải lại), để nút Quay lại về đúng trang vừa rời, đúng chỗ đang cuộn
let vet = []; try { vet = JSON.parse(sessionStorage.vet || '[]'); } catch {}
const duongNay = () => '#' + trang + (T.sk || T.dt ? '/' + (T.sk || T.dt) : '');
const ghiVet = (h, y) => { if (h && h !== duongNay()) { if (vet.at(-1)?.h !== h) vet.push({ h, y }); vet = vet.slice(-40); } try { sessionStorage.vet = JSON.stringify(vet); sessionStorage.dangO = duongNay(); } catch {} };
const quayLai = () => {
  if (history.state?.lui) return history.back();
  const c = duongNay(); while (vet.length && vet.at(-1).h === c) vet.pop(); const v = vet.pop();
  if (!v) return T.sk || T.dt ? di(trang) : di('tong-quan');
  history.replaceState(null, '', v.h); docDuong(); T.skq = T.skl = ''; document.body.classList.remove('mo-menu'); ghiVet('', 0); huong = -1; ve(); taiNK(); scrollTo(0, v.y || 0);
};
const di = (t, i) => {
  const cu = duongNay(), y = scrollY;
  trang = t; T.sk = t === 'su-kien' ? i || null : null; T.dt = t === 'quy' ? i || null : null; T.skq = T.skl = ''; document.body.classList.remove('mo-menu', 'chon-m'); document.body.classList.add('thu');
  const h = '#' + t + (i ? '/' + i : ''); if (location.hash !== h) history.pushState({ lui: 1 }, '', h); ghiVet(cu, y); huong = i || ['tai-khoan', 'sinh-nhat', 'hoi-nhanh', 'phan-quyen', 'bot-zalo'].includes(t) ? 1 : 0; ve(); scrollTo(0, 0);
  tuCapNhat(); taiNK();
};
// Nhật ký luôn tải mới khi mở trang, để thấy ngay thao tác vừa làm
const taiNK = () => { if (trang !== 'nhat-ky') return; T.nkn = 50; const cu = D.nhat_ky[0]?.id; setTimeout(() => taiLai('nhat_ky').then(() => { if (trang === 'nhat-ky' && $('#bang') && D.nhat_ky[0]?.id !== cu) giuCuon(bangNK()); }).catch(() => {}), 600); };
// Tự tải dữ liệu 5 phút một lần; chờ người dùng gõ xong hoặc đóng hộp thoại rồi mới vẽ lại trang
const CACH = 3e5; let choVe = false, dangTai = false;
const dangBan = () => !!$('dialog[open]') || !!$('#menu-bc') || !!$('#o-chon') || /INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName) || [...document.querySelectorAll('main form input')].some(i => i.value !== i.defaultValue);
const tuCapNhat = async () => {
  if (THU || !toi || toi.doi_mk || document.hidden || dangTai) return; dangTai = true;
  try {
    if (Date.now() - lucTai >= CACH) { const cu = lucTai; lucTai = Date.now(); try { await taiHet(); choVe = true; } catch { lucTai = Math.max(cu, Date.now() - CACH + 60000); } }
    else if (trang === 'su-kien' && skNay()?.mo_diem_danh && !dangBan()) { const i = T.sk; await taiLai('diem_danh').catch(() => {}); if (trang === 'su-kien' && T.sk === i && !dangBan()) veDD(); }
    if (choVe && !dangBan()) { choVe = false; ve(); }
  } finally { dangTai = false; }
};
setInterval(tuCapNhat, 20000); document.addEventListener('visibilitychange', tuCapNhat); addEventListener('focusout', () => setTimeout(() => { if (choVe) tuCapNhat(); }, 400));
// Nút quay lại của điện thoại: đang mở hộp thì đóng hộp, không nhảy trang
addEventListener('popstate', () => { const h = [...document.querySelectorAll('dialog[open]')].at(-1); if (toi && h) { const i = T.sk || T.dt; history.pushState({ lui: 1 }, '', '#' + trang + (i ? '/' + i : '')); h.dispatchEvent(new Event('cancel', { cancelable: true })); } else if (toi) { const cu = duongNay(), y = scrollY; docDuong(); const v = vet.at(-1); if (v?.h === duongNay()) { vet.pop(); ghiVet('', 0); huong = -1; } else { ghiVet(cu, y); huong = 1; } ve(); taiNK(); if (v?.h === duongNay()) scrollTo(0, v.y || 0); } });

// Chọn mục xong thì menu bên trái thu lại ngay, rê chuột ra rồi vào lại mới mở
document.addEventListener('pointermove', ev => { if (document.body.classList.contains('thu') && ev.clientX > ($('.thanh')?.getBoundingClientRect().right || 0) + 2) document.body.classList.remove('thu'); });
/* Tìm nhanh */
const timNhanh = () => {
  if ($('dialog[open]')) return; document.body.classList.remove('mo-menu');
  const d = hop({ ten: 'Tìm nhanh', lop: 'tk', than: `<div class="o-tk">${hinh('tim')}<input type="text" enterkeyhint="go" placeholder="Tìm người, sự kiện hoặc việc cần làm" aria-label="Tìm nhanh" autocomplete="off"><button class="phim" data-dong type="button">Esc</button></div><ul role="listbox" aria-label="Kết quả"></ul><p class="goi-y"><span><kbd>↑</kbd><kbd>↓</kbd> chọn</span><span><kbd>Enter</kbd> mở</span><span><kbd>Esc</kbd> đóng</span></p>` }), i = $('input', d), u = $('ul', d); let k = [], c = 0;
  const viec = [['Thêm thành viên', 'themTV', 'tuyen'], ['Tạo sự kiện', 'themSK', 'su-kien'], ['Giao việc', 'themViec', 'viec'], ...(quyenQuy() ? [['Ghi thu chi', 'themGD', 'quy'], ['Tạo đợt thu', 'themDT', 'quy']] : []), ['Chép đường dẫn đăng ký', 'chepLK', 'di'], ['Đổi nền sáng / tối', 'nen', 'nen'], ['Xem phím tắt', 'phimTat', 'phim']].filter(x => duocLam(x[1]));
  const to = cuon => { let x; u.querySelectorAll('[data-n]').forEach(y => { const t = +y.dataset.n === c; y.setAttribute('aria-selected', t); if (t) x = y; }); if (cuon) { if (!c) u.scrollTop = 0; else x?.scrollIntoView({ block: 'nearest' }); } };
  const ve1 = () => {
    const q = khongDau(i.value.trim()), co = t => khongDau(t).includes(q); c = 0;
    const nhomK = [
      ['Thành viên', q ? tvs().filter(t => co(`${t.ho_ten} ${t.mssv} ${t.sdt || ''} ${t.chi_hoi || ''}`)).slice(0, 7).map(t => [t.ho_ten, `${t.mssv}${t.chi_hoi ? ', ' + t.chi_hoi : ''}`, 'xemTV', t.id, mat(t.ho_ten)]) : []],
      ['Sự kiện', q ? sks().filter(s => co(s.ten)).slice(0, 4).map(s => [s.ten, ngay(s.bat_dau), 'moSK', s.id, 'su-kien']) : []],
      ['Đợt thu', q ? D.dot_thu.filter(x => co(x.ten)).map(x => [x.ten, tien(x.so_tien), 'moDT', x.id, 'quy']) : []],
      ['Thao tác', viec.filter(x => co(x[0])).map(x => [x[0], '', x[1], '', x[2]])], ['Đi tới trang', MUC.filter(x => x && co(x[1]) && (x[0] !== 'phan-quyen' || laCN()) && (x[0] !== 'bot-zalo' || quyen('bot'))).map(x => [x[1], '', 'di', x[0], x[0] === 'tai-khoan' ? 'nguoi' : x[0]])]];
    k = nhomK.flatMap(x => x[1]); let n = 0;
    u.innerHTML = nhomK.filter(x => x[1].length).map(([t, a]) => `<li class="dau-n" role="presentation">${t}</li>` + a.map(x => `<li role="option" data-n="${n}" aria-selected="${!n++}">${x[4][0] === '<' ? x[4] : `<span class="o-h">${hinh(x[4])}</span>`}<b>${e(x[0])}</b><span class="mo nho">${e(x[1])}</span></li>`).join('')).join('') || '<li class="mo">Không tìm thấy. Thử gõ ít chữ hơn.</li>'; u.scrollTop = 0;
  };
  const chon = n => { const x = k[n]; if (!x) return; d.close(); if (!chan(x[2])) A[x[2]]({ id: x[3] }); };
  i.oninput = ve1; i.onkeydown = ev => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!k.length) return; c = (c + (ev.key === 'ArrowDown' ? 1 : -1) + k.length) % k.length; to(1); } else if (ev.key === 'Enter') { ev.preventDefault(); chon(c); } };
  u.onclick = ev => { const o = ev.target.closest('[data-n]'); if (o) chon(+o.dataset.n); }; u.onpointermove = ev => { const o = ev.target.closest('[data-n]'); if (o && +o.dataset.n !== c) { c = +o.dataset.n; to(); } }; ve1(); i.focus();
};
/* Tự đăng xuất khi bỏ máy: máy tính 2 giờ, điện thoại 7 ngày */
const HAN_BO = () => laUD() || matchMedia('(pointer: coarse)').matches ? 7 * 864e5 : 72e5;
let lanGhi = 0;
const ghiThaoTac = ep => { if (THU || (!ep && Date.now() - lanGhi < 30000)) return; lanGhi = Date.now(); try { localStorage.thaoTac = lanGhi; } catch {} };
const boMay = () => { try { const t = +localStorage.thaoTac; return t > 0 && Date.now() - t > HAN_BO(); } catch { return false; } };
const kiemBoMay = async () => { if (THU || !toi || !boMay()) return false; await sb.auth.signOut({ scope: 'local' }).catch(() => {}); location.reload(); return true; };
for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { if (toi && !boMay()) ghiThaoTac(); }, true);
setInterval(kiemBoMay, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) kiemBoMay(); });
/* Phím tắt */
const PHIM = [['Ctrl K', 'Tìm nhanh người, sự kiện, việc cần làm'], ['/', 'Vào ô tìm của trang đang mở'], ['N', 'Thêm mới ở trang đang mở'], ['1 đến 7', 'Chuyển trang theo thứ tự menu'], ['Enter', 'Lưu hoặc đồng ý'], ['Ctrl Enter', 'Lưu khi đang gõ ô nhiều dòng'], ['Esc', 'Đóng hộp, đóng menu hoặc quay lại danh sách'], ['↑ ↓', 'Di chuyển trong danh sách chọn'], ['?', 'Mở bảng phím tắt này']];
const phimTat = () => { if (!$('dialog[open]')) hop({ ten: 'Phím tắt', lop: 'hep', than: `<dl class="phim-t">${PHIM.map(([a, b]) => `<dt>${a.split(' ').map(x => x === 'đến' ? x : `<kbd>${e(x)}</kbd>`).join(' ')}</dt><dd>${e(b)}</dd>`).join('')}</dl><p class="mo nho" style="margin-top:14px">Bấm ra vùng mờ bên ngoài cũng đóng được hộp.</p>` }); };
addEventListener('keydown', ev => {
  if (!toi || toi.doi_mk || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || ev.isComposing || $('dialog[open]') || $('#menu-bc') || $('#o-chon')) return;
  const o = document.activeElement, go = /^(INPUT|TEXTAREA|SELECT)$/.test(o?.tagName) && o.type !== 'checkbox';
  if (ev.key === 'Escape') { if (document.body.classList.contains('mo-menu')) document.body.classList.remove('mo-menu'); else if (go) { if (!o.value) o.blur(); } else if (T.sk) A.dongSK(); else if (T.dt) A.dongDT(); return; }
  if (go) return; const p = k => { ev.preventDefault(); k(); };
  if (ev.key === '/') p(() => { const i = $('main input[type=search]'); i ? i.focus() : timNhanh(); }); else if (ev.key === '?') p(phimTat);
  else if (/^n$/i.test(ev.key)) { const b = $('main .dau .nut.chinh:not([data-a=qr]):not([data-a=moTuyen]), main .tren .vien-t'); if (b) p(() => b.click()); }
  else if (/^[1-7]$/.test(ev.key)) p(() => di(MUC[ev.key - 1][0]));
});
addEventListener('keydown', ev => { if (toi && (ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); timNhanh(); } });
const xoaMem = async (b, i) => { thayDong(b, await api.sua(b, i, { deleted_at: new Date().toISOString() })); daXoa.push([b, i]); };

// Điện thoại: chạm vào đâu trên dòng cũng mở được mục đó
document.addEventListener('click', ev => { if (innerWidth > 820 || ev.target.closest('button,a,input,select,label')) return; const d = ev.target.closest('main .gon-m tbody tr'); if (!d) return; if (document.body.classList.contains('chon-m')) d.querySelector('.k-tich input')?.click(); else d.querySelector('.chinh-td .lk')?.click(); });
const A = {
  di: x => di(x.id, x.phu), lui: () => quayLai(), menu: () => document.body.classList.toggle('mo-menu'),
  nen: () => { const t = document.documentElement.dataset.nen !== 'toi'; document.documentElement.dataset.nen = t ? 'toi' : ''; try { localStorage.nen = t ? 'toi' : ''; } catch {} },
  thoat: async () => { if (THU) return bao('Bản xem thử không cần đăng nhập.'); await sb.auth.signOut({ scope: 'local' }); location.reload(); },
  cc: x => { T.cc = x.id; ve(); },
  xemLoc0: () => { Object.assign(T, { q: '', cv: '', db: '', tt: 'Hoạt động', tr: 1, ...T.loc0 }); di('thanh-vien'); },
  dsVang: () => { Object.assign(T, { db: 'vang', tt: 'Hoạt động', q: '', khoa: '', khoahoc: '', ban: '', cv: '', tr: 1 }); di('thanh-vien'); },
  dsThieu: () => { Object.assign(T, { db: 'thieu', tt: 'Hoạt động', q: '', khoa: '', khoahoc: '', ban: '', cv: '', tr: 1 }); di('thanh-vien'); },
  boDB: () => { T.db = ''; ve(); },
  chonCot: () => hop({ ten: 'Chọn cột hiển thị', lop: 'hep', than: `<div class="bieu">${COT_TV.map(k => `<label class="tich"><input type="checkbox" data-c="cotTV" data-id="${k[0]}" ${T.anCot.has(k[0]) ? '' : 'checked'}><span>${k[1]}</span></label>`).join('')}</div><p class="mo nho" style="margin-top:14px">Lựa chọn được nhớ trên máy này.</p>` }),
  zlLkNhac: () => lam(async () => { const z = await api.goi('zalo_lk_nhac'); ZL = z; veZL(); bao(z.bao || 'Đã gửi'); }),
  lkMa: () => lam(async () => { LK = await api.goi('zalo_lk_ma'); veLK(); choLK(); }),
  lkBo: async () => { if (await hoi('Bỏ liên kết Zalo?', 'Bot sẽ không ghi được gì từ Zalo này nữa, cho tới khi liên kết lại.', 'Bỏ liên kết', 1)) lam(async () => { LK = await api.goi('zalo_lk_bo'); veLK(); }, 'Đã bỏ liên kết'); },
  taiLaiTrang: () => location.reload(), themUD, qrUD, phimTat, timNhanh, themNua: () => document.body.classList.toggle('mo-menu'), moLoc: () => { $('.loc-them').classList.toggle('mo-ra'); henKhung(); },
  boLoc: x => { if (x.id) T[x.id] = x.id === 'tt' ? 'Hoạt động' : ''; else Object.assign(T, { q: '', khoa: '', khoahoc: '', ban: '', cv: '', tt: 'Hoạt động', db: '' }); T.tr = 1; ve(); },
  thang: x => { const [y, m] = T.thang.split('-').map(Number), d = x.id === '0' ? new Date() : new Date(y, m - 1 + +x.id, 1); T.thang = ymd(d).slice(0, 7); T.ngay = x.id === '0' ? nay() : ''; ve(); },
  ngay: x => { T.ngay = x.id; ve(); }, themSKNgay: x => suaSK(null, x.id), hienMK: (x, o) => { const i = $('[name=mk]'), h = i.type === 'password'; i.type = h ? 'text' : 'password'; o.textContent = h ? 'Ẩn' : 'Hiện'; },
  // Thành viên
  themTV: () => suaTV(), suaTV: x => suaTV(tv(x.id)), xemTV: x => xemTV(tv(x.id)), nhapXL, hienSDT: () => { T.hienSdt = !T.hienSdt; ve(); },
  xoaTV: async x => { const t = tv(x.id); if (await hoi('Xóa thành viên', `Chuyển ${t.ho_ten} vào thùng rác? Có thể khôi phục lại.`, 'Xóa', 1)) lam(async () => { await xoaMem('thanh_vien', t.id); T.chon.delete(t.id); cc = null; }, 'Đã chuyển vào thùng rác'); },
  sx: x => { T.sort === x.id ? T.chieu *= -1 : (T.sort = x.id, T.chieu = 1); $('#bang').innerHTML = bangTV(); }, tr: x => { T.tr += +x.id; $('#bang').innerHTML = bangTV(); },
  baCham: (x, o) => moMenu(o), moZalo: x => open('https://zalo.me/' + tv(x.id).sdt.replace(/\D/g, ''), '_blank', 'noopener'),
  boChon: () => { T.chon.clear(); document.body.classList.remove('chon-m'); ve(); }, chonNhieu: () => { document.body.classList.toggle('chon-m'); bao(document.body.classList.contains('chon-m') ? 'Chạm vào từng dòng để chọn' : 'Đã tắt chọn nhiều'); },
  chepSDT: () => { const a = [...T.chon].map(tv).filter(t => t?.sdt); a.length ? chep(a.map(t => `${t.ho_ten}\t${t.sdt}`).join('\n')) : bao('Những người đã chọn chưa có SĐT.', 1); },
  chonBan: () => bieu({ ten: `Chuyển ${T.chon.size} người sang ban`, lop: 'hep', truong: [{ k: 'ban_id', n: 'Ban', l: 'chon', ds: dsBan(), trong: 'Không thuộc ban nào', ca: 1 }], nut: 'Chuyển', luu: async v => { for (const i of T.chon) thayDong('thanh_vien', await api.sua('thanh_vien', i, v)); bao('Đã chuyển'); T.chon.clear(); } }),
  chonTT: () => bieu({ ten: `Đổi trạng thái ${T.chon.size} người`, lop: 'hep', truong: [{ k: 'trang_thai', n: 'Trạng thái', l: 'chon', ds: TT, ca: 1 }], luu: async v => { for (const i of T.chon) thayDong('thanh_vien', await api.sua('thanh_vien', i, v)); cc = null; bao('Đã đổi'); T.chon.clear(); } }),
  chonXoa: async () => { if (await hoi('Xóa nhiều thành viên', `Chuyển ${T.chon.size} người vào thùng rác? Có thể khôi phục lại.`, `Xóa ${T.chon.size} người`, 1)) lam(async () => { for (const i of [...T.chon]) { await xoaMem('thanh_vien', i); T.chon.delete(i); } cc = null; }, 'Đã chuyển vào thùng rác'); },
  xuatTV: () => lam(() => ghiXuat('thanh_vien', locTV().length, 'thanh-vien-clb', { 'Thành viên': [TD, ...locTV().map(dongTV)] }), 'Đã xuất theo bộ lọc hiện tại'),
  mauQuy: () => xuat('mau-nhap-quy', MAU_QUY).catch(x => bao(dichLoi(x), 1)),
  fileMau: () => canXlsx().then(() => xuat('mau-nhap-thanh-vien', { 'Mẫu': [TD, [1, 'DTC000000000', 'Nguyễn Văn Mẫu', '01/01/2007', 'Nam', 'Kinh', 'CNTT K24A', KHOA[0], 'Thành viên', '0900000000', '', '', 'HSK 1', 'Hoạt động', '']] })).catch(x => bao(dichLoi(x), 1)),
  // Ban, công việc
  themBan: () => suaBan(), suaBan: x => suaBan(D.ban.find(b => b.id === x.id)),
  xoaBan: async x => { const b = D.ban.find(y => y.id === x.id); if (await hoi('Xóa ban', `Xóa ${b.ten}? Thành viên vẫn còn, chuyển về "Chưa vào ban". Không khôi phục được.`, 'Xóa ban', 1)) lam(async () => { await api.xoa('ban', b.id); if (THU) M.thanh_vien.forEach(t => t.ban_id === b.id && (t.ban_id = null)); await taiLai('ban', 'thanh_vien', 'cong_viec', 'don_dang_ky'); }, 'Đã xóa'); },
  tvBan: x => { Object.assign(T, { ban: x.id, q: '', khoa: '', khoahoc: '', cv: '', db: '', tt: 'Hoạt động', tr: 1 }); di('thanh-vien'); }, viecBan: x => { T.vb = x.id; di('viec'); },
  themViec: () => suaViec(null, { ban_id: T.vb }), suaViec: x => suaViec(D.cong_viec.find(v => v.id === x.id)),
  xoaViec: async x => { if (await hoi('Xóa công việc', 'Xóa công việc này? Không khôi phục được.', 'Xóa', 1)) lam(async () => { await api.xoa('cong_viec', x.id); D.cong_viec = D.cong_viec.filter(v => v.id !== x.id); }, 'Đã xóa'); },
  // Sự kiện
  themSK: () => suaSK(), suaSK: x => suaSK(D.su_kien.find(s => s.id === x.id)), moSK: x => di('su-kien', x.id), dongSK: () => di('su-kien'),
  xoaSK: async x => { const s = D.su_kien.find(y => y.id === x.id); if (await hoi('Xóa sự kiện', `Chuyển "${s.ten}" vào thùng rác? Điểm danh được giữ lại và khôi phục được.`, 'Xóa', 1)) lam(async () => { await xoaMem('su_kien', s.id); T.sk = null; cc = null; }, 'Đã chuyển vào thùng rác'); },
  dd: x => datDD(x.id, 'co_mat'), phep: x => datDD(x.id, 'vang_phep'), kphep: x => datDD(x.id, 'vang'),
  // Lấy danh sách mới nhất rồi chỉ thêm người chưa có, để không đè lên người vừa quét mã
  chotVang: async () => { const s = skNay(); await taiLai('diem_danh').catch(() => {}); const n = chuaDD(s).length; if (!n) return veDD(); if (await hoi('Chốt vắng không phép', `Ghi ${n} người chưa điểm danh là vắng không phép? Vẫn sửa lại từng người được.`, 'Ghi vắng')) lam(async () => { await taiLai('diem_danh'); const a = chuaDD(s).map(t => ({ su_kien_id: s.id, thanh_vien_id: t.id, trang_thai: 'vang', hinh_thuc: 'BCN', luc: new Date().toISOString() })); if (a.length) thayDong('diem_danh', await api.them('diem_danh', a)); cc = null; veDD(); }, 'Đã ghi vắng không phép'); }, qr: chieuQR,
  dongQR: () => lam(async () => thayDong('su_kien', await api.sua('su_kien', T.sk, { mo_diem_danh: false })), 'Đã đóng điểm danh'),
  xuatDD: () => lam(() => { const s = skNay(), m = new Map(D.diem_danh.filter(d => d.su_kien_id === s.id).map(d => [d.thanh_vien_id, d])); return xuat('diem-danh', { 'Điểm danh': [['STT', 'Mã sinh viên', 'Họ và tên', 'Chi hội', 'Tình trạng', 'Giờ ghi nhận'], ...tvs().filter(t => t.trang_thai === 'Hoạt động' || m.has(t.id)).sort((a, b) => soTen(a.ho_ten, b.ho_ten)).map((t, i) => { const d = m.get(t.id); return [i + 1, t.mssv, t.ho_ten, t.chi_hoi, d ? TT_DD[d.trang_thai] : 'Chưa điểm danh', d ? ngayGio(d.luc) : '']; })] }); }, 'Đã xuất'),
  xuatCC: () => lam(() => { const c = chuyenCan(); return xuat('chuyen-can', { 'Chuyên cần': [['STT', 'Mã sinh viên', 'Họ và tên', 'Chi hội', ...c.buoi.map(s => `${s.ten} (${ngay(s.bat_dau)})`), 'Số buổi dự', 'Số buổi tính', 'Tỷ lệ %'], ...hd().sort((a, b) => soTen(a.ho_ten, b.ho_ten)).map((t, i) => { const k = c.r.get(t.id); return [i + 1, t.mssv, t.ho_ten, t.chi_hoi, ...c.buoi.map(s => { const d = c.map.get(s.id + t.id); return ({ co_mat: 'x', vang_phep: 'P', vang: 'K' })[d?.trang_thai] || ''; }), k.den, k.tinh, k.tl ?? '']; })] }); }, 'Đã xuất'),
  // Quỹ
  nhapQuy, themDT: () => suaDT(), suaDT: x => suaDT(D.dot_thu.find(d => d.id === x.id)), moDT: x => { T.dtl = 'chua'; di('quy', x.id); }, dongDT: () => di('quy'), dtl: x => { T.dtl = x.id; ve(); },
  xoaDT: async x => { if (await hoi('Xóa đợt thu', 'Chỉ xóa được khi chưa có ai đóng. Tiếp tục?', 'Xóa', 1)) lam(async () => { await api.xoa('dot_thu', x.id); D.dot_thu = D.dot_thu.filter(d => d.id !== x.id); T.dt = null; }, 'Đã xóa'); },
  dongNhanh: x => lam(() => dongTien(x.id, D.dot_thu.find(d => d.id === T.dt).so_tien, x.ht), 'Đã ghi ' + tenTV(x.id)),
  dongKhac: x => { const d = D.dot_thu.find(y => y.id === T.dt), c = D.dong_quy.find(q => q.dot_thu_id === d.id && q.thanh_vien_id === x.id); bieu({ ten: 'Ghi đóng quỹ: ' + tenTV(x.id), lop: 'hep', gt: c || { so_tien: d.so_tien, ngay: nay() }, truong: [{ k: 'hinh_thuc', n: 'Hình thức', l: 'chon', ds: ['Tiền mặt', 'Chuyển khoản', 'Miễn'], gy: 'Chọn Miễn thì số tiền tính là 0' }, { k: 'so_tien', n: 'Số tiền', l: 'number', bb: 1, tt: 'min="0" step="1"' }, { k: 'ngay', n: 'Ngày', l: 'date', bb: 1 }], luu: async v => { await dongTien(x.id, v.hinh_thuc === 'Miễn' ? 0 : v.so_tien, v.hinh_thuc, v.ngay); bao('Đã ghi'); } }); },
  doiDong: x => doiDong(x.id),
  huyDong: async x => { const q = D.dong_quy.find(y => y.id === x.id); if (await hoi('Hủy khoản đóng', `Hủy khoản ${tien(q.so_tien)} của ${tenTV(q.thanh_vien_id)}? Nhật ký vẫn ghi lại.`, 'Hủy khoản này', 1)) lam(async () => { await api.xoa('dong_quy', q.id); D.dong_quy = D.dong_quy.filter(y => y.id !== q.id); }, 'Đã hủy'); },
  chepNo: () => { const d = D.dot_thu.find(x => x.id === T.dt), a = daDong(d).filter(x => !x.du); if (!a.length) return bao('Mọi người đã đóng đủ.'); chep(`${D.cai_dat[0].ten_clb} nhắc các bạn đóng ${d.ten}: ${tien(d.so_tien)}${d.han_nop ? `, hạn ${ngay(d.han_nop)}` : ''}.\n${d.ghi_chu ? d.ghi_chu + '\n' : ''}\nCác bạn chưa đóng đủ:\n${a.map((x, i) => `${i + 1}. ${x.t.ho_ten}${x.t.chi_hoi ? ` (${x.t.chi_hoi})` : ''}`).join('\n')}\n\nBạn nào đã đóng mà vẫn có tên, nhắn lại giúp BCN nhé.`); },
  chuyenQuy: x => chuyenQuy(x.id), moTB: () => moTB(), guiKQ: async () => { const s = skNay(); if (await hoi('Gửi kết quả vào nhóm', 'Gửi tổng số, có mặt, vắng có phép và không phép của buổi này vào nhóm BCN?', 'Gửi')) lam(() => api.goi('sk_gui_kq', { p_id: s.id }), 'Bot sẽ gửi trong khoảng một phút'); },
  huyChuyen: async x => { const c = D.chuyen_quy.find(y => y.id === x.id); if (await hoi('Hủy lần chuyển quỹ', `Trả ${c.chi_tiet ? 'người đóng và các khoản thu chi' : tien(c.so_tien)} từ ${tenDot(c.den_dot)} về ${tenDot(c.tu_dot)}? Tổng quỹ không đổi.`, 'Hủy lần chuyển', 1)) lam(async () => { await api.goi('quy_huy_chuyen', { p_id: c.id }); await taiLai('chuyen_quy', 'dong_quy', 'giao_dich'); }, 'Đã hủy lần chuyển'); },
  xepQuy: () => bieu({ ten: 'Xếp vào một quý', lop: 'hep', nut: 'Xếp', dau: `<p style="margin-bottom:14px">Đưa ${soQuy(null).n} khoản chưa xếp vào một quý. Tổng quỹ không đổi. Muốn xếp từng khoản thì bấm Sửa ở khoản đó.</p>`, gt: { den: dotNay() }, truong: [{ k: 'den', n: 'Quý', l: 'chon', ca: 1, ds: xepDot().map(d => [d.id, d.ten]) }], luu: async v => { await api.goi('quy_xep', { p_den: v.den }); await taiLai('giao_dich'); bao('Đã xếp vào ' + tenDot(v.den)); } }),
  themGD: () => suaGD(), suaGD: x => suaGD(D.giao_dich.find(g => g.id === x.id)),
  xoaGD: async x => { const g = D.giao_dich.find(y => y.id === x.id); if (await hoi('Xóa khoản thu chi', `Chuyển "${g.noi_dung}" (${tien(g.so_tien)}) vào thùng rác? Số dư sẽ thay đổi.`, 'Xóa', 1)) lam(() => xoaMem('giao_dich', g.id), 'Đã chuyển vào thùng rác'); },
  xuatQuy: () => lam(() => ghiXuat('giao_dich', D.dong_quy.length + gds().length, 'so-quy', { 'Sổ quỹ': [['Ngày', 'Loại', 'Danh mục', 'Nội dung', 'Số tiền', 'Quý'], ...[...D.dong_quy.filter(q => q.so_tien > 0).map(q => [q.ngay, 'Thu', 'Đóng quỹ', `${D.dot_thu.find(d => d.id === q.dot_thu_id)?.ten}: ${tenTV(q.thanh_vien_id) || 'Thành viên đã xóa'}`, +q.so_tien, tenDot(q.dot_thu_id)]), ...gds().map(g => [g.ngay, g.loai, g.danh_muc, g.noi_dung, g.loai === 'Thu' ? +g.so_tien : -g.so_tien, tenDot(g.dot_thu_id)])].sort((a, b) => a[0] < b[0] ? -1 : 1).map(r => [ngay(r[0]), ...r.slice(1)]), ['', '', '', 'Số dư', soDu()]], 'Theo quý': [['Quý', 'Thu', 'Chi', 'Nhận chuyển', 'Chuyển đi', 'Còn'], ...[...xepDot(), { id: null, ten: 'Chưa xếp quý' }].map(d => { const k = soQuy(d.id); return [d.ten, k.thu, k.chi, k.den, k.di, k.con]; })], 'Chuyển quỹ': [['Ngày', 'Từ quý', 'Sang quý', 'Số tiền', 'Ghi chú'], ...D.chuyen_quy.filter(c => !c.deleted_at).map(c => [ngay(c.ngay), tenDot(c.tu_dot), tenDot(c.den_dot), +c.so_tien, c.ghi_chu || ''])] }), 'Đã xuất'),
  // Tuyển
  don: x => { T.don = x.id; T.dtr = 1; T.chonD.clear(); ve(); }, xemDon: x => xemDon(D.don_dang_ky.find(d => d.id === x.id)), trD: x => { T.dtr += +x.id; veDon(); }, boChonD: () => { T.chonD.clear(); document.body.classList.remove('chon-m'); veDon(); },
  nhanNhieu: () => bieu({ ten: `Nhận ${T.chonD.size} người vào CLB`, lop: 'hep', nut: 'Nhận vào CLB', gt: { ban_id: 'don' }, truong: [{ k: 'ban_id', n: 'Xếp vào ban', l: 'chon', ca: 1, trong: 'Để sau', ds: [['don', 'Theo ban mong muốn trong đơn'], ...dsBan()] }], luu: async v => {
    let n = 0; try { for (const i of [...T.chonD]) { const d = D.don_dang_ky.find(x => x.id === i); try { await api.goi('duyet_don', { p_don: i, p_ban: v.ban_id === 'don' ? d.ban_id : v.ban_id }); } catch (x) { throw new Error(`Đã nhận ${n} người. Dừng ở ${d.ho_ten}: ${dichLoi(x)}`); } T.chonD.delete(i); n++; } } finally { await taiLai('thanh_vien', 'don_dang_ky', 'nhat_ky'); } bao(`Đã nhận ${n} người`); } }),
  tuChoiNhieu: () => bieu({ ten: `Từ chối ${T.chonD.size} đơn`, lop: 'hep', nut: 'Từ chối', truong: [{ k: 'ghi_chu', n: 'Lý do (chỉ BCN thấy)', l: 'dai', ca: 1 }], luu: async v => { const n = T.chonD.size; for (const i of [...T.chonD]) { thayDong('don_dang_ky', await api.sua('don_dang_ky', i, { ...v, trang_thai: 'Từ chối' })); T.chonD.delete(i); } bao(`Đã từ chối ${n} đơn`); } }), chepLK: () => chep(goc() + '?tham-gia'), qrTuyen: moQRTuyen,
  moTuyen: () => lam(async () => thayDong('cai_dat', await api.sua('cai_dat', 1, { mo_tuyen: !D.cai_dat[0].mo_tuyen }))),
  nhan: x => { const d = D.don_dang_ky.find(y => y.id === x.id); bieu({ ten: 'Nhận ' + d.ho_ten, lop: 'hep', nut: 'Nhận vào CLB', gt: d, truong: [{ k: 'ban_id', n: 'Xếp vào ban', l: 'chon', ds: dsBan(), trong: 'Để sau', ca: 1 }], luu: async v => { await api.goi('duyet_don', { p_don: d.id, p_ban: v.ban_id }); await taiLai('thanh_vien', 'don_dang_ky', 'nhat_ky'); bao('Đã nhận ' + d.ho_ten); } }); },
  tuChoi: x => bieu({ ten: 'Từ chối đơn', lop: 'hep', nut: 'Từ chối', truong: [{ k: 'ghi_chu', n: 'Lý do (chỉ BCN thấy)', l: 'dai', ca: 1 }], luu: async v => { thayDong('don_dang_ky', await api.sua('don_dang_ky', x.id, { ...v, trang_thai: 'Từ chối' })); bao('Đã từ chối'); } }),
  xetLai: x => lam(async () => thayDong('don_dang_ky', await api.sua('don_dang_ky', x.id, { trang_thai: 'Chờ duyệt' })), 'Đã chuyển về Chờ duyệt'),
  xoaDon: async x => { if (await hoi('Xóa đơn', 'Xóa hẳn đơn này? Không khôi phục được.', 'Xóa đơn', 1)) lam(async () => { await api.xoa('don_dang_ky', x.id); D.don_dang_ky = D.don_dang_ky.filter(d => d.id !== x.id); }, 'Đã xóa'); },
  // Hệ thống
  khoiPhuc: x => lam(async () => { thayDong(x.b, await api.sua(x.b, x.id, { deleted_at: null })); cc = null; }, 'Đã khôi phục'),
  xoaHan: async x => { const r = D[x.b].find(y => y.id === x.id); if (await hoi('Xóa hẳn', `Xóa hẳn "${r.ho_ten || r.ten}" cùng dữ liệu điểm danh liên quan? Không khôi phục được.`, 'Xóa hẳn', 1)) lam(async () => { await api.xoa(x.b, x.id); await taiLai(x.b, 'diem_danh', 'dong_quy', 'ban', 'cong_viec', 'nhat_ky'); }, 'Đã xóa hẳn'); },
  zlBot: () => bieu({ ten: 'Kết nối bot Zalo', lop: 'hep', nut: 'Kết nối', dau: '<p class="tin" style="margin-bottom:14px">Mã bot được cất riêng trong máy chủ. Sau khi lưu, web không hiện lại mã này. Đừng gửi mã cho người khác.</p>', truong: [{ k: 'ma', n: 'Mã bot (Bot Token)', l: 'password', bb: 1, ca: 1, goi: '123456789:abc...', tt: 'autocomplete="off" maxlength="240"' }], luu: async v => { ZL = await api.goi('zalo_luu_bot', { p_token: v.ma }); bao(ZL.vao_nhom === false ? 'Đã kết nối bot. Zalo báo bot này chưa được phép vào nhóm, hãy bật quyền đó trong Zalo Bot Creator.' : 'Đã kết nối ' + ZL.ten_bot); } }),
  zlNhom: timNhom, moThiep, tinLai, tinHuy, snNhom, snLoi, snXong, snCho,
  themHoi: () => suaHoi(), suaHoi: x => suaHoi(HQ.find(h => h.id === x.id)),
  xoaHoi: async x => { const h = HQ.find(y => y.id === x.id); if (h && await hoi('Xóa câu hỏi', `Xóa câu "${h.tu_khoa.split(',')[0]}"? Bot sẽ không trả lời từ khóa này nữa. Nếu chỉ tạm ngừng thì tắt công tắc bên cạnh.`, 'Xóa', 1)) lam(async () => { HQ = await api.goi('zalo_hoi_xoa', { p_id: h.id }); }, 'Đã xóa'); },
  zlThu: async () => { if (await hoi('Gửi thử vào nhóm', `Gửi một tin có chữ [Tin thử], kèm lịch và sinh nhật sắp tới? Cả nhóm sẽ thấy tin này.`, 'Gửi thử')) lam(() => api.goi('zalo_thu'), 'Đã gửi. Mở nhóm Zalo để xem.'); },
  zlSua: () => bieu({ ten: 'Lời chúc và giờ gửi', lop: 'hep', gt: { gio: String(ZL.gio), mau: ZL.mau }, truong: [{ k: 'gio', n: 'Giờ gửi', l: 'chon', ca: 1, ds: [...Array(16)].map((_, i) => [String(i + 6), p2(i + 6) + ':00']) }, { k: 'mau', n: 'Lời chúc', l: 'dai', ca: 1, bb: 1, tt: 'maxlength="1000" rows="7"', gy: 'Giữ chữ {ten}, web thay bằng tên và lớp. Nhiều người cùng ngày thì gộp chung một tin.' }], luu: async v => { if (!v.mau.includes('{ten}')) throw new Error('Lời chúc phải có chữ {ten}.'); await suaZL({ gio: +v.gio, mau: v.mau }); bao('Đã lưu'); } }),
  suaCD: () => bieu({ ten: 'Thông tin CLB', gt: D.cai_dat[0], truong: [{ k: 'ten_clb', n: 'Tên CLB', bb: 1, ca: 1 }, { k: 'khau_hieu', n: 'Khẩu hiệu', ca: 1, rong: '' }, { k: 'loi_moi', n: 'Lời mời ở form đăng ký', l: 'dai', ca: 1, rong: '' }], luu: async v => { thayDong('cai_dat', await api.sua('cai_dat', 1, v)); bao('Đã lưu'); } }),
  tam: x => { T.tam = x.id; const c = document.activeElement?.className; ve(); $('.tam-n')?.classList.add(+x.huong < 0 ? 'vao-trai' : 'vao-phai'); const o = $('.tam-k'), k = o.getBoundingClientRect(); if (k.top > innerHeight - 160 || k.bottom < 120) o.scrollIntoView({ behavior: 'smooth', block: 'center' }); if (c?.startsWith('mui-t')) $('.' + c.replace(/ /g, '.'))?.focus({ preventScroll: true }); },
  thuChi: () => { T.gdq = ''; T.gdl = ''; di('quy', 'thu-chi'); }, lsQuy: () => lsQuy(),
  xemQuyen: x => { T.vtq = x.id; veQuyen(); },
  quyenMD: async x => { if (await hoi('Về quyền mặc định', `Dùng lại quyền có sẵn cho mọi tài khoản ${VAI[x.id]}?`, 'Về mặc định')) lam(() => luuQuyen(x.id, Object.fromEntries(QUYEN.map(([k]) => [k, macDinh(x.id, k)]))), 'Đã về mặc định'); },
  themBCN: () => suaBCN(), suaBCN: x => suaBCN(D.bcn.find(b => b.id === x.id)),
  datLaiMK: async x => { const b = D.bcn.find(y => y.id === x.id); if (await hoi('Đặt lại mật khẩu', `Tạo mật khẩu tạm mới cho ${b.ho_ten}? Người này bị thoát khỏi mọi máy và phải đổi mật khẩu mới thì mới xem được dữ liệu.`, 'Đặt lại')) { let r; if (await lam(async () => { r = await api.tk('dat-lai', { id: b.id }); thayDong('bcn', r.dong); })) baoTK('Đã đặt lại mật khẩu', r.dong, r.mat_khau); } },
  xoaBCN: async x => { const b = D.bcn.find(y => y.id === x.id); if (await hoi('Xóa tài khoản', `Xóa tài khoản của ${b.ho_ten}? Người này không đăng nhập được nữa. Dữ liệu họ đã nhập vẫn còn. Không khôi phục được.`, 'Xóa tài khoản', 1)) lam(async () => { await api.tk('xoa', { id: b.id }); D.bcn = D.bcn.filter(y => y.id !== b.id); }, 'Đã xóa tài khoản'); },
  saoLuu: () => lam(() => ghiXuat('sao_luu', 0, 'sao-luu-clb', Object.fromEntries(BANG.map(b => { const k = Object.keys(D[b][0] || { trong: 1 }); return [b, [k, ...D[b].map(r => k.map(x => typeof r[x] === 'object' && r[x] ? JSON.stringify(r[x]).slice(0, 32000) : r[x]))]]; }))), 'Đã tải bản sao lưu')
};
const C = {
  quyen: async (x, o) => {
    const bat = o.checked, q = Object.fromEntries(QUYEN.map(([k]) => [k, k === x.k ? bat : vtCo(x.id, k)])); o.disabled = true;
    try { await luuQuyen(x.id, q); bao(`Đã ${bat ? 'bật' : 'tắt'} ${QUYEN.find(y => y[0] === x.k)[1]} cho ${VAI[x.id]}`); ve(); $(`#quyen [data-k="${x.k}"]`)?.focus({ preventScroll: true }); } catch (l) { bao(dichLoi(l), 1); veQuyen(); }
  },
  zlMin: (x, o) => { const v = o.value.replace(/\D/g, ''); lam(() => suaZL({ quy_min: v }), v ? 'Đã lưu mức quỹ' : 'Đã bỏ mức quỹ').then(ok => { if (!ok) taiZL(); else veZL(); }); },
  zlNguoi: (x, o) => lam(() => suaZL({ [x.k]: o.value }), 'Đã lưu').then(ok => { if (!ok) taiZL(); }),
  batHoi: (x, o) => { const h = HQ.find(y => y.id === x.id); lam(async () => { HQ = await api.goi('zalo_hoi_luu', { p: { ...h, bat: o.checked } }); }, o.checked ? 'Đã bật' : 'Đã tắt').then(ok => { if (!ok) ve(); }); },
  zlBat: (x, o) => lam(async () => { if (x.k === 'bat_hoi' && o.checked) await batNghe(); await suaZL({ [x.k]: o.checked }); }, o.checked ? 'Đã bật' : 'Đã tắt').then(ok => { if (!ok) taiZL(); }),
  soDongD: (x, o) => { T.sl = +o.value; T.dtr = 1; luuCot(); veDon(); }, chonD: (x, o) => { o.checked ? T.chonD.add(x.id) : T.chonD.delete(x.id); veDon(); },
  chonHetD: (x, o) => { (T.sl ? locDon().slice((T.dtr - 1) * T.sl, T.dtr * T.sl) : locDon()).forEach(d => o.checked ? T.chonD.add(d.id) : T.chonD.delete(d.id)); veDon(); },
  soDong: (x, o) => { T.sl = +o.value; T.tr = 1; luuCot(); $('#bang').innerHTML = bangTV(); },
  cotTV: (x, o) => { o.checked ? T.anCot.delete(x.id) : T.anCot.add(x.id); luuCot(); $('#bang').innerHTML = bangTV(); },
  sapXep: (x, o) => { T.sort = o.value; T.chieu = o.value === 'cc' ? -1 : 1; T.tr = 1; $('#bang').innerHTML = bangTV(); },
  loc: (x, o) => { T[x.k] = o.value; T.tr = 1; if (trang === 'thanh-vien') { $('#bang').innerHTML = bangTV(); } else if (trang === 'tuyen') { T.dtr = 1; veDon(); } else if (x.k === 'skl') veDD(); else if (x.k === 'nkl') $('#bang').innerHTML = bangNK(); else if (x.k === 'gdl') $('#bang').innerHTML = bangGD(); else ve(); },
  loc0: (x, o) => { T.loc0[x.k] = o.value; $('#loc0').textContent = `Xem ${demLoc0()} người`; },
  chon1: (x, o) => { o.checked ? T.chon.add(x.id) : T.chon.delete(x.id); giuCuon(bangTV()); },
  chonHet: (x, o) => { (T.sl ? locTV().slice((T.tr - 1) * T.sl, T.tr * T.sl) : locTV()).forEach(t => o.checked ? T.chon.add(t.id) : T.chon.delete(t.id)); $('#bang').innerHTML = bangTV(); },
  ttViec: (x, o) => lam(async () => thayDong('cong_viec', await api.sua('cong_viec', x.id, { trang_thai: o.value })))
};
const I = { q: () => { T.tr = 1; $('#bang').innerHTML = bangTV(); }, dq: () => { T.dtr = 1; veDon(); }, skq: veDD, nk: () => { T.nkn = 50; $('#bang').innerHTML = bangNK(); }, gdq: () => { $('#bang').innerHTML = bangGD(); } };
document.addEventListener('click', ev => { const o = ev.target.closest('[data-a]'); if (o) { if (!toi || !chan(o.dataset.a)) { A[o.dataset.a]?.(o.dataset, o); doiNhe(o.dataset.a); } return; } if (document.body.classList.contains('mo-menu') && !ev.target.closest('.thanh')) document.body.classList.remove('mo-menu'); });
document.addEventListener('submit', ev => { if (ev.target.dataset.f !== 'timTV') return; ev.preventDefault(); Object.assign(T, { khoa: '', khoahoc: '', ban: '', cv: '', db: '', tt: '', tr: 1, q: ev.target.q.value.trim() }); di('thanh-vien'); });
document.addEventListener('change', ev => { const o = ev.target.closest('[data-c]'); if (!o) return; if (chan(o.dataset.c)) return ve(); C[o.dataset.c](o.dataset, o); });
document.addEventListener('input', ev => { const o = ev.target.closest('[data-i]'); if (o) { T[o.dataset.i] = o.value; I[o.dataset.i](); } });

/* ---------- Trang công khai ---------- */
const ngoai = (than, lop = '') => { document.body.classList.remove('tq', 'con'); document.body.classList.add('cong'); $('#app').innerHTML = `<div class="ngoai ${lop}"><div class="o">${than}</div></div>`; canDong(); };
const hieu = () => `<div class="co-quan">${dauTruong}</div>`;
// Ban Chủ nhiệm mở xem trang đăng ký thì có đường quay lại trang quản trị; sinh viên không thấy nút này
const nutVeQT = async () => THU || (await sb.auth.getSession()).data.session ? `<a class="lui-c" href="${e(goc())}#tuyen">${hinh('truoc')}Trang quản trị</a>` : '';
const guiNgoai = (f, lamGi) => { const b = $('button[type=submit]', f), l = $('.loi', f); f.onsubmit = async ev => { ev.preventDefault(); b.disabled = true; l.classList.add('an'); try { await lamGi(); } catch (x) { l.textContent = dichLoi(x); l.classList.remove('an'); } b.disabled = false; }; };
const trangThamGia = async () => {
  const c = await api.goi('thong_tin_cong_khai'), lui = await nutVeQT(); document.title = 'Đăng ký ' + c.ten_clb;
  if (!c.mo_tuyen) return ngoai(`${hieu()}${khauHieu(c.khau_hieu || SLOGAN)}<h1>CLB hiện chưa mở đăng ký</h1><p class="mo" style="margin-top:8px">Bạn theo dõi trang của CLB để biết đợt tuyển tiếp theo nhé.</p>${lui}`);
  // Mọi mục đều bắt buộc; máy chủ (nop_don) kiểm tra lại
  const muc = [{ k: 'ho_ten', n: 'Họ và tên', tt: 'autocomplete="name" maxlength="80"' }, { k: 'mssv', n: 'Mã sinh viên', goi: 'VD: DTC255320001', tt: 'maxlength="20" autocapitalize="characters"' }, { k: 'sdt', n: 'Số điện thoại', l: 'tel', goi: '10 chữ số', tt: 'autocomplete="tel" pattern="0[0-9]{9}" title="10 chữ số, bắt đầu bằng 0"' }, { k: 'email', n: 'Email', l: 'email', goi: 'VD: ten@gmail.com', tt: 'autocomplete="email" maxlength="120"' }, { k: 'chi_hoi', n: 'Lớp', goi: 'VD: CNTT K24B', tt: 'maxlength="60"' }, { k: 'lien_chi_hoi', n: 'Khoa', l: 'chon', ds: KHOA, trong: 'Chọn khoa' },
    { k: 'trinh_do', n: 'Trình độ tiếng Trung', l: 'chon', ds: TRINH_DO, trong: 'Chọn trình độ' }, ...(c.ban.length ? [{ k: 'ban_id', n: 'Ban muốn tham gia', l: 'chon', ds: c.ban.map(b => [b.id, b.ten]), trong: 'Chọn ban' }] : []), { k: 'ngay_sinh', n: 'Ngày sinh', l: 'date', tt: `max="${nay()}"` }, { k: 'gioi_tinh', n: 'Giới tính', l: 'chon', ds: ['Nam', 'Nữ', 'Khác'], trong: 'Chọn' }, { k: 'dan_toc', n: 'Dân tộc', goi: 'VD: Kinh', tt: 'list="ds-dt" maxlength="30" autocomplete="off"' }, { k: 'ly_do', n: 'Vì sao bạn muốn tham gia?', l: 'dai', ca: 1, tt: 'maxlength="1000" rows="2"' }].map(f => ({ ...f, bb: 1 }));
  const dy = { k: 'dong_y', n: 'Tôi đồng ý để Ban Chủ nhiệm dùng thông tin này để quản lý và liên hệ hoạt động CLB. *', l: 'tich', bb: 1, ca: 1 }, tr = [...muc, dy];
  const khung = than => ngoai(`${canhCLB(c.ten_clb, c.khau_hieu, c.ban)}<section class="dk-form">${lui}${than}</section>`, 'dk');
  khung(`<h1>Đăng ký tham gia</h1><p class="mo">${e(c.loi_moi)}</p><form><div class="bieu">${[...muc, dy].map(f => oNhap(f)).join('')}</div><datalist id="ds-dt">${DAN_TOC.map(x => `<option value="${x}">`).join('')}</datalist><p class="loi an" role="alert"></p><button class="nut chinh" type="submit">Gửi đăng ký${hinh('di')}</button></form>`);
  const f = $('form');
  guiNgoai(f, async () => { const v = docForm(f, tr); delete v.dong_y; const thieu = muc.find(x => !v[x.k]); if (thieu) { f.elements[thieu.k].focus(); throw new Error(`Vui lòng điền mục ${thieu.n}.`); } v.dan_toc = DAN_TOC.find(x => khongDau(x) === khongDau(v.dan_toc).replace(/^h.?mong$/, 'mong')) || v.dan_toc; await api.goi('nop_don', { p: v }); khung(`<div class="dk-xong">${hinh('xong')}<h1>Đã nhận đơn của bạn</h1><p>Ban Chủ nhiệm sẽ liên hệ qua số <b>${e(v.sdt)}</b>.</p><button class="nut" data-a="taiLaiTrang">${hinh('truoc')}Về trang đăng ký</button></div>`); scrollTo(0, 0); });
};
const trangDiemDanh = q => {
  let cu = ''; try { cu = localStorage.mssv || ''; } catch {}
  ngoai(`${hieu()}${khauHieu(SLOGAN)}<h1>Điểm danh</h1><form style="margin-top:14px"><label class="nhan">Mã sinh viên<input name="m" required maxlength="20" value="${e(cu)}" autocomplete="off" autocapitalize="characters" style="width:100%;margin-top:5px"></label><p class="loi an" role="alert"></p><button class="nut chinh" type="submit" style="width:100%;margin-top:14px">Điểm danh</button></form>`, 'dn');
  const f = $('form'); guiNgoai(f, async () => { const m = f.elements.m.value.trim().toUpperCase(); const t = await api.goi('diem_danh_qr', { p_sk: q.get('dd'), p_ma: q.get('ma'), p_mssv: m }); try { localStorage.mssv = m; } catch {} ngoai(`${hieu()}<h1>Đã điểm danh</h1><p style="margin-top:8px">${e(m)} có mặt tại ${e(t)}.</p><button class="nut" style="margin-top:16px;width:100%" data-a="taiLaiTrang">${hinh('truoc')}Quay lại</button>`, 'dn'); });
};
// Trang đăng nhập chia đôi: trái giới thiệu, phải là form
// Dòng Ban Chấp hành luôn nằm trên một hàng: tính cỡ chữ theo bề rộng khung (điện thoại hẹp thì để hai hàng)
const vuaDong = () => document.querySelectorAll('.mot-dong').forEach(d => {
  d.style.fontSize = d.style.whiteSpace = ''; if (innerWidth <= 820) return;
  d.style.whiteSpace = 'nowrap'; d.style.width = 'max-content'; d.style.fontSize = '20px'; const r = d.getBoundingClientRect().width; d.style.width = '';
  if (r) d.style.fontSize = Math.min(17, Math.floor(d.parentElement.clientWidth / r * 200 - .5) / 10) + 'px';
});
const canDong = () => { vuaDong(); document.fonts?.ready.then(vuaDong); document.fonts?.load('600 16px "Roboto Condensed"', 'Ấ').then(vuaDong).catch(() => {}); };
addEventListener('resize', vuaDong);
const chiaDoi = than => { document.body.classList.remove('tq', 'con', 'cong');
  $('#app').innerHTML = `<div class="nen-dn"><div class="doi"><section class="gt">${dauTruong}
  <div class="ten-ht"><p class="vien">Dành cho Ban Chủ nhiệm</p><h1><span>Hệ thống quản trị</span> <span>câu lạc bộ</span></h1>${khauHieu(SLOGAN)}<p class="mt">Một không gian làm việc tập trung cho Ban Chủ nhiệm: quản lý thành viên, tổ chức sinh hoạt và theo dõi quỹ câu lạc bộ.</p><ul><li>${hinh('thanh-vien')}Thành viên</li><li>${hinh('su-kien')}Điểm danh</li><li>${hinh('quy')}Quỹ CLB</li></ul></div>
  <footer>${hinh('o_khoa')}Truy cập có phân quyền cho từng tài khoản. ${PHIEN_BAN}</footer></section><main class="vao"><div>${than}</div></main></div></div>`;
  canDong();
};
const trangDangNhap = tb => {
  chiaDoi(`<p class="muc">Đăng nhập hệ thống</p><h2>Chào mừng trở lại <span aria-hidden="true">👋</span></h2><p class="mo">Nhập tài khoản đã được Chủ nhiệm cấp để vào hệ thống.</p>${tb ? `<p class="loi" style="margin:0 0 16px">${e(tb)}</p>` : ''}<form><label class="nhan" for="em">Tên đăng nhập hoặc email</label><div class="o-bt">${hinh('nguoi')}<input id="em" name="em" required autocomplete="username" autocapitalize="none" placeholder="Ví dụ: duchieu"></div><label class="nhan" for="mk">Mật khẩu</label><div class="o-bt mk">${hinh('o_khoa')}<input id="mk" name="mk" type="password" required autocomplete="current-password" placeholder="Nhập mật khẩu"><button type="button" data-a="hienMK">Hiện</button></div><p class="quen"><button type="button" class="lk" id="quen">Quên mật khẩu?</button></p><p class="loi an" role="alert"></p><button class="nut chinh" type="submit">Đăng nhập ${hinh('di')}</button></form><div class="luu-y">${hinh('o_khoa')}<div><b>Bảo vệ tài khoản</b><p>Không chia sẻ mật khẩu cho người khác. Nếu không đăng nhập được, nhờ Chủ nhiệm đặt lại mật khẩu.</p></div></div>`);
  const f = $('form'); guiNgoai(f, async () => { const t = f.elements.em.value.trim(), mk = f.elements.mk.value; kq(await sb.auth.setSession(await api.tk('dang-nhap', { ten: t, mk }))); ghiThaoTac(true); await vao(); });
  $('#quen').onclick = async () => { const em = f.elements.em; if (!em.value.includes('@')) { em.focus(); return bao('Nhập email của tài khoản để nhận đường dẫn. Tài khoản không có email thì nhờ Chủ nhiệm đặt lại mật khẩu.', 1); } const { error } = await sb.auth.resetPasswordForEmail(em.value.trim(), { redirectTo: goc() }); error ? bao(dichLoi(error), 1) : bao('Nếu email có tài khoản, đường dẫn đặt lại mật khẩu đã được gửi.'); };
};
const vao = async () => {
  if (!THU) {
    const { data: { session: s } } = await sb.auth.getSession(); if (!s) return trangDangNhap();
    if (boMay()) { await sb.auth.signOut({ scope: 'local' }).catch(() => {}); try { localStorage.removeItem('thaoTac'); } catch {} return trangDangNhap('Bạn đã lâu không dùng nên web tự đăng xuất để bảo vệ dữ liệu. Đăng nhập lại để tiếp tục.'); }
    ghiThaoTac(true);
    const { error: hetPhien } = await sb.auth.getUser();
    if (hetPhien && [401, 403].includes(hetPhien.status)) { await sb.auth.signOut({ scope: 'local' }); return trangDangNhap('Phiên đăng nhập trên máy này đã kết thúc. Đăng nhập lại để tiếp tục.'); }
    const r = kq(await sb.rpc('tai_khoan_toi'));
    if (!r?.hoat_dong) { await sb.auth.signOut({ scope: 'local' }); return trangDangNhap('Tài khoản này chưa được cấp quyền Ban Chủ nhiệm.'); }
    toi = r; if (r.doi_mk) return trangDoiMK();
  }
  await taiHet(); if (THU) toi = D.bcn[0];
  docDuong(); try { ghiVet(sessionStorage.dangO || '', 0); } catch {} ve();
};
(async () => {
  try { document.documentElement.dataset.nen = localStorage.nen || ''; } catch {}
  const q = new URLSearchParams(location.search);
  // Không cho trang khác nhúng web này vào khung để lừa bấm
  if (window.top !== window.self) { ngoai('<h1>Không mở được trong khung</h1><p style="margin:8px 0 14px">Để bảo vệ tài khoản, hãy mở web trong cửa sổ riêng.</p><p><a href="https://clbtiengtrungictu.github.io/" target="_blank" rel="noopener">Mở clbtiengtrungictu.github.io</a></p>', 'dn'); return; }
  try {
    if (!THU) {
      if (/^sb_secret_/.test(CH.SUPABASE_KEY)) throw new Error('config.js đang chứa khóa bí mật. Hãy thay bằng khóa publishable và thu hồi khóa vừa dán trong Supabase.');
      if (!window.supabase) throw new Error('Không tải được thư viện kết nối. Kiểm tra mạng rồi tải lại trang.');
      sb = window.supabase.createClient(CH.SUPABASE_URL, CH.SUPABASE_KEY);
      sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setTimeout(() => doiMK(true), 600); if (ev === 'SIGNED_OUT' && toi) location.reload(); });
    }
    if (q.has('tham-gia')) await trangThamGia(); else if (q.has('dd')) trangDiemDanh(q); else { await vao(); if (q.has('cai')) { history.replaceState(null, '', location.pathname + location.hash); if (!laUD()) themUD(); } }
  } catch (x) { ngoai(`<h1>Chưa mở được trang</h1><p class="loi">${e(dichLoi(x))}</p><button class="nut" style="margin-top:14px" data-a="taiLaiTrang">Tải lại</button>`, 'dn'); }
})();
})();
