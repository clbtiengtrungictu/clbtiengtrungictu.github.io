-- Bấm nút trên web: gửi ngay thiệp kèm lời chúc vào nhóm Ban Chủ nhiệm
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
  insert into public.zalo_tin (khoa, loai, ten, noi_dung, het_han, luc, xong, lan, loi) values ('tay:' || p_tv || ':' || extract(epoch from clock_timestamp()), 'Thiệp gửi tay', t, '{}', now(), now(), tot, 4, case when tot then null else public.zalo_loi(r) end);
  return case when tot then 'ok' else public.zalo_loi(r) end;
end $$;
revoke all on function public.thiep_ve_nhom(uuid, int) from public, anon, authenticated;
grant execute on function public.thiep_ve_nhom(uuid, int) to authenticated;
notify pgrst, 'reload schema';
