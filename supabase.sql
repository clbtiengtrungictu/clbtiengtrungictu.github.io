-- ============================================================
--  CLB TIẾNG TRUNG ICTU - CƠ SỞ DỮ LIỆU
--  Cách dùng: Supabase > SQL Editor > dán toàn bộ > sửa email > Run
--  Chạy lại nhiều lần không mất dữ liệu.
-- ============================================================

-- >>> SỬA 2 DÒNG NÀY: email đăng nhập và họ tên của bạn <<<
select set_config('clb.email', 'THAY_EMAIL_CUA_BAN', false);
select set_config('clb.ho_ten', 'Chủ nhiệm CLB', false);

do $$ begin
  if current_setting('clb.email') not like '%@%' then
    raise exception 'Chưa sửa email ở dòng đầu file. Thay THAY_EMAIL_CUA_BAN bằng email của bạn rồi chạy lại.';
  end if;
end $$;

-- ---------- 1. BẢNG ----------
create table if not exists public.bcn (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(btrim(email)) and email like '%@%'),
  ho_ten text not null default '',
  vai_tro text not null default 'uy_vien' check (vai_tro in ('chu_nhiem','pho','uy_vien')),
  quan_ly_quy boolean not null default false,
  hoat_dong boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.cai_dat (
  id int primary key default 1 check (id = 1),
  ten_clb text not null default 'CLB Tiếng Trung',
  khau_hieu text not null default 'ICC - 共同发展，共创辉煌。',
  mo_tuyen boolean not null default false,
  loi_moi text not null default 'Điền thông tin bên dưới, Ban Chủ nhiệm sẽ liên hệ với bạn.'
);

create table if not exists public.ban (
  id uuid primary key default gen_random_uuid(),
  ten text not null unique,
  mo_ta text not null default '',
  truong_ban_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.thanh_vien (
  id uuid primary key default gen_random_uuid(),
  mssv text not null unique check (mssv = upper(btrim(mssv)) and mssv <> ''),
  ho_ten text not null check (btrim(ho_ten) <> ''),
  ngay_sinh date,
  gioi_tinh text,
  dan_toc text,
  chi_hoi text,
  lien_chi_hoi text,
  chuc_vu text not null default 'Thành viên',
  sdt text,
  email text,
  ban_id uuid references public.ban(id) on delete set null,
  trang_thai text not null default 'Hoạt động' check (trang_thai in ('Hoạt động','Tạm nghỉ','Đã rời')),
  trinh_do text,
  ngay_tham_gia date,
  ghi_chu text,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ban_truong_ban_fk') then
    alter table public.ban add constraint ban_truong_ban_fk
      foreign key (truong_ban_id) references public.thanh_vien(id) on delete set null;
  end if;
end $$;

create table if not exists public.su_kien (
  id uuid primary key default gen_random_uuid(),
  ten text not null,
  loai text not null default 'Sinh hoạt',
  bat_dau timestamptz not null,
  ket_thuc timestamptz,
  dia_diem text,
  mo_ta text,
  tinh_chuyen_can boolean not null default true,
  mo_diem_danh boolean not null default false,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.diem_danh (
  id uuid primary key default gen_random_uuid(),
  su_kien_id uuid not null references public.su_kien(id) on delete cascade,
  thanh_vien_id uuid not null references public.thanh_vien(id) on delete cascade,
  trang_thai text not null default 'co_mat' check (trang_thai in ('co_mat','vang_phep','vang')),
  hinh_thuc text not null default 'BCN' check (hinh_thuc in ('BCN','QR')),
  luc timestamptz not null default now(),
  nguoi_ghi text default lower(auth.jwt() ->> 'email'),
  unique (su_kien_id, thanh_vien_id)
);

create table if not exists public.cong_viec (
  id uuid primary key default gen_random_uuid(),
  tieu_de text not null,
  mo_ta text,
  ban_id uuid references public.ban(id) on delete set null,
  phu_trach_id uuid references public.thanh_vien(id) on delete set null,
  su_kien_id uuid references public.su_kien(id) on delete set null,
  han date,
  uu_tien text not null default 'Thường' check (uu_tien in ('Thường','Gấp')),
  trang_thai text not null default 'Cần làm' check (trang_thai in ('Cần làm','Đang làm','Xong')),
  created_at timestamptz not null default now()
);

create table if not exists public.dot_thu (
  id uuid primary key default gen_random_uuid(),
  ten text not null,
  so_tien bigint not null check (so_tien > 0),
  han_nop date,
  ghi_chu text,
  created_at timestamptz not null default now()
);

alter table public.dot_thu add column if not exists ket_thuc boolean not null default false;

create table if not exists public.dong_quy (
  id uuid primary key default gen_random_uuid(),
  dot_thu_id uuid not null references public.dot_thu(id) on delete restrict,
  thanh_vien_id uuid references public.thanh_vien(id) on delete set null,
  so_tien bigint not null check (so_tien >= 0),
  hinh_thuc text not null default 'Tiền mặt' check (hinh_thuc in ('Tiền mặt','Chuyển khoản','Miễn')),
  ngay date not null default current_date,
  nguoi_ghi text default lower(auth.jwt() ->> 'email'),
  created_at timestamptz not null default now(),
  unique (dot_thu_id, thanh_vien_id)
);

create table if not exists public.giao_dich (
  id uuid primary key default gen_random_uuid(),
  loai text not null check (loai in ('Thu','Chi')),
  so_tien bigint not null check (so_tien > 0),
  ngay date not null default current_date,
  danh_muc text not null default 'Khác',
  noi_dung text not null,
  nguoi_ghi text default lower(auth.jwt() ->> 'email'),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.don_dang_ky (
  id uuid primary key default gen_random_uuid(),
  mssv text not null,
  ho_ten text not null,
  ngay_sinh date,
  gioi_tinh text,
  dan_toc text,
  chi_hoi text,
  lien_chi_hoi text,
  sdt text,
  email text,
  trinh_do text,
  ban_id uuid references public.ban(id) on delete set null,
  ly_do text,
  trang_thai text not null default 'Chờ duyệt' check (trang_thai in ('Chờ duyệt','Đã nhận','Từ chối')),
  ghi_chu text,
  created_at timestamptz not null default now()
);

create table if not exists public.nhat_ky (
  id uuid primary key default gen_random_uuid(),
  luc timestamptz not null default now(),
  email text,
  hanh_dong text not null,
  bang text not null,
  doi_tuong text,
  chi_tiet jsonb
);
create index if not exists nhat_ky_luc on public.nhat_ky (luc desc);
create index if not exists diem_danh_tv on public.diem_danh (thanh_vien_id);

-- Khóa bí mật để tạo mã QR, không ai đọc được từ web
create table if not exists public.bi_mat (
  id int primary key default 1 check (id = 1),
  khoa text not null
);
insert into public.bi_mat (id, khoa)
  values (1, gen_random_uuid()::text || gen_random_uuid()::text) on conflict (id) do nothing;

-- ---------- 2. HÀM KIỂM TRA QUYỀN ----------
create or replace function public.vai_tro_toi() returns text
language sql stable security definer set search_path = '' as $$
  select b.vai_tro from public.bcn b
  where b.email = lower(auth.jwt() ->> 'email') and b.hoat_dong
$$;

create or replace function public.duoc_quan_ly_quy() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bcn b
    where b.email = lower(auth.jwt() ->> 'email') and b.hoat_dong
      and (b.vai_tro = 'chu_nhiem' or b.quan_ly_quy))
$$;

-- ---------- 3. TRIGGER ----------
create or replace function public.tg_cap_nhat() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists cap_nhat on public.thanh_vien;
create trigger cap_nhat before update on public.thanh_vien
  for each row execute function public.tg_cap_nhat();

-- Ủy viên không được xóa / khôi phục
create or replace function public.tg_chan_xoa() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.deleted_at is distinct from new.deleted_at and public.vai_tro_toi() = 'uy_vien' then
    raise exception 'Ủy viên không có quyền xóa hoặc khôi phục';
  end if;
  return new;
end $$;
drop trigger if exists chan_xoa on public.thanh_vien;
create trigger chan_xoa before update on public.thanh_vien for each row execute function public.tg_chan_xoa();
drop trigger if exists chan_xoa on public.su_kien;
create trigger chan_xoa before update on public.su_kien for each row execute function public.tg_chan_xoa();

-- Luôn còn ít nhất 1 Chủ nhiệm đang hoạt động
create or replace function public.tg_giu_chu_nhiem() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.bcn where vai_tro = 'chu_nhiem' and hoat_dong) then
    raise exception 'Phải còn ít nhất một Chủ nhiệm đang hoạt động';
  end if;
  return null;
end $$;
drop trigger if exists giu_chu_nhiem on public.bcn;
create trigger giu_chu_nhiem after update or delete on public.bcn
  for each statement execute function public.tg_giu_chu_nhiem();

-- Nhật ký tự động, không sửa hay xóa được từ web
create or replace function public.tg_nhat_ky() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  cu jsonb := '{}'; moi jsonb := '{}'; r jsonb; hd text; ct jsonb; ten text;
begin
  if current_setting('icc.im', true) = '1' then return null; end if; -- chuyển cả quý: chỉ ghi một dòng tổng
  if tg_op <> 'INSERT' then cu := to_jsonb(old) - 'updated_at'; end if;
  if tg_op <> 'DELETE' then moi := to_jsonb(new) - 'updated_at'; end if;
  if tg_op = 'UPDATE' and cu = moi then return null; end if;
  r := case when tg_op = 'DELETE' then cu else moi end;
  hd := case
    when tg_op = 'INSERT' then 'Thêm'
    when tg_op = 'DELETE' then 'Xóa hẳn'
    when cu ->> 'deleted_at' is null and moi ->> 'deleted_at' is not null then 'Xóa'
    when cu ->> 'deleted_at' is not null and moi ->> 'deleted_at' is null then 'Khôi phục'
    else 'Sửa' end;
  if hd = 'Sửa' then
    select jsonb_object_agg(k, jsonb_build_array(cu -> k, moi -> k)) into ct
      from jsonb_object_keys(moi) k where cu -> k is distinct from moi -> k;
  end if;
  ten := coalesce(r ->> 'ho_ten', r ->> 'ten', r ->> 'tieu_de', r ->> 'noi_dung', r ->> 'ten_clb');
  if r ? 'thanh_vien_id' then
    select t.ho_ten into ten from public.thanh_vien t where t.id = (r ->> 'thanh_vien_id')::uuid;
  end if;
  if r ? 'so_tien' then ten := coalesce(ten, 'Thành viên đã xóa') || ' - ' || (r ->> 'so_tien') || 'đ'; end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong, chi_tiet)
    values (lower(auth.jwt() ->> 'email'), hd, tg_table_name, ten, ct);
  return null;
end $$;

do $$ declare t text; begin
  foreach t in array array['bcn','cai_dat','ban','thanh_vien','su_kien','cong_viec','dot_thu','dong_quy','giao_dich','don_dang_ky'] loop
    execute format('drop trigger if exists nhat_ky on public.%I', t);
    execute format('create trigger nhat_ky after insert or update or delete on public.%I for each row execute function public.tg_nhat_ky()', t);
  end loop;
end $$;
drop trigger if exists nhat_ky on public.diem_danh;
create trigger nhat_ky after update or delete on public.diem_danh
  for each row execute function public.tg_nhat_ky();

-- ---------- 4. PHÂN QUYỀN TỪNG DÒNG (RLS) ----------
do $$ declare t text; p record; begin
  foreach t in array array['bcn','cai_dat','ban','thanh_vien','su_kien','diem_danh','cong_viec','dot_thu','dong_quy','giao_dich','don_dang_ky','nhat_ky','bi_mat'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    for p in select policyname from pg_policies where schemaname = 'public' and tablename = t loop
      execute format('drop policy %I on public.%I', p.policyname, t);
    end loop;
    if t <> 'bi_mat' then
      execute format('grant select on public.%I to authenticated', t);
      execute format('create policy xem on public.%I for select to authenticated using ((select public.vai_tro_toi()) is not null)', t);
    end if;
  end loop;

  -- Cả BCN được thêm, sửa
  foreach t in array array['thanh_vien','su_kien','diem_danh','cong_viec','don_dang_ky'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy them on public.%I for insert to authenticated with check ((select public.vai_tro_toi()) is not null)', t);
    execute format('create policy sua on public.%I for update to authenticated using ((select public.vai_tro_toi()) is not null) with check ((select public.vai_tro_toi()) is not null)', t);
  end loop;
  foreach t in array array['diem_danh','cong_viec'] loop
    execute format('create policy xoa on public.%I for delete to authenticated using ((select public.vai_tro_toi()) is not null)', t);
  end loop;
  create policy xoa on public.don_dang_ky for delete to authenticated using ((select public.vai_tro_toi()) in ('chu_nhiem','pho'));

  -- Xóa vĩnh viễn: chỉ Chủ nhiệm, và phải qua thùng rác trước
  foreach t in array array['thanh_vien','su_kien'] loop
    execute format('create policy xoa on public.%I for delete to authenticated using ((select public.vai_tro_toi()) = ''chu_nhiem'' and deleted_at is not null)', t);
  end loop;

  -- Ban chuyên môn: Chủ nhiệm, Phó
  grant insert, update, delete on public.ban to authenticated;
  create policy ghi on public.ban for all to authenticated
    using ((select public.vai_tro_toi()) in ('chu_nhiem','pho')) with check ((select public.vai_tro_toi()) in ('chu_nhiem','pho'));

  -- Quỹ: Chủ nhiệm và người được giao quản lý quỹ
  foreach t in array array['dot_thu','dong_quy','giao_dich'] loop
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('create policy ghi on public.%I for all to authenticated using ((select public.duoc_quan_ly_quy())) with check ((select public.duoc_quan_ly_quy()))', t);
  end loop;
  revoke delete on public.giao_dich from authenticated;  -- sổ quỹ chỉ chuyển vào thùng rác

  -- Phân quyền và cài đặt: chỉ Chủ nhiệm
  grant insert, update, delete on public.bcn to authenticated;
  create policy ghi on public.bcn for all to authenticated
    using ((select public.vai_tro_toi()) = 'chu_nhiem') with check ((select public.vai_tro_toi()) = 'chu_nhiem');
  grant update on public.cai_dat to authenticated;
  create policy ghi on public.cai_dat for update to authenticated
    using ((select public.vai_tro_toi()) = 'chu_nhiem') with check ((select public.vai_tro_toi()) = 'chu_nhiem');
end $$;

-- ---------- 5. HÀM CHO TRANG CÔNG KHAI ----------
create or replace function public.thong_tin_cong_khai() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('ten_clb', c.ten_clb, 'khau_hieu', c.khau_hieu, 'mo_tuyen', c.mo_tuyen, 'loi_moi', c.loi_moi,
    'ban', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'ten', b.ten) order by b.ten) from public.ban b), '[]'))
  from public.cai_dat c where c.id = 1
$$;

drop function if exists public.nop_don(jsonb);
create or replace function public.nop_don(p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_mssv text := upper(btrim(coalesce(p ->> 'mssv', ''))); v_ten text := btrim(coalesce(p ->> 'ho_ten', ''));
  v_sdt text := regexp_replace(coalesce(p ->> 'sdt', ''), '\D', '', 'g');
begin
  if not (select mo_tuyen from public.cai_dat where id = 1) then raise exception 'CLB hiện chưa mở đăng ký'; end if;
  if length(p::text) > 5000 then raise exception 'Nội dung quá dài'; end if;
  if v_mssv !~ '^[A-Z0-9]{5,20}$' then raise exception 'Mã sinh viên chưa đúng'; end if;
  if length(v_ten) < 2 or length(v_ten) > 80 then raise exception 'Vui lòng nhập họ tên'; end if;
  if v_sdt !~ '^0\d{9}$' then raise exception 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0'; end if;
  if (select count(*) from public.don_dang_ky where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'Đang có quá nhiều lượt đăng ký, vui lòng thử lại sau';
  end if;
  if exists (select 1 from public.don_dang_ky where mssv = v_mssv and trang_thai = 'Chờ duyệt')
     or exists (select 1 from public.thanh_vien where mssv = v_mssv and deleted_at is null and trang_thai <> 'Đã rời') then
    raise exception 'Mã sinh viên này đã có đơn hoặc đã ở trong CLB. Vui lòng liên hệ Ban Chủ nhiệm';
  end if;
  insert into public.don_dang_ky (mssv, ho_ten, ngay_sinh, gioi_tinh, dan_toc, chi_hoi, lien_chi_hoi, sdt, email, trinh_do, ban_id, ly_do)
  values (v_mssv, v_ten, nullif(p ->> 'ngay_sinh', '')::date, nullif(p ->> 'gioi_tinh', ''), nullif(btrim(p ->> 'dan_toc'), ''),
    nullif(btrim(p ->> 'chi_hoi'), ''), nullif(p ->> 'lien_chi_hoi', ''), v_sdt, nullif(btrim(p ->> 'email'), ''),
    nullif(p ->> 'trinh_do', ''), nullif(p ->> 'ban_id', '')::uuid, nullif(btrim(p ->> 'ly_do'), ''));
end $$;

create or replace function public.tinh_ma(p_sk uuid, p_lui int) returns text
language sql stable security definer set search_path = '' as $$
  select substr(md5(b.khoa || p_sk::text || (floor(extract(epoch from now()) / 60)::bigint - p_lui)::text), 1, 12)
  from public.bi_mat b where b.id = 1
$$;

-- BCN lấy mã QR hiện tại (đổi mỗi phút, mỗi mã dùng được khoảng 4 phút)
create or replace function public.ma_qr(p_sk uuid) returns text
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return public.tinh_ma(p_sk, 0);
end $$;

create or replace function public.diem_danh_qr(p_sk uuid, p_ma text, p_mssv text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_sk public.su_kien; v_tv uuid;
begin
  select * into v_sk from public.su_kien where id = p_sk and deleted_at is null;
  if v_sk.id is null or not v_sk.mo_diem_danh then raise exception 'Sự kiện này chưa mở hoặc đã đóng điểm danh'; end if;
  if p_ma is null or p_ma not in (public.tinh_ma(p_sk,0), public.tinh_ma(p_sk,1), public.tinh_ma(p_sk,2), public.tinh_ma(p_sk,3)) then
    raise exception 'Mã QR đã hết hạn. Hãy quét lại mã đang chiếu trên màn hình';
  end if;
  select id into v_tv from public.thanh_vien
    where mssv = upper(btrim(p_mssv)) and deleted_at is null and trang_thai = 'Hoạt động';
  if v_tv is null then raise exception 'Không tìm thấy mã sinh viên này. Hãy báo Ban Chủ nhiệm điểm danh giúp'; end if;
  insert into public.diem_danh (su_kien_id, thanh_vien_id, trang_thai, hinh_thuc, nguoi_ghi)
    values (p_sk, v_tv, 'co_mat', 'QR', null)
    on conflict (su_kien_id, thanh_vien_id) do update set trang_thai = 'co_mat', hinh_thuc = 'QR', luc = now()
      where public.diem_danh.trang_thai <> 'co_mat';
  return v_sk.ten;
end $$;

-- Duyệt đơn: tạo hồ sơ thành viên trong cùng một bước
create or replace function public.duyet_don(p_don uuid, p_ban uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare d public.don_dang_ky; v_id uuid;
begin
  select * into d from public.don_dang_ky where id = p_don and trang_thai = 'Chờ duyệt' for update;
  if d.id is null then raise exception 'Đơn này đã được xử lý'; end if;
  if exists (select 1 from public.thanh_vien where mssv = d.mssv and deleted_at is not null) then
    raise exception 'Mã sinh viên này đang nằm trong thùng rác. Hãy khôi phục hồ sơ cũ trước';
  end if;
  insert into public.thanh_vien (mssv, ho_ten, ngay_sinh, gioi_tinh, dan_toc, chi_hoi, lien_chi_hoi, sdt, email, trinh_do, ban_id, ngay_tham_gia)
    values (d.mssv, d.ho_ten, d.ngay_sinh, d.gioi_tinh, d.dan_toc, d.chi_hoi, d.lien_chi_hoi, d.sdt, d.email, d.trinh_do, p_ban, (now() at time zone 'Asia/Ho_Chi_Minh')::date)
    on conflict (mssv) do update set trang_thai = 'Hoạt động', ban_id = excluded.ban_id, sdt = excluded.sdt
    returning id into v_id;
  update public.don_dang_ky set trang_thai = 'Đã nhận' where id = p_don;
  return v_id;
end $$;

-- Quyền gọi hàm
do $$ declare f text; begin
  foreach f in array array['vai_tro_toi()','duoc_quan_ly_quy()','thong_tin_cong_khai()','nop_don(jsonb)','tinh_ma(uuid,int)','ma_qr(uuid)','diem_danh_qr(uuid,text,text)','duyet_don(uuid,uuid)','tg_cap_nhat()','tg_chan_xoa()','tg_giu_chu_nhiem()','tg_nhat_ky()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['vai_tro_toi()','duoc_quan_ly_quy()','ma_qr(uuid)','duyet_don(uuid,uuid)'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['thong_tin_cong_khai()','nop_don(jsonb)','diem_danh_qr(uuid,text,text)'] loop
    execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop;
end $$;

-- ---------- 6. DỮ LIỆU BAN ĐẦU ----------
insert into public.cai_dat (id) values (1) on conflict (id) do nothing;
insert into public.ban (ten, mo_ta)
  select * from (values
    ('Ban Chuyên môn', 'Nội dung sinh hoạt, luyện nói, ôn HSK'),
    ('Ban Truyền thông', 'Bài đăng, hình ảnh, video'),
    ('Ban Sự kiện', 'Tổ chức chương trình, hậu cần')) v(a, b)
  where not exists (select 1 from public.ban);
insert into public.bcn (email, ho_ten, vai_tro, quan_ly_quy)
  values (lower(btrim(current_setting('clb.email'))), current_setting('clb.ho_ten'), 'chu_nhiem', true)
  on conflict (email) do update set vai_tro = 'chu_nhiem', hoat_dong = true;

-- ---------- 7. TÀI KHOẢN: TÊN ĐĂNG NHẬP, MẬT KHẨU TẠM ----------
alter table public.bcn add column if not exists ten_dang_nhap text;
alter table public.bcn add column if not exists doi_mk boolean not null default false;
alter table public.bcn add column if not exists mk_tam_den timestamptz;
create unique index if not exists bcn_ten_dang_nhap_key on public.bcn (ten_dang_nhap);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bcn_ten_dang_nhap_dung') then
    alter table public.bcn add constraint bcn_ten_dang_nhap_dung check (ten_dang_nhap ~ '^[a-z0-9._]{3,30}$');
  end if;
end $$;

-- Người còn mật khẩu tạm thì chưa có quyền gì với dữ liệu
create or replace function public.vai_tro_toi() returns text
language sql stable security definer set search_path = '' as $$
  select b.vai_tro from public.bcn b
  where b.email = lower(auth.jwt() ->> 'email') and b.hoat_dong and not b.doi_mk
$$;
create or replace function public.duoc_quan_ly_quy() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.bcn b
    where b.email = lower(auth.jwt() ->> 'email') and b.hoat_dong and not b.doi_mk
      and (b.vai_tro = 'chu_nhiem' or b.quan_ly_quy))
$$;
create or replace function public.tai_khoan_toi() returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(b) from public.bcn b where b.email = lower(auth.jwt() ->> 'email')
$$;
create or replace function public.sua_ten_toi(p_ten text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.bcn;
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if length(btrim(coalesce(p_ten, ''))) not between 2 and 80 then raise exception 'Họ tên dài từ 2 đến 80 ký tự'; end if;
  update public.bcn set ho_ten = btrim(p_ten) where email = lower(auth.jwt() ->> 'email') returning * into r;
  return to_jsonb(r);
end $$;
revoke all on function public.tai_khoan_toi(), public.sua_ten_toi(text) from public, anon;
grant execute on function public.tai_khoan_toi(), public.sua_ten_toi(text) to authenticated;

-- Đếm số lần nhập sai, chỉ hàm máy chủ dùng
create table if not exists public.thu_dang_nhap (
  id bigint generated always as identity primary key,
  khoa text not null,
  luc timestamptz not null default now()
);
create index if not exists thu_dang_nhap_khoa on public.thu_dang_nhap (khoa, luc);
alter table public.thu_dang_nhap enable row level security;
revoke all on public.thu_dang_nhap from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant select, insert, update, delete on public.bcn, public.thu_dang_nhap to service_role;
    grant usage on all sequences in schema public to service_role;
    grant insert on public.nhat_ky to service_role;
  end if;
end $$;
notify pgrst, 'reload schema';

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
  if exists (select 1 from unnest(array['email','ngay_sinh','gioi_tinh','dan_toc','chi_hoi','lien_chi_hoi','trinh_do','ly_do']) k where coalesce(btrim(p ->> k), '') = '')
    or (coalesce(p ->> 'ban_id', '') = '' and exists (select 1 from public.ban)) then return public.bao_loi('Vui lòng điền đủ các mục có dấu *'); end if;
  if p ->> 'dan_toc' ~ '[<>0-9]' then return public.bao_loi('Dân tộc chưa đúng'); end if;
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

-- Điểm danh thêm tình trạng vắng không phép
alter table public.diem_danh drop constraint if exists diem_danh_trang_thai_check;
alter table public.diem_danh add constraint diem_danh_trang_thai_check check (trang_thai in ('co_mat','vang_phep','vang'));

-- ---------- 9. QUYỀN THEO VAI TRÒ ----------
-- Chủ nhiệm luôn có đủ quyền. Phó và Ủy viên theo bảng này, áp dụng cho mọi tài khoản cùng vai trò
alter table public.bcn drop constraint if exists bcn_quyen_dung;
alter table public.bcn drop column if exists quyen;
create or replace function public.quyen_dung(q jsonb) returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(q) = 'object' and not exists (select 1 from jsonb_each(case when jsonb_typeof(q) = 'object' then q else '{}' end) x where jsonb_typeof(x.value) <> 'boolean' or x.key not in ('thanh_vien','su_kien','viec','tuyen','quy','ban','xoa','xuat','cai_dat','xem_tk','bot')) $$;
create table if not exists public.vai_tro_quyen (id text primary key check (id in ('pho','uy_vien')), ten text not null, quyen jsonb not null default '{}');
alter table public.vai_tro_quyen drop constraint if exists vai_tro_quyen_dung;
alter table public.vai_tro_quyen add constraint vai_tro_quyen_dung check (public.quyen_dung(quyen));
insert into public.vai_tro_quyen (id, ten, quyen) values
  ('pho', 'Phó Chủ nhiệm', '{"thanh_vien":true,"su_kien":true,"viec":true,"tuyen":true,"quy":true,"ban":true,"xoa":true,"xuat":true,"cai_dat":false,"xem_tk":false,"bot":false}'),
  ('uy_vien', 'Ủy viên', '{"thanh_vien":true,"su_kien":true,"viec":true,"tuyen":true,"quy":false,"ban":false,"xoa":false,"xuat":false,"cai_dat":false,"xem_tk":false,"bot":false}')
  on conflict (id) do nothing;
alter table public.vai_tro_quyen enable row level security;
revoke all on public.vai_tro_quyen from public, anon, authenticated; grant select on public.vai_tro_quyen to authenticated; grant update (quyen) on public.vai_tro_quyen to authenticated;
drop policy if exists xem on public.vai_tro_quyen; create policy xem on public.vai_tro_quyen for select to authenticated using ((select public.vai_tro_toi()) is not null);
drop policy if exists ghi on public.vai_tro_quyen; create policy ghi on public.vai_tro_quyen for update to authenticated using ((select public.vai_tro_toi()) = 'chu_nhiem') with check ((select public.vai_tro_toi()) = 'chu_nhiem');
drop trigger if exists nhat_ky on public.vai_tro_quyen; create trigger nhat_ky after update on public.vai_tro_quyen for each row execute function public.tg_nhat_ky();
create or replace function public.co_quyen(k text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select v.vt = 'chu_nhiem' or (select (q.quyen ->> k)::boolean from public.vai_tro_quyen q where q.id = v.vt) from (select public.vai_tro_toi() vt) v), false)
$$;
create or replace function public.duoc_quan_ly_quy() returns boolean language sql stable security definer set search_path = '' as $$ select public.co_quyen('quy') $$;
do $$ declare t text; p record; begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and policyname in ('them','sua','xoa','ghi') and tablename in ('thanh_vien','su_kien','diem_danh','cong_viec','don_dang_ky','ban','cai_dat') loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
  foreach t in array array['thanh_vien','su_kien'] loop
    execute format('create policy them on public.%I for insert to authenticated with check ((select public.co_quyen(%L)))', t, t);
    execute format('create policy sua on public.%I for update to authenticated using ((select public.co_quyen(%L)) or (select public.co_quyen(''xoa''))) with check ((select public.co_quyen(%L)) or (select public.co_quyen(''xoa'')))', t, t, t);
    execute format('create policy xoa on public.%I for delete to authenticated using ((select public.vai_tro_toi()) = ''chu_nhiem'' and deleted_at is not null)', t);
  end loop;
  create policy ghi on public.diem_danh for all to authenticated using ((select public.co_quyen('su_kien'))) with check ((select public.co_quyen('su_kien')));
  create policy ghi on public.cong_viec for all to authenticated using ((select public.co_quyen('viec'))) with check ((select public.co_quyen('viec')));
  create policy them on public.don_dang_ky for insert to authenticated with check ((select public.co_quyen('tuyen')));
  create policy sua on public.don_dang_ky for update to authenticated using ((select public.co_quyen('tuyen'))) with check ((select public.co_quyen('tuyen')));
  create policy xoa on public.don_dang_ky for delete to authenticated using ((select public.co_quyen('xoa')));
  create policy ghi on public.ban for all to authenticated using ((select public.co_quyen('ban'))) with check ((select public.co_quyen('ban')));
  create policy ghi on public.cai_dat for update to authenticated using ((select public.co_quyen('cai_dat'))) with check ((select public.co_quyen('cai_dat')));
end $$;
-- Xóa, khôi phục cần quyền xoa; sửa nội dung cần quyền của mục đó. Hàm máy chủ tự kiểm tra riêng nên bỏ qua
create or replace function public.tg_chan_xoa() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' then return new; end if;
  if old.deleted_at is distinct from new.deleted_at and not public.co_quyen('xoa') then raise exception 'Bạn chưa được cấp quyền xóa hoặc khôi phục'; end if;
  if to_jsonb(old) - 'deleted_at' - 'updated_at' is distinct from to_jsonb(new) - 'deleted_at' - 'updated_at' and not public.co_quyen(tg_table_name) then raise exception 'Bạn chưa được cấp quyền sửa mục này'; end if;
  return new;
end $$;
-- Người duyệt đơn không cần quyền thêm thành viên
create or replace function public.duyet_don(p_don uuid, p_ban uuid) returns uuid language plpgsql security definer set search_path = '' as $$
declare d public.don_dang_ky; v_id uuid;
begin
  if not public.co_quyen('tuyen') then raise exception 'Bạn chưa được cấp quyền duyệt đơn'; end if;
  select * into d from public.don_dang_ky where id = p_don and trang_thai = 'Chờ duyệt' for update;
  if d.id is null then raise exception 'Đơn này đã được xử lý'; end if;
  if exists (select 1 from public.thanh_vien where mssv = d.mssv and deleted_at is not null) then
    raise exception 'Mã sinh viên này đang nằm trong thùng rác. Hãy khôi phục hồ sơ cũ trước';
  end if;
  insert into public.thanh_vien (mssv, ho_ten, ngay_sinh, gioi_tinh, dan_toc, chi_hoi, lien_chi_hoi, sdt, email, trinh_do, ban_id, ngay_tham_gia)
    values (d.mssv, d.ho_ten, d.ngay_sinh, d.gioi_tinh, d.dan_toc, d.chi_hoi, d.lien_chi_hoi, d.sdt, d.email, d.trinh_do, p_ban, (now() at time zone 'Asia/Ho_Chi_Minh')::date)
    on conflict (mssv) do update set trang_thai = 'Hoạt động', ban_id = excluded.ban_id, sdt = excluded.sdt
    returning id into v_id;
  update public.don_dang_ky set trang_thai = 'Đã nhận' where id = p_don;
  return v_id;
end $$;
create or replace function public.ghi_xuat(p_loai text, p_so int) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if p_loai not in ('thanh_vien', 'giao_dich', 'sao_luu') then raise exception 'Không hợp lệ'; end if;
  if p_loai = 'thanh_vien' and not public.co_quyen('xuat') then raise exception 'Bạn chưa được cấp quyền xuất danh sách thành viên'; end if;
  if p_loai = 'sao_luu' and public.vai_tro_toi() <> 'chu_nhiem' then raise exception 'Chỉ Chủ nhiệm được tải bản sao lưu'; end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) values (lower(auth.jwt() ->> 'email'), 'Tải về',
    case p_loai when 'sao_luu' then 'cai_dat' else p_loai end, case p_loai when 'sao_luu' then 'Bản sao lưu toàn bộ' else greatest(p_so, 0) || ' dòng' end);
end $$;
revoke all on function public.co_quyen(text), public.quyen_dung(jsonb), public.duyet_don(uuid, uuid), public.ghi_xuat(text, int) from public, anon;
grant execute on function public.co_quyen(text), public.quyen_dung(jsonb), public.duyet_don(uuid, uuid), public.ghi_xuat(text, int) to authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.quyen_dung(jsonb) to service_role; end if; end $$;
notify pgrst, 'reload schema';

select 'Cài đặt xong. Chủ nhiệm: ' || string_agg(email, ', ') as ket_qua from public.bcn where vai_tro = 'chu_nhiem';
