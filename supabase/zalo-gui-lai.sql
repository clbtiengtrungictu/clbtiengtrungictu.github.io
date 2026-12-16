begin;
alter table public.zalo_tin add column if not exists huy boolean not null default false;
alter table public.thiep_sn add column if not exists cho_gui boolean not null default false;
create or replace function public.zl_tv(k text) returns uuid language sql immutable set search_path = '' as $$
  select substring(k from '^(?:tay:|dg:|sn:[0-9-]{10}:)([0-9a-f]{8}-[0-9a-f-]{27})')::uuid $$;
create or replace function public.zl_gui() returns int language plpgsql security definer set search_path = '' as $$
declare z public.zalo; x public.zalo_tin; r jsonb; tot boolean; n int := 0;
begin
  select * into z from public.zalo where id = 1;
  if z.token is null or z.nhom_id is null then return 0; end if;
  for x in select * from public.zalo_tin where not xong and not huy and lan < 4 and het_han > now() and (luc is null or luc < now() - interval '15 minutes') order by id limit 6 for update skip locked loop
    r := public.zalo_goi(z.token, x.ham, x.noi_dung || jsonb_build_object('chat_id', z.nhom_id), 12000);
    -- Ảnh thiệp hỏng thì gửi chữ để lời chúc vẫn tới
    if x.ham = 'sendPhoto' and r ->> 'error_code' in ('400', '424') then
      r := public.zalo_goi(z.token, 'sendMessage', jsonb_build_object('chat_id', z.nhom_id, 'text', x.noi_dung ->> 'caption'), 12000);
    end if;
    tot := coalesce((r ->> 'ok')::boolean, false); if tot then n := n + 1; end if;
    update public.zalo_tin set xong = tot, lan = lan + 1, luc = clock_timestamp(), loi = case when tot then null else public.zalo_loi(r) end where id = x.id;
    if r ->> 'error_code' in ('401', '429') then exit; end if;
  end loop;
  return n;
end $$;
create or replace function public.zalo_tt() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return (select jsonb_build_object('co_bot', z.token is not null, 'ten_bot', z.ten_bot, 'co_nhom', z.nhom_id is not null, 'nhom_ten', z.nhom_ten,
    'bat', z.bat, 'bat_don', z.bat_don, 'bat_sk', z.bat_sk, 'bat_tuan', z.bat_tuan, 'bat_hoi', z.bat_hoi, 'gio', z.gio, 'mau', z.mau, 'dang_cho', z.ma_cho is not null and z.ma_han > now(),
    'thang_nay', (select count(*) from public.zalo_tin where xong and luc >= (date_trunc('month', public.zl_vn(now())) at time zone 'Asia/Ho_Chi_Minh')),
    'gan_day', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'loai', g.loai, 'ten', g.ten, 'luc', coalesce(g.luc, g.tao), 'xong', g.xong, 'loi', g.loi, 'cho', not g.xong and g.lan < 4 and g.het_han > now(), 'tv', public.zl_tv(g.khoa), 'nam', extract(year from public.zl_vn(g.tao))) order by g.id desc) from (select * from public.zalo_tin where loai <> 'Hỏi đáp' and not huy order by id desc limit 8) g), '[]'))
    from public.zalo z where z.id = 1);
end $$;
create or replace function public.thiep_gui(p_tv uuid, p_nam int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.thiep_sn; ai text; t text; moi boolean;
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if p_nam not between 2026 and 2100 then raise exception 'Năm chưa đúng'; end if;
  select ho_ten into ai from public.bcn where uid = auth.uid(); select ho_ten into t from public.thanh_vien where id = p_tv; if t is null then raise exception 'Không tìm thấy thành viên'; end if;
  insert into public.thiep_sn (thanh_vien_id, nam) values (p_tv, p_nam) on conflict do nothing;
  update public.thiep_sn set gui_boi = ai, gui_luc = now(), cho_gui = false where thanh_vien_id = p_tv and nam = p_nam and gui_boi is null; moi := found;
  select * into r from public.thiep_sn where thanh_vien_id = p_tv and nam = p_nam;
  if moi and (select bat and nhom_id is not null from public.zalo where id = 1) then perform public.zl_xep('dg:' || p_tv || ':' || p_nam, 'Đã chúc', t, '✅ ' || public.zl_sach(ai, 60) || ' đã gửi lời chúc sinh nhật ' || public.zl_sach(t, 80) || ' sang cộng đồng CLB.', '2 hours'); end if;
  return to_jsonb(r) || jsonb_build_object('moi', moi);
end $$;
create or replace function public.zalo_tin_lai(p_id bigint) returns text language plpgsql security definer set search_path = '' as $$
declare z public.zalo; x public.zalo_tin; r jsonb; tot boolean;
begin
  perform public.zalo_la_cn();
  select * into z from public.zalo where id = 1; if z.token is null or z.nhom_id is null then raise exception 'Bot chưa kết nối nhóm'; end if;
  select * into x from public.zalo_tin where id = p_id and not huy for update;
  if x.id is null or x.loai = 'Hỏi đáp' then raise exception 'Không tìm thấy tin này'; end if;
  if public.zl_tv(x.khoa) is not null then raise exception 'Gửi lại thiệp bằng nút trong trang Sinh nhật'; end if;
  if x.luc > now() - interval '1 minute' then raise exception 'Tin này vừa được gửi. Chờ một phút nếu muốn gửi lại.'; end if;
  r := public.zalo_goi(z.token, x.ham, x.noi_dung || jsonb_build_object('chat_id', z.nhom_id), 6500);
  tot := coalesce((r ->> 'ok')::boolean, false);
  update public.zalo_tin set xong = xong or tot, luc = now(), loi = case when tot then null else public.zalo_loi(r) end where id = p_id;
  return case when tot then 'ok' else public.zalo_loi(r) end;
end $$;
create or replace function public.zalo_tin_huy(p_id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare x public.zalo_tin; tv uuid; n int;
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  select * into x from public.zalo_tin where id = p_id and not huy for update;
  if x.id is null or x.loai = 'Hỏi đáp' then raise exception 'Không tìm thấy tin này'; end if;
  tv := public.zl_tv(x.khoa); if tv is null then perform public.zalo_la_cn(); if x.xong then raise exception 'Tin đã gửi vào nhóm, không hủy được'; end if; end if;
  n := extract(year from public.zl_vn(x.tao));
  update public.zalo_tin set huy = true, khoa = case when khoa like 'dg:%' then 'huy:' || id || ':' || khoa else khoa end where id = p_id or (tv is not null and not xong and public.zl_tv(khoa) = tv) or (tv is not null and khoa = 'dg:' || tv || ':' || n);
  if tv is not null then
    insert into public.thiep_sn (thanh_vien_id, nam) select m.id, n from public.thanh_vien m where m.id = tv on conflict do nothing;
    update public.thiep_sn set gui_boi = null, gui_luc = null, cho_gui = true where thanh_vien_id = tv and nam = n;
  end if;
  perform public.zalo_ghi('Hủy tin Zalo: ' || left(x.loai || ' ' || x.ten, 120));
  return jsonb_build_object('tv', tv, 'nam', n);
end $$;
create or replace function public.thiep_ve_nhom(p_tv uuid, p_nam int) returns text language plpgsql security definer set search_path = '' as $$
declare z public.zalo; m public.thanh_vien; a text; t text; r jsonb; tot boolean;
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  select * into z from public.zalo where id = 1; if z.token is null or z.nhom_id is null then raise exception 'Bot chưa kết nối nhóm. Vào Cài đặt, mục Bot Zalo.'; end if;
  select * into m from public.thanh_vien where id = p_tv and deleted_at is null; if m.id is null then raise exception 'Không tìm thấy thành viên'; end if;
  if m.khong_chuc then raise exception 'Bạn này chọn không chúc sinh nhật trong nhóm'; end if;
  if exists (select 1 from public.zalo_tin where khoa like 'tay:' || p_tv || ':%' and xong and luc > now() - interval '1 minute') then raise exception 'Thiệp này vừa được gửi vào nhóm. Chờ một phút nếu muốn gửi lại.'; end if;
  if (select count(*) from public.zalo_tin where khoa like 'tay:%' and tao > now() - interval '1 hour') >= 40 then raise exception 'Đã gửi quá nhiều thiệp trong một giờ. Thử lại sau.'; end if;
  select anh into a from public.thiep_sn where thanh_vien_id = p_tv and nam = p_nam;
  t := public.zl_sach(m.ho_ten, 80) || case when coalesce(m.chi_hoi, '') <> '' then ' (' || public.zl_sach(m.chi_hoi, 40) || ')' else '' end;
  if a is null then r := '{"ok":false,"error_code":424}'; else r := public.zalo_goi(z.token, 'sendPhoto', jsonb_build_object('chat_id', z.nhom_id, 'photo', a, 'caption', left(replace(z.mau, '{ten}', t), 2000)), 6500); end if;
  tot := coalesce((r ->> 'ok')::boolean, false);
  if tot then update public.zalo_tin set huy = true where not xong and khoa like 'sn:%' and public.zl_tv(khoa) = p_tv; end if;
  insert into public.zalo_tin (khoa, loai, ten, noi_dung, het_han, luc, xong, lan, loi) values ('tay:' || p_tv || ':' || extract(epoch from clock_timestamp()), 'Thiệp gửi tay', t, '{}', now(), now(), tot, 4, case when tot then null else public.zalo_loi(r) end);
  return case when tot then 'ok' else public.zalo_loi(r) end;
end $$;
revoke all on function public.zl_tv(text), public.zl_gui(), public.zalo_tt(), public.thiep_gui(uuid, int), public.zalo_tin_lai(bigint), public.zalo_tin_huy(bigint) from public, anon, authenticated;
grant execute on function public.zalo_tt(), public.thiep_gui(uuid, int), public.zalo_tin_lai(bigint), public.zalo_tin_huy(bigint) to authenticated;
notify pgrst, 'reload schema';
commit;
