-- Bot hiểu ngày trong câu hỏi: "điểm danh 20/12", "có mặt 20/12/2026", "lịch 24/12"
-- Câu hỏi đã được bỏ dấu, ký tự / - . thành khoảng trắng nên 20/12/2026 đến đây là "20 12 2026"
create or replace function public.zl_ngay(w text) returns date language plpgsql stable set search_path = '' as $$
declare m text[]; d int; t int; n int; h date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; r date; c date;
begin
  m := regexp_match(coalesce(w, ''), '(?:^|\s)(\d{1,2})\s+(\d{1,2})(?:\s+(\d{4}|\d{2}))?(?:\s|$)');
  if m is null then return null; end if;
  d := m[1]::int; t := m[2]::int;
  if t not between 1 and 12 or d not between 1 and 31 then return 'infinity'; end if;
  if m[3] is not null then
    n := m[3]::int; if n < 100 then n := n + 2000; end if;
    begin return make_date(n, t, d); exception when others then return 'infinity'; end;
  end if;
  -- Không ghi năm: lấy ngày gần hôm nay nhất (29/12 hỏi vào tháng 1 là năm trước)
  foreach n in array array[extract(year from h)::int - 1, extract(year from h)::int, extract(year from h)::int + 1] loop
    begin c := make_date(n, t, d); exception when others then continue; end;
    if r is null or abs(c - h) < abs(r - h) then r := c; end if;
  end loop;
  return coalesce(r, 'infinity');
end $$;

-- Kết quả điểm danh của một buổi
create or replace function public.zl_dd1(s public.su_kien, k text) returns text language plpgsql stable security definer set search_path = '' as $$
declare c text[]; p text[]; v text[]; h text[]; d text;
begin
  select array_agg(m.ho_ten order by m.ho_ten) filter (where x.trang_thai = 'co_mat'), array_agg(m.ho_ten order by m.ho_ten) filter (where x.trang_thai = 'vang_phep'), array_agg(m.ho_ten order by m.ho_ten) filter (where x.trang_thai = 'vang'), array_agg(m.ho_ten order by m.ho_ten) filter (where x.id is null)
    into c, p, v, h from public.thanh_vien m left join public.diem_danh x on x.su_kien_id = s.id and x.thanh_vien_id = m.id where m.deleted_at is null and (m.trang_thai = 'Hoạt động' or x.id is not null);
  d := '**' || public.zl_sach(s.ten, 80) || '**, ' || public.zl_khi(s.bat_dau);
  if coalesce(cardinality(c), 0) + coalesce(cardinality(p), 0) + coalesce(cardinality(v), 0) = 0 then return '✅ ' || d || E'\nBuổi này chưa điểm danh ai.'; end if;
  return case k
    when 'co_mat' then '✅ ' || d || E'\nCó mặt **' || coalesce(cardinality(c), 0) || '**: ' || public.zl_ten(c)
    when 'phep' then '🟡 ' || d || E'\nVắng có phép **' || coalesce(cardinality(p), 0) || '**: ' || public.zl_ten(p)
    when 'khong' then '🔴 ' || d || E'\nVắng không phép **' || coalesce(cardinality(v), 0) || '**: ' || public.zl_ten(v)
    when 'vang' then '🚶 ' || d || E'\nVắng có phép **' || coalesce(cardinality(p), 0) || '**: ' || public.zl_ten(p, 500) || E'\nVắng không phép **' || coalesce(cardinality(v), 0) || '**: ' || public.zl_ten(v, 800)
    when 'chua' then '⏳ ' || d || E'\nChưa điểm danh **' || coalesce(cardinality(h), 0) || '**: ' || public.zl_ten(h)
    else '✅ ' || d || E'\n- Có mặt: **' || coalesce(cardinality(c), 0) || E'**\n- Vắng có phép: ' || coalesce(cardinality(p), 0) || E'\n- Vắng không phép: ' || coalesce(cardinality(v), 0) || E'\n- Chưa điểm danh: ' || coalesce(cardinality(h), 0) end;
end $$;

-- Không có ngày: buổi đang diễn ra hoặc gần nhất. Có ngày: mọi buổi trong ngày đó
drop function if exists public.zl_dd(text);
create or replace function public.zl_dd(k text, p date default null) returns text language plpgsql stable security definer set search_path = '' as $$
declare s public.su_kien; r text; ds text;
begin
  if p is null then
    select * into s from public.su_kien where deleted_at is null and bat_dau <= now() + interval '1 hour' order by bat_dau desc limit 1;
    if s.id is null then return '✅ **Điểm danh:** chưa có buổi nào diễn ra.'; end if;
    return public.zl_dd1(s, k);
  end if;
  if p = 'infinity' then return 'Ngày chưa đúng. Nhắn kèm ngày/tháng, ví dụ **điểm danh 20/12** hoặc **điểm danh 20/12/2026**.'; end if;
  for s in select * from public.su_kien where deleted_at is null and public.zl_vn(bat_dau)::date = p order by bat_dau limit 3 loop
    r := coalesce(r || E'\n\n', '') || public.zl_dd1(s, k);
  end loop;
  if r is not null then return left(r, 1990); end if;
  select string_agg(to_char(public.zl_vn(x.bat_dau), 'DD/MM'), ', ' order by x.bat_dau) into ds
    from (select bat_dau from public.su_kien where deleted_at is null order by abs(extract(epoch from bat_dau - (p::timestamp at time zone 'Asia/Ho_Chi_Minh'))) limit 3) x;
  return '📅 Ngày ' || to_char(p, 'DD/MM/YYYY') || ' không có buổi sinh hoạt nào.' || case when ds is not null then E'\nCác buổi gần ngày đó: ' || ds || '.' else '' end;
end $$;

-- Lịch một ngày, kể cả ngày đã qua
create or replace function public.zl_lich_ngay(p date) returns text language sql stable security definer set search_path = '' as $$
  select case when p = 'infinity' then 'Ngày chưa đúng. Nhắn kèm ngày/tháng, ví dụ **lịch 24/12**.' else
    '📅 **Lịch ngày ' || to_char(p, 'DD/MM/YYYY') || ':**' || coalesce(E'\n' || string_agg('- ' || to_char(public.zl_vn(s.bat_dau), 'HH24:MI') || coalesce('–' || to_char(public.zl_vn(s.ket_thuc), 'HH24:MI'), '') || ': ' || public.zl_sach(s.ten, 80) || case when coalesce(s.dia_diem, '') <> '' then ', ' || public.zl_sach(s.dia_diem, 60) else '' end, E'\n' order by s.bat_dau), ' không có buổi nào.') end
  from public.su_kien s where s.deleted_at is null and public.zl_vn(s.bat_dau)::date = p $$;

create or replace function public.zl_so(k text, q text) returns text language plpgsql stable security definer set search_path = '' as $$
declare n date := public.zl_ngay(q);
begin
  return case k when 'điểm danh' then public.zl_dd('', n) when 'có mặt' then public.zl_dd('co_mat', n) when 'vắng mặt' then public.zl_dd('vang', n) when 'có phép' then public.zl_dd('phep', n) when 'không phép' then public.zl_dd('khong', n) when 'chưa điểm danh' then public.zl_dd('chua', n)
    when 'chuyên cần' then public.zl_cc() when 'vắng' then public.zl_vang() when 'thành viên' then public.zl_thanhvien() when 'các ban' then public.zl_ban() when 'ban chủ nhiệm' then public.zl_bcn() when 'tìm' then public.zl_tim(q)
    when 'quỹ' then public.zl_quy() when 'quỹ từng quý' then public.zl_quy_dot() when 'chưa đóng quỹ' then public.zl_chua_dong() when 'thu chi' then public.zl_thu_chi()
    when 'lịch' then case when n is null then public.zl_lich(14) else public.zl_lich_ngay(n) end when 'buổi tới' then public.zl_buoi_toi() when 'việc' then public.zl_viec() when 'việc chưa xong' then public.zl_viec_mo()
    when 'đơn' then public.zl_don() when 'đăng ký' then public.zl_dang_ky() when 'sinh nhật' then public.zl_sn(14) when 'sinh nhật hôm nay' then public.zl_sn_nay() when 'sinh nhật tháng' then public.zl_sn_thang()
    when 'tổng kết' then public.zl_tong() when 'web' then (select web from public.zalo where id = 1) end;
end $$;
revoke all on function public.zl_ngay(text), public.zl_dd1(public.su_kien, text), public.zl_dd(text, date), public.zl_lich_ngay(date), public.zl_so(text, text) from public, anon, authenticated;

update public.zalo_hoi set mo_ta = 'buổi gần nhất, thêm ngày để xem buổi khác: điểm danh 20/12' where tra_loi = '{điểm danh}' and mo_ta = 'số có mặt, vắng buổi gần nhất';
update public.zalo_hoi set mo_ta = 'các buổi 14 ngày tới, hoặc một ngày: lịch 24/12' where tra_loi = '{lịch}' and mo_ta = 'các buổi 14 ngày tới';
