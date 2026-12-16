begin;
create or replace function public.nop_don(p jsonb) returns text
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
commit;
