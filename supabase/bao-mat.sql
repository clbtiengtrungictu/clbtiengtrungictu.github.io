
-- ---------- 8. TĂNG BẢO MẬT (OWASP Top 10) ----------
-- Gắn quyền với mã người dùng của Supabase, không chỉ với email; phiên đã thoát thì mất quyền ngay
alter table public.bcn add column if not exists uid uuid;
create unique index if not exists bcn_uid_key on public.bcn (uid);
create or replace function public.tg_gan_uid() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.uid := (select u.id from auth.users u where lower(u.email) = lower(new.email) limit 1);
  return new;
end $$;
drop trigger if exists gan_uid on public.bcn;
create trigger gan_uid before insert or update on public.bcn for each row execute function public.tg_gan_uid();
alter table public.bcn disable trigger nhat_ky;
update public.bcn set uid = null;
alter table public.bcn enable trigger nhat_ky;

create or replace function public.vai_tro_toi() returns text
language sql stable security definer set search_path = '' as $$
  select b.vai_tro from public.bcn b
  where b.uid = auth.uid() and b.hoat_dong and not b.doi_mk
    and exists (select 1 from auth.sessions s where s.id = nullif(auth.jwt() ->> 'session_id', '')::uuid and s.user_id = b.uid)
$$;
create or replace function public.duoc_quan_ly_quy() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bcn b
    where b.uid = auth.uid() and public.vai_tro_toi() is not null and (b.vai_tro = 'chu_nhiem' or b.quan_ly_quy))
$$;
create or replace function public.tai_khoan_toi() returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(b) - 'uid' from public.bcn b where b.uid = auth.uid()
$$;
create or replace function public.sua_ten_toi(p_ten text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.bcn;
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if length(btrim(coalesce(p_ten, ''))) not between 2 and 80 then raise exception 'Họ tên dài từ 2 đến 80 ký tự'; end if;
  update public.bcn set ho_ten = btrim(p_ten) where uid = auth.uid() returning * into r;
  return to_jsonb(r) - 'uid';
end $$;

-- Thoát mọi phiên của một người, chỉ hàm máy chủ gọi được
create or replace function public.thoat_het(p_uid uuid) returns void
language sql security definer set search_path = '' as $$ delete from auth.sessions where user_id = p_uid $$;

-- Người ghi luôn là người đang đăng nhập, web không tự khai được
create or replace function public.tg_nguoi_ghi() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.nguoi_ghi := case when tg_op = 'UPDATE' then old.nguoi_ghi else lower(auth.jwt() ->> 'email') end;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['diem_danh','dong_quy','giao_dich'] loop
    execute format('drop trigger if exists nguoi_ghi on public.%I', t);
    execute format('create trigger nguoi_ghi before insert or update on public.%I for each row execute function public.tg_nguoi_ghi()', t);
  end loop;
end $$;

-- Giới hạn theo địa chỉ mạng. Địa chỉ được băm cùng khóa bí mật, không lưu bản gốc
create or replace function public.khoa_ip() returns text
language plpgsql stable security definer set search_path = '' as $$
declare h jsonb := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::jsonb; k text;
begin
  select b.khoa into k from public.bi_mat b where b.id = 1;
  return left(encode(sha256(convert_to(k || coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1), '?'), 'UTF8')), 'hex'), 24);
end $$;
create or replace function public.qua_nhieu(p_khoa text, p_toi_da int, p_phut int) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) >= p_toi_da from public.thu_dang_nhap where khoa = p_khoa and luc > now() - make_interval(mins => p_phut)
$$;
-- Báo lỗi mà vẫn lưu được số lần thử (raise exception sẽ hủy luôn phần đếm)
create or replace function public.bao_loi(p_loi text, p_ma int default 400) returns text
language plpgsql set search_path = '' as $$
begin perform set_config('response.status', p_ma::text, true); return p_loi; end $$;

drop function if exists public.nop_don(jsonb);
create function public.nop_don(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_mssv text := upper(btrim(coalesce(p ->> 'mssv', ''))); v_ten text := btrim(coalesce(p ->> 'ho_ten', ''));
  v_sdt text := regexp_replace(coalesce(p ->> 'sdt', ''), '\D', '', 'g'); v_ip text := 'don:' || public.khoa_ip();
begin
  if not (select mo_tuyen from public.cai_dat where id = 1) then return public.bao_loi('CLB hiện chưa mở đăng ký'); end if;
  if public.qua_nhieu(v_ip, 60, 60) or (select count(*) from public.don_dang_ky where created_at > now() - interval '1 hour') >= 200 then
    return public.bao_loi('Đang có quá nhiều lượt đăng ký, vui lòng thử lại sau', 429);
  end if;
  insert into public.thu_dang_nhap (khoa) values (v_ip);
  if length(p::text) > 5000 then return public.bao_loi('Nội dung quá dài'); end if;
  if v_mssv !~ '^[A-Z0-9]{5,20}$' then return public.bao_loi('Mã sinh viên chưa đúng'); end if;
  if length(v_ten) not between 2 and 80 or v_ten ~ '[<>]' then return public.bao_loi('Họ tên chưa đúng'); end if;
  if v_sdt !~ '^0\d{9}$' then return public.bao_loi('Số điện thoại gồm 10 chữ số, bắt đầu bằng 0'); end if;
  if length(coalesce(p ->> 'email', '')) > 120 or coalesce(btrim(p ->> 'email'), '') !~ '^([^@\s<>]+@[^@\s<>]+\.[^@\s<>]+)?$' then return public.bao_loi('Email chưa đúng'); end if;
  if coalesce(p ->> 'ngay_sinh', '') !~ '^(\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01]))?$' then return public.bao_loi('Ngày sinh chưa đúng'); end if;
  if coalesce(p ->> 'gioi_tinh', '') not in ('', 'Nam', 'Nữ', 'Khác') or length(coalesce(p ->> 'chi_hoi', '')) > 60 or length(coalesce(p ->> 'lien_chi_hoi', '')) > 80
    or length(coalesce(p ->> 'trinh_do', '')) > 30 or length(coalesce(p ->> 'dan_toc', '')) > 30 or length(coalesce(p ->> 'ly_do', '')) > 1000
    or (coalesce(p ->> 'ban_id', '') <> '' and not exists (select 1 from public.ban b where b.id::text = p ->> 'ban_id')) then return public.bao_loi('Thông tin chưa hợp lệ'); end if;
  if exists (select 1 from public.don_dang_ky where mssv = v_mssv and trang_thai = 'Chờ duyệt')
     or exists (select 1 from public.thanh_vien where mssv = v_mssv and deleted_at is null and trang_thai <> 'Đã rời') then
    return public.bao_loi('Mã sinh viên này đã có đơn hoặc đã ở trong CLB. Vui lòng liên hệ Ban Chủ nhiệm');
  end if;
  insert into public.don_dang_ky (mssv, ho_ten, ngay_sinh, gioi_tinh, dan_toc, chi_hoi, lien_chi_hoi, sdt, email, trinh_do, ban_id, ly_do)
  values (v_mssv, v_ten, nullif(p ->> 'ngay_sinh', '')::date, nullif(p ->> 'gioi_tinh', ''), nullif(btrim(p ->> 'dan_toc'), ''),
    nullif(btrim(p ->> 'chi_hoi'), ''), nullif(p ->> 'lien_chi_hoi', ''), v_sdt, nullif(btrim(p ->> 'email'), ''),
    nullif(p ->> 'trinh_do', ''), nullif(p ->> 'ban_id', '')::uuid, nullif(btrim(p ->> 'ly_do'), ''));
  return 'xong';
exception when datetime_field_overflow then return public.bao_loi('Ngày sinh chưa đúng');
end $$;

-- Mã QR: SHA-256 thay MD5
create or replace function public.tinh_ma(p_sk uuid, p_lui int) returns text
language sql stable security definer set search_path = '' as $$
  select left(encode(sha256(convert_to(b.khoa || '|' || p_sk::text || '|' || (floor(extract(epoch from now()) / 60)::bigint - p_lui)::text || '|' || b.khoa, 'UTF8')), 'hex'), 16)
  from public.bi_mat b where b.id = 1
$$;
create or replace function public.diem_danh_qr(p_sk uuid, p_ma text, p_mssv text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_sk public.su_kien; v_tv uuid; v_ip text := 'qr:' || public.khoa_ip();
begin
  if public.qua_nhieu(v_ip, 60, 10) then return public.bao_loi('Nhập sai quá nhiều lần. Hãy báo Ban Chủ nhiệm điểm danh giúp', 429); end if;
  select * into v_sk from public.su_kien where id = p_sk and deleted_at is null;
  if v_sk.id is null or not v_sk.mo_diem_danh then return public.bao_loi('Sự kiện này chưa mở hoặc đã đóng điểm danh'); end if;
  if p_ma is null or p_ma not in (public.tinh_ma(p_sk,0), public.tinh_ma(p_sk,1), public.tinh_ma(p_sk,2), public.tinh_ma(p_sk,3)) then
    insert into public.thu_dang_nhap (khoa) values (v_ip);
    return public.bao_loi('Mã QR đã hết hạn. Hãy quét lại mã đang chiếu trên màn hình');
  end if;
  select id into v_tv from public.thanh_vien
    where mssv = upper(btrim(p_mssv)) and deleted_at is null and trang_thai = 'Hoạt động';
  if v_tv is null then
    insert into public.thu_dang_nhap (khoa) values (v_ip);
    return public.bao_loi('Không tìm thấy mã sinh viên này. Hãy báo Ban Chủ nhiệm điểm danh giúp');
  end if;
  insert into public.diem_danh (su_kien_id, thanh_vien_id, trang_thai, hinh_thuc, nguoi_ghi)
    values (p_sk, v_tv, 'co_mat', 'QR', null)
    on conflict (su_kien_id, thanh_vien_id) do update set trang_thai = 'co_mat', hinh_thuc = 'QR', luc = now()
      where public.diem_danh.trang_thai <> 'co_mat';
  return v_sk.ten;
end $$;

-- Ghi lại mỗi lần tải danh sách, sổ quỹ hoặc bản sao lưu về máy
create or replace function public.ghi_xuat(p_loai text, p_so int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if p_loai not in ('thanh_vien', 'giao_dich', 'sao_luu') then raise exception 'Không hợp lệ'; end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) values (lower(auth.jwt() ->> 'email'), 'Tải về',
    case p_loai when 'sao_luu' then 'cai_dat' else p_loai end, case p_loai when 'sao_luu' then 'Bản sao lưu toàn bộ' else greatest(p_so, 0) || ' dòng' end);
end $$;

-- Quyền gọi hàm: mặc định khóa hết, chỉ mở đúng hàm cần dùng
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
do $$ declare f text; begin
  foreach f in array array['tg_gan_uid()','tg_nguoi_ghi()','khoa_ip()','qua_nhieu(text,int,int)','bao_loi(text,int)','thoat_het(uuid)','tinh_ma(uuid,int)','nop_don(jsonb)','diem_danh_qr(uuid,text,text)','ghi_xuat(text,int)','vai_tro_toi()','duoc_quan_ly_quy()','tai_khoan_toi()','sua_ten_toi(text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['vai_tro_toi()','duoc_quan_ly_quy()','tai_khoan_toi()','sua_ten_toi(text)','ghi_xuat(text,int)'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['nop_don(jsonb)','diem_danh_qr(uuid,text,text)'] loop
    execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop;
  if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.thoat_het(uuid) to service_role; end if;
  if exists (select 1 from public.bcn where vai_tro = 'chu_nhiem' and hoat_dong) and not exists (select 1 from public.bcn where vai_tro = 'chu_nhiem' and hoat_dong and uid is not null) then
    raise exception 'Chưa có Chủ nhiệm nào khớp với tài khoản đăng nhập. Tạo người dùng trong Authentication trước rồi chạy lại.';
  end if;
end $$;
notify pgrst, 'reload schema';
