begin;
-- Danh sách câu hỏi nhanh, Chủ nhiệm sửa được trên web. Trong câu trả lời, {quỹ} {lịch} {đơn} {việc} {sinh nhật} {vắng} {web} được thay bằng số liệu lúc hỏi
create table if not exists public.zalo_hoi (
  id uuid primary key default gen_random_uuid(), tu_khoa text not null, mo_ta text not null default '', tra_loi text not null,
  bat boolean not null default true, thu_tu int not null default 100
);
alter table public.zalo_hoi enable row level security;
revoke all on public.zalo_hoi from public, anon, authenticated;
insert into public.zalo_hoi (tu_khoa, mo_ta, tra_loi, thu_tu) select * from (values
  ('quỹ, đóng quỹ, thu quỹ, tiền', 'số dư và số người chưa đóng', '{quỹ}', 1), ('lịch, sự kiện, buổi, sinh hoạt', 'các buổi 14 ngày tới', '{lịch}', 2),
  ('đơn, đăng ký', 'đơn đăng ký chờ duyệt', '{đơn}', 3), ('việc, công việc, hạn', 'việc quá hạn và sắp đến hạn', '{việc}', 4),
  ('sinh nhật, sn', '14 ngày tới', '{sinh nhật}', 5), ('vắng, chuyên cần', 'người vắng từ 3 buổi liên tiếp', '{vắng}', 6)) v
  where not exists (select 1 from public.zalo_hoi);
create or replace function public.zl_dap(p text) returns text language plpgsql stable security definer set search_path = '' as $$
declare q text := ' ' || btrim(regexp_replace(public.zl_kd(p), '[^a-z0-9一-鿿]+', ' ', 'g')) || ' '; t text;
begin
  -- Từ khóa dài nhất khớp trọn từ được ưu tiên; từ khóa chữ Hán chỉ cần nằm trong câu
  select h.tra_loi into t from public.zalo_hoi h cross join lateral regexp_split_to_table(h.tu_khoa, '\s*[,;\n]\s*') k(tu)
    cross join lateral (select btrim(regexp_replace(public.zl_kd(k.tu), '[^a-z0-9一-鿿]+', ' ', 'g')) c) x
    where h.bat and x.c <> '' and position(case when x.c ~ '[一-鿿]' then x.c else ' ' || x.c || ' ' end in q) > 0 order by length(x.c) desc, h.thu_tu limit 1;
  if t is null then
    return coalesce((select E'Em là bot tự động của CLB. Nhắc tên em kèm một trong các từ sau:\n' || string_agg('- **' || btrim(split_part(h.tu_khoa, ',', 1)) || '**' || case when h.mo_ta <> '' then ': ' || h.mo_ta else '' end, E'\n' order by h.thu_tu, h.tu_khoa) from public.zalo_hoi h where h.bat), 'Em là bot tự động của CLB. Hiện chưa có câu hỏi nào được cài.');
  end if;
  if position('{quỹ}' in t) > 0 then t := replace(t, '{quỹ}', public.zl_quy()); end if;
  if position('{lịch}' in t) > 0 then t := replace(t, '{lịch}', public.zl_lich(14)); end if;
  if position('{đơn}' in t) > 0 then t := replace(t, '{đơn}', public.zl_don()); end if;
  if position('{việc}' in t) > 0 then t := replace(t, '{việc}', public.zl_viec()); end if;
  if position('{sinh nhật}' in t) > 0 then t := replace(t, '{sinh nhật}', public.zl_sn(14)); end if;
  if position('{vắng}' in t) > 0 then t := replace(t, '{vắng}', public.zl_vang()); end if;
  return replace(t, '{web}', (select web from public.zalo where id = 1));
end $$;
-- ---------- Quản lý câu hỏi nhanh, đưa thiệp về chờ gửi ----------
create or replace function public.zalo_hoi_ds() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return coalesce((select jsonb_agg(to_jsonb(h) order by h.thu_tu, h.tu_khoa) from public.zalo_hoi h), '[]');
end $$;
create or replace function public.zalo_hoi_luu(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k text := btrim(normalize(coalesce(p ->> 'tu_khoa', ''), NFC)); t text := btrim(normalize(coalesce(p ->> 'tra_loi', ''), NFC)); i uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform public.zalo_la_cn();
  if k !~ '[[:alnum:]]' or length(k) > 200 then raise exception 'Từ khóa từ 1 đến 200 ký tự'; end if;
  if length(t) not between 1 and 1500 then raise exception 'Câu trả lời từ 1 đến 1500 ký tự'; end if;
  if i is null then
    if (select count(*) from public.zalo_hoi) >= 40 then raise exception 'Tối đa 40 câu hỏi'; end if;
    insert into public.zalo_hoi (tu_khoa, mo_ta, tra_loi, bat) values (k, left(btrim(coalesce(p ->> 'mo_ta', '')), 100), t, coalesce((p ->> 'bat')::boolean, true));
  else
    update public.zalo_hoi set tu_khoa = k, mo_ta = left(btrim(coalesce(p ->> 'mo_ta', '')), 100), tra_loi = t, bat = coalesce((p ->> 'bat')::boolean, bat) where id = i;
    if not found then raise exception 'Câu hỏi này đã bị xóa'; end if;
  end if;
  perform public.zalo_ghi('Câu hỏi nhanh Zalo: ' || left(k, 80));
  return public.zalo_hoi_ds();
end $$;
create or replace function public.zalo_hoi_xoa(p_id uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k text;
begin
  perform public.zalo_la_cn(); delete from public.zalo_hoi where id = p_id returning tu_khoa into k;
  if k is not null then perform public.zalo_ghi('Xóa câu hỏi nhanh Zalo: ' || left(k, 80)); end if;
  return public.zalo_hoi_ds();
end $$;
-- Xem trước bot sẽ trả lời gì, không gửi vào nhóm
create or replace function public.zalo_hoi_thu(p text) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return left(public.zl_dap(left(p, 300)), 2000);
end $$;
create or replace function public.thiep_cho(p_tv uuid, p_nam int) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  update public.zalo_tin set huy = true, khoa = 'huy:' || id || ':' || khoa where khoa = 'dg:' || p_tv || ':' || p_nam;
  update public.thiep_sn set gui_boi = null, gui_luc = null, cho_gui = true where thanh_vien_id = p_tv and nam = p_nam;
end $$;

revoke all on function public.zl_dap(text), public.zalo_hoi_ds(), public.zalo_hoi_luu(jsonb), public.zalo_hoi_xoa(uuid), public.zalo_hoi_thu(text), public.thiep_cho(uuid, int) from public, anon, authenticated;
grant execute on function public.zalo_hoi_ds(), public.zalo_hoi_luu(jsonb), public.zalo_hoi_xoa(uuid), public.zalo_hoi_thu(text), public.thiep_cho(uuid, int) to authenticated;
notify pgrst, 'reload schema';
commit;
