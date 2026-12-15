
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
