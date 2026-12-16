// Hàm máy chủ quản lý tài khoản Ban Chủ nhiệm. Triển khai ở Supabase > Edge Functions, tên "tai-khoan", tắt Verify JWT.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const HAN_NGAY = 7, WEB = 'https://clbtiengtrungictu.github.io', U = Deno.env.get('SUPABASE_URL')!;
const khoa = (moi: string, cu: string) => { try { const k = JSON.parse(Deno.env.get(moi) ?? ''); return k.default ?? Object.values(k)[0]; } catch { return Deno.env.get(cu)!; } };
const PUB = khoa('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY'), SEC = khoa('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
const tuyChon = { auth: { persistSession: false, autoRefreshToken: false } };
const qt = createClient(U, SEC, tuyChon);
const H = { 'Access-Control-Allow-Origin': WEB, 'Vary': 'Origin', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-supabase-api-version', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
class Loi extends Error { constructor(m: string, public ma = 400) { super(m); } }
const can = (dk: unknown, m: string, ma = 400) => { if (!dk) throw new Loi(m, ma); };

// Tối đa 8 lần sai trong 10 phút cho mỗi tên, 40 lần cho mỗi địa chỉ mạng
const kiemThu = async (k: string, toiDa = 8) => {
  const tu = new Date(Date.now() - 6e5).toISOString();
  const { count, error } = await qt.from('thu_dang_nhap').select('id', { count: 'exact', head: true }).eq('khoa', k).gte('luc', tu);
  if (error) throw error;
  can((count ?? 0) < toiDa, 'Nhập sai quá nhiều lần. Chờ 10 phút rồi thử lại.', 429); return count ?? 0;
};
// Địa chỉ mạng được băm cùng khóa bí mật, không lưu bản gốc
const khoaMang = async (req: Request) => {
  const ip = req.headers.get('cf-connecting-ip') ?? (req.headers.get('x-forwarded-for') ?? '?').split(',')[0].trim();
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(SEC + ip))); return 'ip:' + [...h].slice(0, 12).map((x) => x.toString(16).padStart(2, '0')).join('');
};
const ghiNK = (email: string | null, hanh_dong: string, doi_tuong: string) => qt.from('nhat_ky').insert({ email, hanh_dong, bang: 'bcn', doi_tuong });
// Mật khẩu tạm ngẫu nhiên 12 ký tự, bỏ các chữ dễ nhầm như O và 0
const mkTam = () => {
  const ngau = (c: string) => { const m = 256 - (256 % c.length); for (;;) { const x = crypto.getRandomValues(new Uint8Array(1))[0]; if (x < m) return c[x % c.length]; } };
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ', B = 'abcdefghijkmnpqrstuvwxyz', C = '23456789', nhom = (bo: string[]) => bo.map(ngau).join('');
  return `${nhom([A, B, C, B])}-${nhom([B, A, B, C])}@${nhom([C, B])}`;
};
const ghiSai = async (k: string | string[]) => { await qt.from('thu_dang_nhap').insert([k].flat().map((khoa) => ({ khoa }))); await qt.from('thu_dang_nhap').delete().lt('luc', new Date(Date.now() - 864e5).toISOString()); };
const dungMK = async (email: string, password: string) => (await createClient(U, PUB, tuyChon).auth.signInWithPassword({ email, password })).data.session;
const timUid = async (email: string) => {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await qt.auth.admin.listUsers({ page, perPage: 200 }); if (error) throw error;
    const u = data.users.find((x) => x.email?.toLowerCase() === email); if (u) return u.id; if (data.users.length < 200) return null;
  }
  return null;
};
const thoatHet = async (p_uid: string) => { const { error } = await qt.rpc('thoat_het', { p_uid }); if (error) throw error; };
const hanMoi = () => new Date(Date.now() + HAN_NGAY * 864e5).toISOString();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: H });
  const tra = (d: unknown, ma = 200) => new Response(JSON.stringify(d), { status: ma, headers: H });
  try {
    can(req.method === 'POST', 'Không hỗ trợ', 405);
    const nguon = req.headers.get('Origin'); can(!nguon || nguon === WEB, 'Nguồn không hợp lệ.', 403); can(Number(req.headers.get('content-length') ?? 0) < 10000, 'Nội dung quá dài.', 413);
    const b = await req.json().catch(() => ({})), chu = (k: string) => String(b[k] ?? '').trim();

    if (b.viec === 'dang-nhap') {
      const ten = chu('ten').toLowerCase(), mk = String(b.mk ?? ''); can(ten && mk && ten.length <= 120 && mk.length <= 200, 'Nhập tên đăng nhập và mật khẩu');
      const mang = await khoaMang(req); await kiemThu(mang, 40); const sai = await kiemThu('dn:' + ten);
      const { data: t } = await qt.from('bcn').select('email, ho_ten').eq(ten.includes('@') ? 'email' : 'ten_dang_nhap', ten).eq('hoat_dong', true).maybeSingle();
      // Tên không có thật vẫn thử mật khẩu với địa chỉ giả, để thời gian trả lời không lộ tên nào tồn tại
      const s = await dungMK(t?.email ?? 'khong-co@taikhoan.invalid', mk);
      if (!t || !s) { await ghiSai(['dn:' + ten, mang]); if (t && sai === 7) await ghiNK(null, 'Khóa tạm 10 phút do nhập sai mật khẩu', t.ho_ten); throw new Loi('Tên đăng nhập hoặc mật khẩu chưa đúng.', 401); }
      await ghiNK(t.email, 'Đăng nhập', t.ho_ten);
      return tra({ access_token: s.access_token, refresh_token: s.refresh_token });
    }

    // Các việc còn lại cần đăng nhập
    const au = req.headers.get('Authorization') ?? '', { data: { user } } = await qt.auth.getUser(au.replace(/^Bearer /i, ''));
    can(user?.email, 'Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const toiEmail = user!.email!.toLowerCase(), { data: toi } = await qt.from('bcn').select('*').eq('email', toiEmail).maybeSingle();
    can(toi?.hoat_dong, 'Tài khoản không có quyền.', 403);

    if (b.viec === 'doi-mat-khau') {
      const moi = String(b.moi ?? '');
      can(moi.length >= 6 && moi.length <= 72 && /\p{Lu}/u.test(moi) && /\p{Ll}/u.test(moi) && /[^\p{L}\p{N}\s]/u.test(moi), 'Mật khẩu mới cần ít nhất 6 ký tự, có chữ in hoa, chữ thường và ký tự đặc biệt.');
      can(moi.toLowerCase() !== toi.ten_dang_nhap && moi.toLowerCase() !== toiEmail, 'Mật khẩu không được trùng tên đăng nhập hoặc email.');
      if (toi.doi_mk) can(new Date(toi.mk_tam_den) > new Date(), 'Mật khẩu tạm đã hết hạn. Nhờ Chủ nhiệm đặt lại.', 403);
      else { await kiemThu('mk:' + toi.id); if (!(await dungMK(toiEmail, String(b.cu ?? '')))) { await ghiSai('mk:' + toi.id); throw new Loi('Mật khẩu hiện tại chưa đúng.'); } }
      const { error } = await qt.auth.admin.updateUserById(user!.id, { password: moi }); if (error) throw error;
      await thoatHet(user!.id);
      const r = await qt.from('bcn').update({ doi_mk: false, mk_tam_den: null }).eq('id', toi.id); if (r.error) throw r.error;
      return tra({ xong: true });
    }

    // Chỉ Chủ nhiệm. Ghi bảng bằng quyền của chính người đó để nhật ký đúng tên.
    can(toi.vai_tro === 'chu_nhiem' && !toi.doi_mk, 'Chỉ Chủ nhiệm được quản lý tài khoản.', 403);
    const db = createClient(U, PUB, { ...tuyChon, global: { headers: { Authorization: au } } });

    if (b.viec === 'tao') {
      const ten = chu('ten_dang_nhap').toLowerCase(), em = chu('email').toLowerCase(), ho = chu('ho_ten');
      can(ho && ho.length <= 80, 'Nhập họ tên.'); can(ten || em, 'Nhập tên đăng nhập hoặc email.');
      can(!ten || /^[a-z0-9._]{3,30}$/.test(ten), 'Tên đăng nhập dài 3 đến 30 ký tự, chỉ gồm chữ thường không dấu, số, dấu chấm, gạch dưới.');
      can(!em || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em), 'Email chưa đúng.'); can(['chu_nhiem', 'pho', 'uy_vien'].includes(b.vai_tro), 'Chọn quyền.');
      if (ten) { const { data } = await qt.from('bcn').select('id').eq('ten_dang_nhap', ten).maybeSingle(); can(!data, 'Tên đăng nhập này đã có người dùng.'); }
      const email = em || `${ten}@taikhoan.invalid`;
      { const { data } = await qt.from('bcn').select('id').eq('email', email).maybeSingle(); can(!data, 'Email này đã có tài khoản.'); }
      const mk = mkTam(), { data: m, error } = await qt.auth.admin.createUser({ email, password: mk, email_confirm: true });
      if (error) throw new Loi(/already|exists/i.test(error.message) ? 'Email này đã có tài khoản đăng nhập trong Supabase.' : error.message);
      const r = await db.from('bcn').insert({ ho_ten: ho, email, ten_dang_nhap: ten || null, vai_tro: b.vai_tro, quan_ly_quy: !!b.quan_ly_quy, doi_mk: true, mk_tam_den: hanMoi() }).select().single();
      if (r.error) { await qt.auth.admin.deleteUser(m.user.id); throw r.error; }
      return tra({ dong: r.data, mat_khau: mk });
    }

    const { data: ai } = await qt.from('bcn').select('*').eq('id', chu('id')).maybeSingle();
    can(ai, 'Không tìm thấy tài khoản.'); can(ai.id !== toi.id, 'Không làm việc này với tài khoản của chính bạn.');
    if (b.viec === 'dat-lai') {
      const r = await db.from('bcn').update({ doi_mk: true, mk_tam_den: hanMoi() }).eq('id', ai.id).select().single(); if (r.error) throw r.error;
      const mk = mkTam(), uid = await timUid(ai.email), k = uid ? await qt.auth.admin.updateUserById(uid, { password: mk }) : await qt.auth.admin.createUser({ email: ai.email, password: mk, email_confirm: true });
      if (k.error) throw k.error;
      if (uid) await thoatHet(uid); else await qt.from('bcn').update({ uid: null }).eq('id', ai.id); // gắn lại mã người dùng mới
      return tra({ dong: r.data, mat_khau: mk });
    }
    if (b.viec === 'xoa') {
      const r = await db.from('bcn').delete().eq('id', ai.id).select('id'); if (r.error) throw r.error; can(r.data.length, 'Không xóa được.');
      const uid = await timUid(ai.email); if (uid) { const x = await qt.auth.admin.deleteUser(uid); if (x.error) throw x.error; }
      return tra({ xong: true });
    }
    throw new Loi('Không rõ việc cần làm.');
  } catch (x) {
    if (!(x instanceof Loi)) console.error(x);
    return tra({ loi: x instanceof Loi ? x.message : /ít nhất một Chủ nhiệm/.test((x as Error)?.message) ? (x as Error).message : 'Máy chủ gặp lỗi. Thử lại sau.' }, x instanceof Loi ? x.ma : 500);
  }
});
