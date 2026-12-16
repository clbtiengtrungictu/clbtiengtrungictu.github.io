begin;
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
create or replace function public.zl_bcn() returns text language sql stable security definer set search_path = '' as $$
  select '⭐ **Ban Chủ nhiệm:**' || coalesce(string_agg(E'\n- ' || public.zl_sach(ho_ten, 60) || ': ' || case vai_tro when 'chu_nhiem' then 'Chủ nhiệm' when 'pho' then 'Phó Chủ nhiệm' else 'Ủy viên' end || case when vai_tro = 'chu_nhiem' or (select (q.quyen ->> 'quy')::boolean from public.vai_tro_quyen q where q.id = bcn.vai_tro) then ', quản lý quỹ' else '' end, '' order by array_position(array['chu_nhiem','pho','uy_vien'], vai_tro), ho_ten), ' chưa có ai.')
  from public.bcn where hoat_dong $$;
commit;
