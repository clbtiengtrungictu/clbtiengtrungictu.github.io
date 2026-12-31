-- ============================================================
--  SỰ KIỆN CHECK-IN KỶ NIỆM 3 NĂM (10/01/2027)
--  Khách mời, lượt check-in, cài đặt màn LED. Chạy lại nhiều lần không mất dữ liệu.
--  Ai có quyền "su_kien" (Chủ nhiệm, Phó, Ủy viên theo phân quyền) được check-in và quản lý.
--  Màn LED chỉ đọc, không cần đăng nhập.
-- ============================================================

create table if not exists public.ck_khach (
  id uuid primary key default gen_random_uuid(),
  ten text not null check (length(btrim(ten)) between 1 and 120),
  nhom text not null default 'Đại biểu' check (nhom in ('Giảng viên','Đại biểu','Đối tác','Cựu thành viên')),
  don_vi text not null default '' check (length(don_vi) <= 200),
  ten_chay text not null default '' check (length(ten_chay) <= 160),
  vi_tri text not null default 'phai' check (vi_tri in ('vip','trai','phai')),
  thu_tu int not null default 0 check (thu_tu between 0 and 9999),
  logo text not null default '' check (logo = '' or logo ~ '^anh/[a-z0-9-]+\.(jpg|png|webp)$' or logo ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  logo_nen text not null default '#ffffff' check (logo_nen ~ '^#[0-9a-f]{6}$'),
  den_luc timestamptz,
  den_boi uuid,
  created_at timestamptz not null default now()
);
create index if not exists ck_khach_vt on public.ck_khach (vi_tri, thu_tu);
-- Nhạc chào riêng của từng khách, phát sau tiếng ding dong
alter table public.ck_khach add column if not exists nhac text not null default '';
alter table public.ck_khach add column if not exists nhac_tu int not null default 0;
-- Thời gian chào riêng (giây); để trống thì theo cài đặt chung
alter table public.ck_khach add column if not exists giay int;
alter table public.ck_khach drop constraint if exists ck_khach_giay;
alter table public.ck_khach add constraint ck_khach_giay check (giay is null or giay between 3 and 60);
alter table public.ck_khach drop constraint if exists ck_khach_nhac;
alter table public.ck_khach add constraint ck_khach_nhac check ((nhac = '' or nhac ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(mp3|m4a|ogg)$') and nhac_tu between 0 and 900);

create table if not exists public.ck_cai_dat (
  id int primary key default 1 check (id = 1),
  nen text not null default 'tranh-cuon' check (nen in ('le-hoi-do','rong-vang','tranh-cuon') or nen ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  hien_ds boolean not null default true,
  chay_dv boolean not null default true,
  giay int not null default 12,
  vip_hieu_ung boolean not null default true,
  dem_bat boolean not null default true,
  bat_dau timestamptz not null default '2027-01-10 18:00:00+07',
  am boolean not null default true,
  tam_dung boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.ck_cai_dat (id) values (1) on conflict (id) do nothing;

create table if not exists public.ck_luot (
  id bigint generated always as identity primary key,
  khach_id uuid references public.ck_khach(id) on delete cascade,
  loai text not null,
  luc timestamptz not null default now(),
  boi uuid default auth.uid()
);
create index if not exists ck_luot_luc on public.ck_luot (luc desc);
alter table public.ck_luot drop constraint if exists ck_luot_loai_check;
alter table public.ck_luot drop constraint if exists ck_luot_loai;
alter table public.ck_luot add constraint ck_luot_loai check (loai in ('vao','chao_lai','huy','bo_qua','hien_ten','hien_ds','len_dau','bo_hang','thu_ld','thu_dg'));

-- Nhạc nền màn LED
alter table public.ck_cai_dat add column if not exists nhac text not null default '';
alter table public.ck_cai_dat add column if not exists nhac_bat boolean not null default false;
alter table public.ck_cai_dat add column if not exists am_luong int not null default 60;
alter table public.ck_cai_dat add column if not exists tu_giam boolean not null default true;
alter table public.ck_cai_dat add column if not exists nhac_khach_bat boolean not null default true;
alter table public.ck_cai_dat add column if not exists hieu_ung_am boolean not null default true;
-- Nội dung màn hình chương trình (sửa được ở trang quản trị) và tiêu đề song ngữ Việt / Trung
alter table public.ck_cai_dat add column if not exists dau_1 text not null default 'HỘI SINH VIÊN TRƯỜNG ĐẠI HỌC CÔNG NGHỆ THÔNG TIN VÀ TRUYỀN THÔNG';
alter table public.ck_cai_dat add column if not exists dau_2 text not null default 'CÂU LẠC BỘ TIẾNG TRUNG';
alter table public.ck_cai_dat add column if not exists logo_1 text not null default '';
alter table public.ck_cai_dat add column if not exists logo_2 text not null default '';
alter table public.ck_cai_dat add column if not exists logo_3 text not null default '';
alter table public.ck_cai_dat add column if not exists ct_1_vi text not null default 'CHƯƠNG TRÌNH';
alter table public.ck_cai_dat add column if not exists ct_2_vi text not null default 'KỶ NIỆM 3 NĂM THÀNH LẬP';
alter table public.ck_cai_dat add column if not exists ct_3_vi text not null default 'CÂU LẠC BỘ TIẾNG TRUNG';
alter table public.ck_cai_dat add column if not exists ct_1_zh text not null default '庆典活动';
alter table public.ck_cai_dat add column if not exists ct_2_zh text not null default '成立三周年纪念';
alter table public.ck_cai_dat add column if not exists ct_3_zh text not null default '中文俱乐部';
alter table public.ck_cai_dat add column if not exists khau_hieu text not null default '共同发展，共创辉煌';
alter table public.ck_cai_dat add column if not exists ngon_ngu text not null default 'vi';
alter table public.ck_cai_dat add column if not exists tu_doi boolean not null default false;
alter table public.ck_cai_dat add column if not exists doi_giay int not null default 8;
-- Logo thêm ở giữa (tối đa 4) và logo đơn vị tài trợ, đồng hành hai bên (tối đa 3 mỗi bên, có chữ bên dưới)
alter table public.ck_cai_dat add column if not exists logo_them jsonb not null default '[]';
alter table public.ck_cai_dat add column if not exists tai_tro_trai jsonb not null default '[]';
alter table public.ck_cai_dat add column if not exists tai_tro_phai jsonb not null default '[]';
alter table public.ck_cai_dat add column if not exists tieu_de_trai text not null default '';
alter table public.ck_cai_dat add column if not exists tieu_de_phai text not null default '';
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_tieu_de_tt;
alter table public.ck_cai_dat add constraint ck_cai_dat_tieu_de_tt check (length(tieu_de_trai) <= 60 and length(tieu_de_phai) <= 60);
create or replace function public.ck_anh_hop_le(u text) returns boolean language sql immutable set search_path = '' as $$
  select u ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(jpg|png|webp)$' $$;
create or replace function public.ck_logo_them_hop_le(j jsonb) returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(j) = 'array' and jsonb_array_length(j) <= 4
    and not exists (select 1 from jsonb_array_elements(j) x where jsonb_typeof(x) <> 'string' or not public.ck_anh_hop_le(x #>> '{}')) $$;
create or replace function public.ck_tai_tro_hop_le(j jsonb) returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(j) = 'array' and jsonb_array_length(j) <= 3
    and not exists (select 1 from jsonb_array_elements(j) x where jsonb_typeof(x) <> 'object'
      or not public.ck_anh_hop_le(coalesce(x->>'logo', '')) or length(coalesce(x->>'ten', '')) > 60
      or exists (select 1 from jsonb_object_keys(x) k where k not in ('logo', 'ten'))) $$;
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_logo_tai_tro;
alter table public.ck_cai_dat add constraint ck_cai_dat_logo_tai_tro check (public.ck_logo_them_hop_le(logo_them) and public.ck_tai_tro_hop_le(tai_tro_trai) and public.ck_tai_tro_hop_le(tai_tro_phai));
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_noi_dung;
alter table public.ck_cai_dat add constraint ck_cai_dat_noi_dung check (
  length(dau_1) <= 120 and length(dau_2) <= 80 and length(ct_1_vi) <= 60 and length(ct_2_vi) <= 80 and length(ct_3_vi) <= 80
  and length(ct_1_zh) <= 30 and length(ct_2_zh) <= 40 and length(ct_3_zh) <= 40 and length(khau_hieu) <= 60
  and ngon_ngu in ('vi','zh') and doi_giay between 3 and 120
  and (logo_1 = '' or logo_1 ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(jpg|png|webp)$')
  and (logo_2 = '' or logo_2 ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(jpg|png|webp)$')
  and (logo_3 = '' or logo_3 ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(jpg|png|webp)$'));
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_giay_check;
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_giay;
alter table public.ck_cai_dat add constraint ck_cai_dat_giay check (giay between 3 and 60);
alter table public.ck_cai_dat alter column giay set default 12;
alter table public.ck_cai_dat add column if not exists am_luong_khach int not null default 80;
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_am_khach;
alter table public.ck_cai_dat add constraint ck_cai_dat_am_khach check (am_luong_khach between 0 and 100);
-- Lục Đại Gia Tộc: nhạc nền riêng, giây bắt đầu phát, thời gian hiện
alter table public.ck_cai_dat add column if not exists nhac_ld text not null default '';
alter table public.ck_cai_dat add column if not exists nhac_ld_tu int not null default 0;
alter table public.ck_cai_dat add column if not exists ld_giay int not null default 14;
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_nhac_ld;
alter table public.ck_cai_dat add constraint ck_cai_dat_nhac_ld check ((nhac_ld = '' or nhac_ld ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(mp3|m4a|ogg)$') and nhac_ld_tu between 0 and 900 and ld_giay between 8 and 90);
-- Đại gia đình các CLB ICTU: nhạc nền riêng, giây bắt đầu phát, thời gian hiện
alter table public.ck_cai_dat add column if not exists nhac_dg text not null default '';
alter table public.ck_cai_dat add column if not exists nhac_dg_tu int not null default 0;
alter table public.ck_cai_dat add column if not exists dg_giay int not null default 16;
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_nhac_dg;
alter table public.ck_cai_dat add constraint ck_cai_dat_nhac_dg check ((nhac_dg = '' or nhac_dg ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(mp3|m4a|ogg)$') and nhac_dg_tu between 0 and 900 and dg_giay between 8 and 90);
-- Nhạc nền nhiều bài: [{ url, ten, tu (giây bắt đầu), den (giây kết thúc, bỏ trống = hết bài) }], phát lần lượt rồi lặp lại
alter table public.ck_cai_dat add column if not exists nhac_ds jsonb not null default '[]'::jsonb;
create or replace function public.ck_nhac_ds_hop_le(j jsonb) returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(j) = 'array' and jsonb_array_length(j) <= 30
    and not exists (select 1 from jsonb_array_elements(j) x where jsonb_typeof(x) <> 'object'
      or coalesce(x->>'url', '') !~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(mp3|m4a|ogg)$'
      or length(coalesce(x->>'ten', '')) > 120
      or (case when not x ? 'tu' then false when jsonb_typeof(x->'tu') <> 'number' then true else (x->>'tu')::numeric not between 0 and 3600 end)
      or (case when not x ? 'den' or x->'den' = 'null'::jsonb then false when jsonb_typeof(x->'den') <> 'number' then true
               else (x->>'den')::numeric > 7200 or (x->>'den')::numeric <= coalesce(case when jsonb_typeof(x->'tu') = 'number' then (x->>'tu')::numeric end, 0) end)
      or exists (select 1 from jsonb_object_keys(x) k where k not in ('url', 'ten', 'tu', 'den'))) $$;
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_nhac_ds;
alter table public.ck_cai_dat add constraint ck_cai_dat_nhac_ds check (public.ck_nhac_ds_hop_le(nhac_ds));
-- Chuyển bài nhạc nền cũ (một bài) sang danh sách
update public.ck_cai_dat set nhac_ds = jsonb_build_array(jsonb_build_object('url', nhac, 'ten', 'Nhạc nền', 'tu', 0)), nhac = '' where nhac <> '' and nhac_ds = '[]'::jsonb;
-- Nhạc đếm ngược: phát sao cho bài kết thúc đúng giờ bắt đầu; nhac_dem_tu = bỏ qua đoạn đầu (giây)
alter table public.ck_cai_dat add column if not exists nhac_dem text not null default '';
alter table public.ck_cai_dat add column if not exists nhac_dem_tu int not null default 0;
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_nhac_dem;
alter table public.ck_cai_dat add constraint ck_cai_dat_nhac_dem check ((nhac_dem = '' or nhac_dem ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(mp3|m4a|ogg)$') and nhac_dem_tu between 0 and 1800);
alter table public.ck_cai_dat drop constraint if exists ck_cai_dat_nhac;
alter table public.ck_cai_dat add constraint ck_cai_dat_nhac check ((nhac = '' or nhac ~ '^https://tbmauxgqwnqffuoqpclm\.supabase\.co/storage/v1/object/public/su-kien/[0-9a-f-]{36}\.(mp3|m4a|ogg)$') and am_luong between 0 and 100);

-- Quyền đọc: ai cũng đọc được danh sách khách (để màn LED chạy không cần đăng nhập), không lộ người bấm
alter table public.ck_khach enable row level security;
alter table public.ck_cai_dat enable row level security;
alter table public.ck_luot enable row level security;
revoke all on public.ck_khach, public.ck_cai_dat, public.ck_luot from public, anon, authenticated;
grant select (id, ten, nhom, don_vi, ten_chay, vi_tri, thu_tu, logo, logo_nen, den_luc, nhac, nhac_tu, giay) on public.ck_khach to anon, authenticated;
grant insert (ten, nhom, don_vi, ten_chay, vi_tri, thu_tu, logo, logo_nen, nhac, nhac_tu, giay), update (ten, nhom, don_vi, ten_chay, vi_tri, thu_tu, logo, logo_nen, nhac, nhac_tu, giay), delete on public.ck_khach to authenticated;
grant select on public.ck_cai_dat to anon, authenticated;
grant update (nen, hien_ds, chay_dv, giay, vip_hieu_ung, dem_bat, bat_dau, am, tam_dung, nhac, nhac_bat, am_luong, tu_giam, nhac_khach_bat, am_luong_khach, hieu_ung_am, dau_1, dau_2, logo_1, logo_2, logo_3, ct_1_vi, ct_2_vi, ct_3_vi, ct_1_zh, ct_2_zh, ct_3_zh, khau_hieu, ngon_ngu, tu_doi, doi_giay, logo_them, tai_tro_trai, tai_tro_phai, tieu_de_trai, tieu_de_phai, nhac_ld, nhac_ld_tu, ld_giay, nhac_dg, nhac_dg_tu, dg_giay, nhac_ds, nhac_dem, nhac_dem_tu) on public.ck_cai_dat to authenticated;
grant select (id, khach_id, loai, luc) on public.ck_luot to anon, authenticated;

-- Phân vai: Chủ nhiệm, Phó Chủ nhiệm quản trị sự kiện; Ủy viên (lễ tân) chỉ check-in, hoàn tác, chào lại và nhắn tin
create or replace function public.ck_quan_tri() returns boolean language sql stable security definer set search_path = '' as $$
  select public.co_quyen('su_kien') and coalesce(public.vai_tro_toi() in ('chu_nhiem', 'pho'), false) $$;
revoke all on function public.ck_quan_tri() from public, anon;
grant execute on function public.ck_quan_tri() to authenticated;

drop policy if exists doc on public.ck_khach; create policy doc on public.ck_khach for select to anon, authenticated using (true);
drop policy if exists them on public.ck_khach; create policy them on public.ck_khach for insert to authenticated with check ((select public.ck_quan_tri()));
drop policy if exists sua on public.ck_khach; create policy sua on public.ck_khach for update to authenticated using ((select public.ck_quan_tri())) with check ((select public.ck_quan_tri()));
drop policy if exists xoa on public.ck_khach; create policy xoa on public.ck_khach for delete to authenticated using ((select public.ck_quan_tri()));
drop policy if exists doc on public.ck_cai_dat; create policy doc on public.ck_cai_dat for select to anon, authenticated using (true);
drop policy if exists sua on public.ck_cai_dat; create policy sua on public.ck_cai_dat for update to authenticated using ((select public.ck_quan_tri())) with check ((select public.ck_quan_tri()));
drop policy if exists doc on public.ck_luot; create policy doc on public.ck_luot for select to anon, authenticated using (luc > now() - interval '2 days');

create or replace function public.tg_ck_cap_nhat() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists cap_nhat on public.ck_cai_dat;
create trigger cap_nhat before update on public.ck_cai_dat for each row execute function public.tg_ck_cap_nhat();

-- Check-in: gửi lại nhiều lần (máy mất mạng gửi bù) vẫn chỉ tính 1 lần
create or replace function public.ck_vao(p_id uuid, p_luc timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v public.ck_khach;
begin
  if not public.co_quyen('su_kien') then raise exception 'Tài khoản chưa có quyền check-in'; end if;
  select * into v from public.ck_khach where id = p_id for update;
  if not found then raise exception 'Không tìm thấy khách'; end if;
  if v.den_luc is not null then return jsonb_build_object('da_den', true, 'luc', v.den_luc); end if;
  update public.ck_khach set den_luc = case when p_luc is null then now() else least(greatest(p_luc, now() - interval '1 day'), now()) end, den_boi = auth.uid()
    where id = p_id returning * into v;
  insert into public.ck_luot (khach_id, loai) values (p_id, 'vao');
  return jsonb_build_object('da_den', false, 'luc', v.den_luc);
end $$;

-- Hoàn tác check-in nhầm
create or replace function public.ck_huy(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.co_quyen('su_kien') then raise exception 'Tài khoản chưa có quyền'; end if;
  update public.ck_khach set den_luc = null, den_boi = null where id = p_id;
  if not found then raise exception 'Không tìm thấy khách'; end if;
  insert into public.ck_luot (khach_id, loai) values (p_id, 'huy');
end $$;

-- Lệnh nhanh cho màn LED: chào lại, bỏ qua khách đang chào, hiện tên chương trình, hiện danh sách
create or replace function public.ck_lenh(p_loai text, p_id uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.co_quyen('su_kien') then raise exception 'Tài khoản chưa có quyền'; end if;
  if p_loai not in ('chao_lai','bo_qua','hien_ten','hien_ds','len_dau','bo_hang','thu_ld','thu_dg') then raise exception 'Lệnh không hợp lệ'; end if;
  if p_loai <> 'chao_lai' and not public.ck_quan_tri() then raise exception 'Chỉ Chủ nhiệm, Phó Chủ nhiệm điều khiển được màn LED'; end if;
  if p_loai in ('chao_lai','len_dau','bo_hang') and not exists (select 1 from public.ck_khach where id = p_id and den_luc is not null) then raise exception 'Khách chưa check-in'; end if;
  insert into public.ck_luot (khach_id, loai) values (case when p_loai in ('chao_lai','len_dau','bo_hang') then p_id end, p_loai);
end $$;

-- Xóa sạch dữ liệu điền trước (chỉ Chủ nhiệm)
create or replace function public.ck_xoa_het() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if public.vai_tro_toi() is distinct from 'chu_nhiem' then raise exception 'Chỉ Chủ nhiệm được xóa toàn bộ'; end if;
  delete from public.ck_khach where true; get diagnostics n = row_count;
  return n;
end $$;

-- Đặt lại toàn bộ check-in (sau buổi tập dượt)
create or replace function public.ck_dat_lai() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.ck_quan_tri() then raise exception 'Chỉ Chủ nhiệm, Phó Chủ nhiệm được đặt lại'; end if;
  update public.ck_khach set den_luc = null, den_boi = null where den_luc is not null; get diagnostics n = row_count;
  delete from public.ck_luot where true;
  return n;
end $$;

revoke all on function public.ck_vao(uuid, timestamptz), public.ck_huy(uuid), public.ck_lenh(text, uuid), public.ck_xoa_het(), public.ck_dat_lai() from public, anon;
grant execute on function public.ck_vao(uuid, timestamptz), public.ck_huy(uuid), public.ck_lenh(text, uuid), public.ck_xoa_het(), public.ck_dat_lai() to authenticated;

-- Báo thay đổi tức thì cho màn LED
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ck_luot') then
      alter publication supabase_realtime add table public.ck_luot; end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ck_cai_dat') then
      alter publication supabase_realtime add table public.ck_cai_dat; end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ck_khach') then
      alter publication supabase_realtime add table public.ck_khach; end if;
  end if;
end $$;

-- Kho ảnh logo và nền
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('su-kien', 'su-kien', true, 15000000, array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/m4a','audio/aac','audio/ogg'])
  on conflict (id) do update set public = true, file_size_limit = 15000000, allowed_mime_types = array['image/jpeg','image/png','image/webp','audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/m4a','audio/aac','audio/ogg'];
drop policy if exists su_kien_them on storage.objects;
create policy su_kien_them on storage.objects for insert to authenticated
  with check (bucket_id = 'su-kien' and name ~ '^[0-9a-f-]{36}\.(jpg|png|webp|mp3|m4a|ogg)$' and (select public.ck_quan_tri()));

-- Danh sách điền trước (chỉ thêm khi bảng đang trống)
insert into public.ck_khach (ten, nhom, don_vi, ten_chay, vi_tri, thu_tu, logo, logo_nen)
select * from (values
  ('TS. Phan Minh Tâm','Giảng viên','Giảng viên bộ môn Tiếng Trung Quốc, Trường ĐH CNTT&TT','Bộ môn Tiếng Trung Quốc','vip',0,'anh/nganh-nntq.jpg','#fdfdfd'),
  ('Ông Dương Đức Anh','Đại biểu','Giám đốc điều hành, Trung tâm Ngoại ngữ Tuấn Kiệt','Trung tâm Ngoại ngữ Tuấn Kiệt','vip',1,'anh/tuan-kiet.jpg','#ffffff'),
  ('BCH Hội Sinh viên','Đại biểu','Trường ĐH CNTT&TT','BCH Hội Sinh viên trường','vip',2,'','#ffffff'),
  ('BCH Đoàn Thanh niên','Đại biểu','Trường ĐH CNTT&TT','BCH Đoàn Thanh niên trường','vip',3,'','#ffffff'),
  ('Anh Phạm Gia Hoan','Cựu thành viên','Chủ nhiệm BCN khóa I, II','Ban Chủ nhiệm các khóa','trai',4,'','#ffffff'),
  ('Chị Nguyễn Thị Hoài Thương','Cựu thành viên','Phó Chủ nhiệm BCN khóa I, II','Ban Chủ nhiệm các khóa','trai',5,'','#ffffff'),
  ('Anh Tống Lực Tường','Cựu thành viên','Phó Chủ nhiệm BCN khóa I, II','Ban Chủ nhiệm các khóa','trai',6,'','#ffffff'),
  ('Anh Trần Nhật Minh','Cựu thành viên','Ủy viên BCN khóa II','Ban Chủ nhiệm các khóa','trai',7,'','#ffffff'),
  ('Chị Hà Hạnh Hằng','Cựu thành viên','Ủy viên BCN khóa II','Ban Chủ nhiệm các khóa','trai',8,'','#ffffff'),
  ('Anh Đặng Văn Hoàng','Cựu thành viên','Ủy viên BCN khóa I','Ban Chủ nhiệm các khóa','trai',9,'','#ffffff'),
  ('CLB Tiếng Trung','Đại biểu','Trường ĐH Khoa học','CLB Tiếng Trung – Trường ĐH Khoa học','trai',10,'anh/tt-tnus.jpg','#ffffff'),
  ('CLB Hán ngữ 3C','Đại biểu','Trường Ngoại ngữ - ĐHTN','CLB Hán ngữ 3C – Trường Ngoại ngữ - ĐHTN','trai',11,'anh/hanngu-3c.jpg','#d50e07'),
  ('CLB Tiếng Trung HJ','Đại biểu','Trường ĐH Kỹ thuật Công nghiệp','CLB Tiếng Trung HJ – Trường ĐH Kỹ thuật Công nghiệp','trai',12,'anh/tt-hj-tnut.jpg','#ad1d1d'),
  ('CLB Tiếng Trung','Đại biểu','Trường ĐH Kinh tế','CLB Tiếng Trung – Trường ĐH Kinh tế','trai',13,'anh/tt-tueba.jpg','#fdfdfb'),
  ('CLB Sinh viên Tình nguyện','Đại biểu','ĐHTN','CLB Sinh viên Tình nguyện – ĐHTN','trai',14,'anh/svtn.jpg','#ffffff'),
  ('CLB Tiếng Trung','Đại biểu','Khoa Quốc tế','CLB Tiếng Trung – Khoa Quốc tế','trai',15,'anh/tt-khoaqt.jpg','#ffffff'),
  ('CLB Văn nghệ xung kích','Đại biểu','Trường Ngoại ngữ - ĐHTN','CLB Văn nghệ xung kích – Trường Ngoại ngữ - ĐHTN','trai',16,'anh/vnxk.jpg','#f9322b'),
  ('CLB Tình nguyện và Tuyên truyền','Đại biểu','Trường ĐH CNTT&TT','CLB Tình nguyện và Tuyên truyền','phai',17,'anh/tinh-nguyen-tt.jpg','#ffffff'),
  ('CLB Tuyên truyền và Vận động hiến máu','Đại biểu','Trường ĐH CNTT&TT','CLB Tuyên truyền và Vận động hiến máu','phai',18,'anh/hien-mau.jpg','#ffffff'),
  ('CLB Taekwondo','Đại biểu','Trường ĐH CNTT&TT','CLB Taekwondo','phai',19,'anh/taekwondo.jpg','#fefefe'),
  ('CLB Võ thuật Tự vệ','Đại biểu','Trường ĐH CNTT&TT','CLB Võ thuật Tự vệ','phai',20,'anh/vo-tu-ve2.jpg','#fefefe'),
  ('CLB Sách và Hành động','Đại biểu','Trường ĐH CNTT&TT','CLB Sách và Hành động','phai',21,'anh/sach-hd.jpg','#ffffff'),
  ('CLB Thể thao điện tử','Đại biểu','Trường ĐH CNTT&TT','CLB Thể thao điện tử','phai',22,'anh/logo-dientu.jpg','#000000'),
  ('CLB Phát thanh','Đại biểu','Trường ĐH CNTT&TT','CLB Phát thanh','phai',23,'anh/phat-thanh.jpg','#f5f8fd'),
  ('CLB Cờ','Đại biểu','Trường ĐH CNTT&TT','CLB Cờ','phai',24,'anh/co.jpg','#ffffff'),
  ('CLB Tiếng Anh','Đại biểu','Trường ĐH CNTT&TT','CLB Tiếng Anh','phai',25,'anh/tieng-anh.jpg','#531e3c'),
  ('CLB Tin học','Đại biểu','Trường ĐH CNTT&TT','CLB Tin học','phai',26,'anh/tin-hoc.jpg','#ffffff'),
  ('CLB Âm nhạc','Đại biểu','Trường ĐH CNTT&TT','CLB Âm nhạc','phai',27,'anh/am-nhac.jpg','#ffffff'),
  ('CLB Vovinam','Đại biểu','Trường ĐH CNTT&TT','CLB Vovinam','phai',28,'anh/vovinam.jpg','#ffffff'),
  ('CLB Bóng rổ','Đại biểu','Trường ĐH CNTT&TT','CLB Bóng rổ','phai',29,'anh/bong-ro.jpg','#000000'),
  ('CLB Võ Cổ truyền','Đại biểu','Trường ĐH CNTT&TT','CLB Võ Cổ truyền','phai',30,'anh/vo-co-truyen.jpg','#ffffff'),
  ('CLB Bóng chuyền','Đại biểu','Trường ĐH CNTT&TT','CLB Bóng chuyền','phai',31,'anh/bong-chuyen.jpg','#fefefe'),
  ('CLB Điện tử','Đại biểu','Trường ĐH CNTT&TT','CLB Điện tử','phai',32,'anh/dien-tu.jpg','#e6e5ea'),
  ('CLB Sinh viên 5 Tốt','Đại biểu','Trường ĐH CNTT&TT','CLB Sinh viên 5 Tốt','phai',33,'anh/sv5t.jpg','#000c60'),
  ('CLB Nghiên cứu Khoa học','Đại biểu','Trường ĐH CNTT&TT','CLB Nghiên cứu Khoa học','phai',34,'anh/nckh.jpg','#ffffff'),
  ('CLB Quản trị kinh doanh số','Đại biểu','Trường ĐH CNTT&TT','CLB Quản trị kinh doanh số','phai',35,'anh/qtkds.jpg','#dcefeb'),
  ('CLB An toàn thông tin','Đại biểu','Trường ĐH CNTT&TT','CLB An toàn thông tin','phai',36,'anh/attt.jpg','#ffffff')
) as v(ten, nhom, don_vi, ten_chay, vi_tri, thu_tu, logo, logo_nen)
where not exists (select 1 from public.ck_khach);

-- Live chat giữa lễ tân và quản trị (thay bộ đàm)
create table if not exists public.ck_chat (
  id bigint generated always as identity primary key,
  luc timestamptz not null default now(),
  uid uuid,
  ten text not null default '',
  trang text not null default 'le_tan',
  noi_dung text not null
);
alter table public.ck_chat drop constraint if exists ck_chat_hop_le;
alter table public.ck_chat add constraint ck_chat_hop_le check (char_length(noi_dung) between 1 and 500 and char_length(ten) <= 80 and trang in ('le_tan', 'quan_tri'));
create index if not exists ck_chat_luc on public.ck_chat (luc desc);
alter table public.ck_chat enable row level security;
revoke all on public.ck_chat from anon, authenticated;
grant select on public.ck_chat to authenticated;
drop policy if exists doc on public.ck_chat; create policy doc on public.ck_chat for select to authenticated using ((select public.co_quyen('su_kien')));

create or replace function public.ck_chat_gui(p_noi_dung text, p_trang text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare t text := btrim(coalesce(p_noi_dung, '')); n text; i bigint;
begin
  if not public.co_quyen('su_kien') then raise exception 'Tài khoản chưa có quyền'; end if;
  if t = '' then raise exception 'Tin nhắn trống'; end if;
  if char_length(t) > 500 then raise exception 'Tin nhắn dài quá 500 ký tự'; end if;
  if (select count(*) from public.ck_chat where uid = auth.uid() and luc > now() - interval '1 minute') >= 30 then
    raise exception 'Gửi nhanh quá, đợi một chút rồi gửi tiếp'; end if;
  select left(b.ho_ten, 80) into n from public.bcn b where b.uid = auth.uid() limit 1;
  n := coalesce(nullif(btrim(n), ''), split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1), 'Thành viên');
  insert into public.ck_chat (uid, ten, trang, noi_dung)
    values (auth.uid(), left(n, 80), case when p_trang = 'quan_tri' then 'quan_tri' else 'le_tan' end, t) returning id into i;
  return i;
end $$;

create or replace function public.ck_chat_xoa() returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not public.ck_quan_tri() then raise exception 'Chỉ Chủ nhiệm, Phó Chủ nhiệm được xóa tin nhắn'; end if;
  delete from public.ck_chat where true; get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.ck_chat_gui(text, text), public.ck_chat_xoa() from public, anon;
grant execute on function public.ck_chat_gui(text, text), public.ck_chat_xoa() to authenticated;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ck_chat') then
    alter publication supabase_realtime add table public.ck_chat; end if;
end $$;
notify pgrst, 'reload schema';

-- ============ Lễ tân đăng nhập bằng mã (không cần tài khoản CLB) ============
-- Chủ nhiệm, Phó nhập họ tên lễ tân ở trang quản trị, hệ thống sinh mã 6 số. Lễ tân mở trang lễ tân, nhập mã là dùng được:
-- check-in, hoàn tác, chào lại, nhắn tin. Đổi mã hoặc xóa lễ tân thì máy đang dùng mã đó bị đẩy ra ngay.
create table if not exists public.ck_le_tan (
  id uuid primary key default gen_random_uuid(),
  ten text not null,
  ma text not null unique,
  tao timestamptz not null default now()
);
alter table public.ck_le_tan drop constraint if exists ck_le_tan_hop_le;
alter table public.ck_le_tan add constraint ck_le_tan_hop_le check (char_length(btrim(ten)) between 1 and 80 and ma ~ '^[0-9]{6}$');
create table if not exists public.ck_lt_phien (
  token text primary key,
  le_tan_id uuid not null references public.ck_le_tan(id) on delete cascade,
  tao timestamptz not null default now(),
  lan_cuoi timestamptz not null default now()
);
create table if not exists public.ck_lt_sai (id bigint generated always as identity primary key, ip text not null, luc timestamptz not null default now());
create index if not exists ck_lt_sai_ip on public.ck_lt_sai (ip, luc);
alter table public.ck_le_tan enable row level security;
alter table public.ck_lt_phien enable row level security;
alter table public.ck_lt_sai enable row level security;
revoke all on public.ck_le_tan, public.ck_lt_phien, public.ck_lt_sai from anon, authenticated;

-- Kiểm tra phiên lễ tân; trả về lễ tân hoặc báo lỗi (dùng nội bộ)
create or replace function public.ck_lt_kiem(p_phien text) returns public.ck_le_tan
language plpgsql security definer set search_path = '' as $$
declare l public.ck_le_tan;
begin
  select t.* into l from public.ck_lt_phien p join public.ck_le_tan t on t.id = p.le_tan_id
    where p.token = p_phien and p.lan_cuoi > now() - interval '3 days';
  if not found then raise exception 'Phiên đăng nhập lễ tân đã hết hoặc mã đã bị đổi. Nhập lại mã.'; end if;
  update public.ck_lt_phien set lan_cuoi = now() where token = p_phien and lan_cuoi < now() - interval '15 seconds';
  return l;
end $$;

create or replace function public.ck_lt_vao(p_ma text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare h json := nullif(current_setting('request.headers', true), '')::json; v_ip text; l public.ck_le_tan; tk text;
begin
  v_ip := left(coalesce(nullif(btrim(split_part(h ->> 'x-forwarded-for', ',', 1)), ''), h ->> 'cf-connecting-ip', h ->> 'x-real-ip', 'khong-ro'), 80);
  delete from public.ck_lt_sai where luc < now() - interval '1 day';
  if (select count(*) from public.ck_lt_sai where ip = v_ip and luc > now() - interval '15 minutes') >= 10
     or (select count(*) from public.ck_lt_sai where luc > now() - interval '15 minutes') >= 300 then
    return jsonb_build_object('loi', 'Nhập sai quá nhiều lần. Đợi 15 phút rồi thử lại, hoặc nhờ ban tổ chức kiểm tra mã.'); end if;
  select * into l from public.ck_le_tan where ma = btrim(coalesce(p_ma, ''));
  -- Ghi lần nhập sai rồi trả lỗi (không raise để lần ghi không bị hủy)
  if not found then insert into public.ck_lt_sai (ip) values (v_ip); return jsonb_build_object('loi', 'Mã đăng nhập không đúng'); end if;
  tk := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.ck_lt_phien (token, le_tan_id) values (tk, l.id);
  return jsonb_build_object('phien', tk, 'id', l.id, 'ten', l.ten);
end $$;

create or replace function public.ck_lt_ai(p_phien text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.ck_le_tan := public.ck_lt_kiem(p_phien);
begin return jsonb_build_object('id', l.id, 'ten', l.ten); end $$;

create or replace function public.ck_lt_ra(p_phien text) returns void
language sql security definer set search_path = '' as $$ delete from public.ck_lt_phien where token = p_phien $$;

create or replace function public.ck_lt_check_in(p_phien text, p_id uuid, p_luc timestamptz default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.ck_le_tan := public.ck_lt_kiem(p_phien); v public.ck_khach;
begin
  select * into v from public.ck_khach where id = p_id for update;
  if not found then raise exception 'Không tìm thấy khách'; end if;
  if v.den_luc is not null then return jsonb_build_object('da_den', true, 'luc', v.den_luc); end if;
  update public.ck_khach set den_luc = case when p_luc is null then now() else least(greatest(p_luc, now() - interval '1 day'), now()) end, den_boi = null
    where id = p_id returning * into v;
  insert into public.ck_luot (khach_id, loai) values (p_id, 'vao');
  return jsonb_build_object('da_den', false, 'luc', v.den_luc);
end $$;

create or replace function public.ck_lt_huy(p_phien text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l public.ck_le_tan := public.ck_lt_kiem(p_phien);
begin
  update public.ck_khach set den_luc = null, den_boi = null where id = p_id;
  if not found then raise exception 'Không tìm thấy khách'; end if;
  insert into public.ck_luot (khach_id, loai) values (p_id, 'huy');
end $$;

create or replace function public.ck_lt_chao_lai(p_phien text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l public.ck_le_tan := public.ck_lt_kiem(p_phien);
begin
  if not exists (select 1 from public.ck_khach where id = p_id and den_luc is not null) then raise exception 'Khách chưa check-in'; end if;
  insert into public.ck_luot (khach_id, loai) values (p_id, 'chao_lai');
end $$;

create or replace function public.ck_lt_chat_gui(p_phien text, p_noi_dung text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare l public.ck_le_tan := public.ck_lt_kiem(p_phien); t text := btrim(coalesce(p_noi_dung, '')); i bigint;
begin
  if t = '' then raise exception 'Tin nhắn trống'; end if;
  if char_length(t) > 500 then raise exception 'Tin nhắn dài quá 500 ký tự'; end if;
  if (select count(*) from public.ck_chat where uid = l.id and luc > now() - interval '1 minute') >= 30 then
    raise exception 'Gửi nhanh quá, đợi một chút rồi gửi tiếp'; end if;
  insert into public.ck_chat (uid, ten, trang, noi_dung) values (l.id, left(l.ten, 80), 'le_tan', t) returning id into i;
  return i;
end $$;

-- Lễ tân dùng mã không nhận tin tức thì được nên lấy tin mới vài giây một lần; "moi_nhat" để biết khi tin đã bị xóa
create or replace function public.ck_lt_chat_doc(p_phien text, p_sau bigint default 0) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.ck_le_tan := public.ck_lt_kiem(p_phien);
begin
  return jsonb_build_object('moi_nhat', (select max(id) from public.ck_chat),
    'ds', coalesce((select jsonb_agg(to_jsonb(x) order by x.id) from (select id, luc, uid, ten, trang, noi_dung from public.ck_chat where id > coalesce(p_sau, 0) order by id desc limit 100) x), '[]'::jsonb));
end $$;

-- Quản lý lễ tân (Chủ nhiệm, Phó)
create or replace function public.ck_lt_ma_ngau_nhien() returns text
language plpgsql security definer set search_path = '' as $$
declare m text;
begin
  loop
    m := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
    exit when not exists (select 1 from public.ck_le_tan where ma = m);
  end loop;
  return m;
end $$;

create or replace function public.ck_lt_ds() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ck_quan_tri() then raise exception 'Chỉ Chủ nhiệm, Phó Chủ nhiệm quản lý lễ tân'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'ten', t.ten, 'ma', t.ma, 'tao', t.tao,
      'lan_cuoi', (select max(p.lan_cuoi) from public.ck_lt_phien p where p.le_tan_id = t.id),
      'so_may', (select count(*) from public.ck_lt_phien p where p.le_tan_id = t.id and p.lan_cuoi > now() - interval '2 minutes')) order by t.tao)
    from public.ck_le_tan t), '[]'::jsonb);
end $$;

create or replace function public.ck_lt_them(p_ten text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare l public.ck_le_tan;
begin
  if not public.ck_quan_tri() then raise exception 'Chỉ Chủ nhiệm, Phó Chủ nhiệm quản lý lễ tân'; end if;
  if char_length(btrim(coalesce(p_ten, ''))) not between 1 and 80 then raise exception 'Họ tên từ 1 đến 80 ký tự'; end if;
  if (select count(*) from public.ck_le_tan) >= 50 then raise exception 'Tối đa 50 lễ tân'; end if;
  insert into public.ck_le_tan (ten, ma) values (btrim(p_ten), public.ck_lt_ma_ngau_nhien()) returning * into l;
  return to_jsonb(l);
end $$;

create or replace function public.ck_lt_sua(p_id uuid, p_ten text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ck_quan_tri() then raise exception 'Chỉ Chủ nhiệm, Phó Chủ nhiệm quản lý lễ tân'; end if;
  if char_length(btrim(coalesce(p_ten, ''))) not between 1 and 80 then raise exception 'Họ tên từ 1 đến 80 ký tự'; end if;
  update public.ck_le_tan set ten = btrim(p_ten) where id = p_id;
end $$;

create or replace function public.ck_lt_doi_ma(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare m text;
begin
  if not public.ck_quan_tri() then raise exception 'Chỉ Chủ nhiệm, Phó Chủ nhiệm quản lý lễ tân'; end if;
  m := public.ck_lt_ma_ngau_nhien();
  update public.ck_le_tan set ma = m where id = p_id;
  if not found then raise exception 'Không tìm thấy lễ tân'; end if;
  delete from public.ck_lt_phien where le_tan_id = p_id;
  return m;
end $$;

create or replace function public.ck_lt_xoa(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.ck_quan_tri() then raise exception 'Chỉ Chủ nhiệm, Phó Chủ nhiệm quản lý lễ tân'; end if;
  delete from public.ck_le_tan where id = p_id;
end $$;

revoke all on function public.ck_lt_kiem(text), public.ck_lt_ma_ngau_nhien() from public, anon, authenticated;
revoke all on function public.ck_lt_vao(text), public.ck_lt_ai(text), public.ck_lt_ra(text), public.ck_lt_check_in(text, uuid, timestamptz), public.ck_lt_huy(text, uuid),
  public.ck_lt_chao_lai(text, uuid), public.ck_lt_chat_gui(text, text), public.ck_lt_chat_doc(text, bigint),
  public.ck_lt_ds(), public.ck_lt_them(text), public.ck_lt_sua(uuid, text), public.ck_lt_doi_ma(uuid), public.ck_lt_xoa(uuid) from public;
grant execute on function public.ck_lt_vao(text), public.ck_lt_ai(text), public.ck_lt_ra(text), public.ck_lt_check_in(text, uuid, timestamptz), public.ck_lt_huy(text, uuid),
  public.ck_lt_chao_lai(text, uuid), public.ck_lt_chat_gui(text, text), public.ck_lt_chat_doc(text, bigint) to anon, authenticated;
grant execute on function public.ck_lt_ds(), public.ck_lt_them(text), public.ck_lt_sua(uuid, text), public.ck_lt_doi_ma(uuid), public.ck_lt_xoa(uuid) to authenticated;
notify pgrst, 'reload schema';
