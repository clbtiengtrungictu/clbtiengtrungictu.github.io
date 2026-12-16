begin;
create or replace function public.zl_viec() returns text language sql stable security definer set search_path = '' as $$
  select '📌 **Công việc:**' || coalesce(E'\n' || string_agg(x.d, E'\n' order by x.han), ' không có việc quá hạn hay đến hạn trong 7 ngày tới.')
  from (select v.han, '- ' || case when v.han < public.zl_vn(now())::date then '{red}Quá hạn{/red} ' else '' end || to_char(v.han, 'DD/MM') || ': ' || public.zl_sach(v.tieu_de, 90) || ', ' || coalesce(nullif(public.zl_sach(m.ho_ten, 60), ''), 'chưa giao ai') d
    from public.cong_viec v left join public.thanh_vien m on m.id = v.phu_trach_id where v.trang_thai <> 'Xong' and v.han < public.zl_vn(now())::date + 7 order by v.han limit 10) x $$;
-- ---------- Số liệu để chèn vào câu trả lời ----------
-- Nối tên thành một dòng, dừng trước khi tin quá dài
create or replace function public.zl_ten(a text[], p_dai int default 1300) returns text language sql immutable set search_path = '' as $$
  select coalesce(string_agg(x.t, ', ' order by x.n) filter (where x.d <= p_dai) || case when count(*) filter (where x.d > p_dai) > 0 then ' và ' || count(*) filter (where x.d > p_dai) || ' người nữa' else '' end, 'không có ai')
  from (select public.zl_sach(u.t, 60) t, u.n, sum(length(public.zl_sach(u.t, 60)) + 2) over (order by u.n) d from unnest(a) with ordinality u(t, n)) x $$;
-- Buổi đang diễn ra hoặc gần nhất
create or replace function public.zl_dd(k text) returns text language plpgsql stable security definer set search_path = '' as $$
declare s public.su_kien; c text[]; p text[]; v text[]; h text[]; d text;
begin
  select * into s from public.su_kien where deleted_at is null and bat_dau <= now() + interval '1 hour' order by bat_dau desc limit 1;
  if s.id is null then return '✅ **Điểm danh:** chưa có buổi nào diễn ra.'; end if;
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
create or replace function public.zl_cc() returns text language sql stable security definer set search_path = '' as $$
  with s as (select s.* from public.su_kien s where s.deleted_at is null and s.tinh_chuyen_can and s.bat_dau <= now() and exists (select 1 from public.diem_danh d where d.su_kien_id = s.id)),
  b as (select s.id, s.ten, s.bat_dau, count(*) filter (where d.trang_thai = 'co_mat') c, count(*) t from s cross join public.thanh_vien m left join public.diem_danh d on d.su_kien_id = s.id and d.thanh_vien_id = m.id
    where m.trang_thai = 'Hoạt động' and m.deleted_at is null and d.trang_thai is distinct from 'vang_phep' and (d.id is not null or m.ngay_tham_gia is null or public.zl_vn(s.bat_dau)::date >= m.ngay_tham_gia) group by 1, 2, 3)
  select '📊 **Chuyên cần:** ' || case when count(*) = 0 then 'chưa có buổi nào được điểm danh.' else count(*) || ' buổi, có mặt trung bình ' || round(100.0 * sum(b.c) / greatest(sum(b.t), 1)) || '% (không tính vắng có phép)' || (select string_agg(E'\n- ' || to_char(public.zl_vn(x.bat_dau), 'DD/MM') || ' ' || public.zl_sach(x.ten, 50) || ': ' || x.c || '/' || x.t || ' (' || round(100.0 * x.c / greatest(x.t, 1)) || '%)', '' order by x.bat_dau desc) from (select * from b order by bat_dau desc limit 6) x) end from b $$;
create or replace function public.zl_thanhvien() returns text language sql stable security definer set search_path = '' as $$
  with m as (select * from public.thanh_vien where deleted_at is null), a as (select * from m where trang_thai = 'Hoạt động')
  select '👥 **Thành viên:** ' || (select count(*) from a) || ' đang hoạt động' || case when (select count(*) from m where trang_thai = 'Tạm nghỉ') > 0 then ', ' || (select count(*) from m where trang_thai = 'Tạm nghỉ') || ' tạm nghỉ' else '' end
    || E'\n- Mới tháng này: ' || (select count(*) from a where ngay_tham_gia >= date_trunc('month', public.zl_vn(now()))::date)
    || E'\n- Theo ban: ' || coalesce((select string_agg(x.t || ' ' || x.n, ', ' order by x.n desc) from (select coalesce(nullif(public.zl_sach(b.ten, 40), ''), 'chưa vào ban') t, count(*) n from a left join public.ban b on b.id = a.ban_id group by 1) x), 'chưa có')
    || E'\n- Theo khoa: ' || coalesce((select string_agg(x.t || ' ' || x.n, ', ' order by x.n desc) from (select coalesce(nullif(public.zl_sach(a.lien_chi_hoi, 50), ''), 'chưa rõ') t, count(*) n from a group by 1 order by 2 desc limit 10) x), 'chưa có') $$;
create or replace function public.zl_ban() returns text language sql stable security definer set search_path = '' as $$
  select '🏷 **Các ban:**' || coalesce(string_agg(E'\n- **' || public.zl_sach(b.ten, 40) || '**: ' || (select count(*) from public.thanh_vien m where m.ban_id = b.id and m.trang_thai = 'Hoạt động' and m.deleted_at is null) || ' người, trưởng ban ' || coalesce(nullif(public.zl_sach(t.ho_ten, 60), ''), 'chưa có'), '' order by b.ten), ' chưa có ban nào.')
  from public.ban b left join public.thanh_vien t on t.id = b.truong_ban_id and t.deleted_at is null $$;
create or replace function public.zl_bcn() returns text language sql stable security definer set search_path = '' as $$
  select '⭐ **Ban Chủ nhiệm:**' || coalesce(string_agg(E'\n- ' || public.zl_sach(ho_ten, 60) || ': ' || case vai_tro when 'chu_nhiem' then 'Chủ nhiệm' when 'pho' then 'Phó Chủ nhiệm' else 'Ủy viên' end || case when quan_ly_quy then ', quản lý quỹ' else '' end, '' order by array_position(array['chu_nhiem','pho','uy_vien'], vai_tro), ho_ten), ' chưa có ai.')
  from public.bcn where hoat_dong $$;
create or replace function public.zl_chua_dong() returns text language plpgsql stable security definer set search_path = '' as $$
declare r record; a text[]; t text := '🧾 **Chưa đóng quỹ:**'; n int := 0;
begin
  for r in select * from public.dot_thu where not ket_thuc order by han_nop nulls last, ten limit 2 loop
    select array_agg(m.ho_ten order by m.ho_ten) into a from public.thanh_vien m where m.trang_thai = 'Hoạt động' and m.deleted_at is null and not exists (select 1 from public.dong_quy q where q.dot_thu_id = r.id and q.thanh_vien_id = m.id and (q.hinh_thuc = 'Miễn' or q.so_tien >= r.so_tien));
    n := n + 1; t := t || E'\n- **' || public.zl_sach(r.ten, 60) || '** (' || public.zl_tien(r.so_tien) || '), ' || coalesce(cardinality(a), 0) || ' người: ' || public.zl_ten(a, 750);
  end loop;
  return case when n = 0 then t || ' không có đợt thu nào đang mở.' else t end;
end $$;
create or replace function public.zl_thu_chi() returns text language sql stable security definer set search_path = '' as $$
  with k as (select date_trunc('month', public.zl_vn(now()))::date d), g as (select * from public.giao_dich where deleted_at is null)
  select '💵 **Thu chi tháng ' || to_char(k.d, 'MM') || E':**\n- Thu: ' || public.zl_tien(coalesce((select sum(so_tien) from public.dong_quy where ngay >= k.d), 0) + coalesce((select sum(so_tien) from g where loai = 'Thu' and ngay >= k.d), 0)) || E'\n- Chi: ' || public.zl_tien(coalesce((select sum(so_tien) from g where loai = 'Chi' and ngay >= k.d), 0))
    || coalesce(E'\n**Khoản gần nhất:**' || (select string_agg(E'\n- ' || to_char(x.ngay, 'DD/MM') || ' ' || x.loai || ' ' || public.zl_tien(x.so_tien) || ': ' || public.zl_sach(x.noi_dung, 70), '' order by x.ngay desc, x.created_at desc) from (select * from g order by ngay desc, created_at desc limit 5) x), '') from k $$;
create or replace function public.zl_viec_mo() returns text language sql stable security definer set search_path = '' as $$
  with v as (select v.*, m.ho_ten, row_number() over (order by v.han nulls last, v.uu_tien, v.created_at) r from public.cong_viec v left join public.thanh_vien m on m.id = v.phu_trach_id where v.trang_thai <> 'Xong')
  select '📌 **Việc chưa xong:** ' || count(*) || coalesce(string_agg(E'\n- ' || case when han is not null then to_char(han, 'DD/MM') || ': ' else '' end || public.zl_sach(tieu_de, 80) || ', ' || coalesce(nullif(public.zl_sach(ho_ten, 50), ''), 'chưa giao ai') || ' (' || lower(trang_thai) || case when uu_tien = 'Gấp' then ', gấp' else '' end || ')', '' order by r) filter (where r <= 12), '') || case when count(*) > 12 then E'\n- và ' || (count(*) - 12) || ' việc nữa' else '' end from v $$;
create or replace function public.zl_buoi_toi() returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select '🕖 **Buổi tới:** ' || public.zl_sach(s.ten, 100) || E'\n- ' || public.zl_khi(s.bat_dau) || case when coalesce(s.dia_diem, '') <> '' then E'\n- Địa điểm: ' || public.zl_sach(s.dia_diem, 100) else '' end || case when coalesce(s.mo_ta, '') <> '' then E'\n- Nội dung: ' || public.zl_sach(s.mo_ta, 500) else '' end
    from public.su_kien s where s.deleted_at is null and s.bat_dau > now() order by s.bat_dau limit 1), '🕖 **Buổi tới:** chưa xếp lịch.') $$;
create or replace function public.zl_dang_ky() returns text language sql stable security definer set search_path = '' as $$
  select case when c.mo_tuyen then '📝 **Đăng ký tham gia:** đang mở tại ' || z.web || '?tham-gia' else '📝 **Đăng ký tham gia:** đang đóng.' end || E'\nChờ duyệt: ' || (select count(*) from public.don_dang_ky where trang_thai = 'Chờ duyệt') || ', đã nhận: ' || (select count(*) from public.don_dang_ky where trang_thai = 'Đã nhận')
  from public.cai_dat c cross join public.zalo z where c.id = 1 $$;
create or replace function public.zl_sn_nay() returns text language sql stable security definer set search_path = '' as $$
  select '🎂 **Sinh nhật hôm nay:** ' || coalesce(string_agg(nhan, ', '), 'không có ai.') from public.zl_ds_sn(public.zl_vn(now())::date) $$;
create or replace function public.zl_sn_thang() returns text language sql stable security definer set search_path = '' as $$
  with k as (select date_trunc('month', public.zl_vn(now()))::date d)
  select '🎂 **Sinh nhật tháng ' || to_char(k.d, 'MM') || ':** ' || count(s.id) || coalesce(string_agg(E'\n- ' || to_char(k.d + g, 'DD/MM') || ': ' || s.nhan, '' order by g, s.nhan), '') from k cross join lateral generate_series(0, 30) g left join lateral public.zl_ds_sn(k.d + g) s on k.d + g < k.d + interval '1 month' group by k.d $$;
-- Tra một người: khớp tên, mã SV hoặc lớp. Không đưa số điện thoại, email, mã SV
create or replace function public.zl_tim(p text) returns text language plpgsql stable security definer set search_path = '' as $$
declare q text := btrim(public.zl_kd(p)); m record; n int; t text;
begin
  if length(q) < 2 then return '🔎 Nhắn kèm tên, ví dụ: tìm Nguyễn Văn A'; end if;
  select count(*), string_agg(case when x.r <= 10 then E'\n- ' || public.zl_sach(x.ho_ten, 60) || case when coalesce(x.chi_hoi, '') <> '' then ' (' || public.zl_sach(x.chi_hoi, 40) || ')' else '' end end, '' order by x.r) into n, t
    from (select h.ho_ten, h.chi_hoi, row_number() over (order by h.ho_ten) r from public.thanh_vien h where h.deleted_at is null and (select bool_and(position(w in public.zl_kd(h.ho_ten || ' ' || h.mssv || ' ' || coalesce(h.chi_hoi, ''))) > 0) from regexp_split_to_table(q, '\s+') w)) x;
  if n = 0 then return '🔎 Không tìm thấy ai khớp "' || public.zl_sach(p, 60) || '".'; end if;
  if n > 1 then return '🔎 Có ' || n || ' người khớp, nhắn thêm họ hoặc lớp để xem chi tiết:' || t || case when n > 10 then E'\n- và ' || (n - 10) || ' người nữa' else '' end; end if;
  select h.*, b.ten as ban into m from public.thanh_vien h left join public.ban b on b.id = h.ban_id where h.deleted_at is null and (select bool_and(position(w in public.zl_kd(h.ho_ten || ' ' || h.mssv || ' ' || coalesce(h.chi_hoi, ''))) > 0) from regexp_split_to_table(q, '\s+') w);
  t := '👤 **' || public.zl_sach(m.ho_ten, 80) || E'**\n- Lớp: ' || coalesce(nullif(public.zl_sach(m.chi_hoi, 40), ''), 'chưa rõ') || E'\n- Ban: ' || coalesce(nullif(public.zl_sach(m.ban, 40), ''), 'chưa vào ban') || ', ' || public.zl_sach(m.chuc_vu, 40) || E'\n- Trạng thái: ' || m.trang_thai;
  if m.ngay_sinh is not null and not m.khong_chuc then t := t || E'\n- Sinh nhật: ' || to_char(m.ngay_sinh, 'DD/MM'); end if;
  t := t || (select E'\n- Điểm danh: có mặt ' || count(*) filter (where d.trang_thai = 'co_mat') || ', có phép ' || count(*) filter (where d.trang_thai = 'vang_phep') || ', không phép ' || count(*) filter (where d.trang_thai = 'vang') from public.diem_danh d join public.su_kien s on s.id = d.su_kien_id and s.deleted_at is null where d.thanh_vien_id = m.id);
  return t || coalesce((select E'\n- Quỹ chưa đóng: ' || string_agg(public.zl_sach(d.ten, 50), ', ' order by d.han_nop nulls last) from public.dot_thu d where not d.ket_thuc and m.trang_thai = 'Hoạt động' and not exists (select 1 from public.dong_quy k where k.dot_thu_id = d.id and k.thanh_vien_id = m.id and (k.hinh_thuc = 'Miễn' or k.so_tien >= d.so_tien))), E'\n- Quỹ: đã đóng đủ');
end $$;
create or replace function public.zl_tong() returns text language sql stable security definer set search_path = '' as $$
  select E'🗓 **Tổng kết nhanh**\n' || split_part(public.zl_thanhvien(), E'\n', 1) || E'\n' || split_part(public.zl_quy(), E'\n', 1) || E'\n' || split_part(public.zl_don(), E'\n', 1) || E'\n' || split_part(public.zl_viec_mo(), E'\n', 1) || E'\n' || split_part(public.zl_buoi_toi(), E'\n', 1) || E'\n' || public.zl_sn_nay() || E'\n' || split_part(public.zl_vang(), E'\n', 1) $$;
-- Một cửa: tên số liệu thành nội dung. q là phần chữ sau từ khóa, dùng khi tra người
create or replace function public.zl_so(k text, q text) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  return case k when 'điểm danh' then public.zl_dd('') when 'có mặt' then public.zl_dd('co_mat') when 'vắng mặt' then public.zl_dd('vang') when 'có phép' then public.zl_dd('phep') when 'không phép' then public.zl_dd('khong') when 'chưa điểm danh' then public.zl_dd('chua')
    when 'chuyên cần' then public.zl_cc() when 'vắng' then public.zl_vang() when 'thành viên' then public.zl_thanhvien() when 'các ban' then public.zl_ban() when 'ban chủ nhiệm' then public.zl_bcn() when 'tìm' then public.zl_tim(q)
    when 'quỹ' then public.zl_quy() when 'chưa đóng quỹ' then public.zl_chua_dong() when 'thu chi' then public.zl_thu_chi()
    when 'lịch' then public.zl_lich(14) when 'buổi tới' then public.zl_buoi_toi() when 'việc' then public.zl_viec() when 'việc chưa xong' then public.zl_viec_mo()
    when 'đơn' then public.zl_don() when 'đăng ký' then public.zl_dang_ky() when 'sinh nhật' then public.zl_sn(14) when 'sinh nhật hôm nay' then public.zl_sn_nay() when 'sinh nhật tháng' then public.zl_sn_thang()
    when 'tổng kết' then public.zl_tong() when 'web' then (select web from public.zalo where id = 1) end;
end $$;

create or replace function public.zl_dap(p text) returns text language plpgsql stable security definer set search_path = '' as $$
declare q text := ' ' || btrim(regexp_replace(public.zl_kd(p), '[^a-z0-9一-鿿]+', ' ', 'g')) || ' '; t text; w text; k text; v text; r text;
begin
  -- Câu tra người được xét trước; sau đó từ khóa dài nhất khớp trọn từ. Từ khóa chữ Hán chỉ cần nằm trong câu
  select h.tra_loi, x.c into t, w from public.zalo_hoi h cross join lateral regexp_split_to_table(h.tu_khoa, '\s*[,;\n]\s*') k1(tu)
    cross join lateral (select btrim(regexp_replace(public.zl_kd(k1.tu), '[^a-z0-9一-鿿]+', ' ', 'g')) c) x
    where h.bat and x.c <> '' and position(case when x.c ~ '[一-鿿]' then x.c else ' ' || x.c || ' ' end in q) > 0 order by position('{tìm}' in h.tra_loi) > 0 desc, length(x.c) desc, h.thu_tu limit 1;
  if t is null then
    return left(coalesce((select E'Em là bot tự động của CLB. Nhắc tên em kèm một trong các từ sau:\n' || string_agg('- **' || btrim(split_part(h.tu_khoa, ',', 1)) || '**' || case when h.mo_ta <> '' then ': ' || h.mo_ta else '' end, E'\n' order by h.thu_tu, h.tu_khoa) from public.zalo_hoi h where h.bat), 'Em là bot tự động của CLB. Hiện chưa có câu hỏi nào được cài.'), 2000);
  end if;
  -- Phần chữ đứng sau từ khóa, bỏ vài từ đệm
  w := btrim(regexp_replace(substr(q, position(w in q) + length(w)), '^\s*(thanh vien|ban ten|nguoi ten|ten)\s+', ''));
  r := t;
  for k in select distinct m[1] from regexp_matches(t, '\{([^{}/]{1,30})\}', 'g') m loop
    v := public.zl_so(k, w); if v is not null then r := replace(r, '{' || k || '}', v); end if;
  end loop;
  return r;
end $$;
create or replace function public.zalo_hoi_luu(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k text := btrim(normalize(coalesce(p ->> 'tu_khoa', ''), NFC)); t text := btrim(normalize(coalesce(p ->> 'tra_loi', ''), NFC)); i uuid := nullif(p ->> 'id', '')::uuid;
begin
  perform public.zalo_la_cn();
  if k !~ '[[:alnum:]]' or length(k) > 200 then raise exception 'Từ khóa từ 1 đến 200 ký tự'; end if;
  if length(t) not between 1 and 1500 then raise exception 'Câu trả lời từ 1 đến 1500 ký tự'; end if;
  if i is null then
    if (select count(*) from public.zalo_hoi) >= 80 then raise exception 'Tối đa 80 câu hỏi'; end if;
    insert into public.zalo_hoi (tu_khoa, mo_ta, tra_loi, bat) values (k, left(btrim(coalesce(p ->> 'mo_ta', '')), 100), t, coalesce((p ->> 'bat')::boolean, true));
  else
    update public.zalo_hoi set tu_khoa = k, mo_ta = left(btrim(coalesce(p ->> 'mo_ta', '')), 100), tra_loi = t, bat = coalesce((p ->> 'bat')::boolean, bat) where id = i;
    if not found then raise exception 'Câu hỏi này đã bị xóa'; end if;
  end if;
  perform public.zalo_ghi('Câu hỏi nhanh Zalo: ' || left(k, 80));
  return public.zalo_hoi_ds();
end $$;
-- Câu "vắng" cũ còn nguyên mặc định thì đổi từ khóa, nhường chữ "vắng" cho danh sách vắng của buổi gần nhất
update public.zalo_hoi set tu_khoa = 'vắng nhiều, vắng liên tiếp' where tu_khoa = 'vắng, chuyên cần';
insert into public.zalo_hoi (tu_khoa, mo_ta, tra_loi, thu_tu) select * from (values
  ('điểm danh', 'số có mặt, vắng buổi gần nhất', '{điểm danh}', 7), ('có mặt', 'ai có mặt buổi gần nhất', '{có mặt}', 8), ('vắng mặt, ai vắng, vắng', 'ai vắng buổi gần nhất, có phép và không phép', '{vắng mặt}', 9),
  ('có phép, vắng có phép', 'ai vắng có phép', '{có phép}', 10), ('không phép, vắng không phép', 'ai vắng không phép', '{không phép}', 11), ('chưa điểm danh', 'ai chưa được điểm danh', '{chưa điểm danh}', 12),
  ('chuyên cần, tỷ lệ', 'tỷ lệ có mặt các buổi', '{chuyên cần}', 13), ('thành viên, số thành viên', 'tổng số, theo ban, theo khoa', '{thành viên}', 14), ('các ban, danh sách ban, trưởng ban', 'số người và trưởng ban', '{các ban}', 15),
  ('ban chủ nhiệm, bcn', 'danh sách và chức vụ', '{ban chủ nhiệm}', 16), ('tìm, tra cứu', 'nhắn kèm tên để xem một người', '{tìm}', 17), ('chưa đóng, chưa đóng quỹ, nợ quỹ', 'ai chưa đóng quỹ', '{chưa đóng quỹ}', 18),
  ('thu chi, chi tiêu', 'thu chi tháng này và các khoản gần nhất', '{thu chi}', 19), ('buổi tới, buổi sau, buổi tiếp theo', 'giờ, địa điểm, nội dung buổi kế tiếp', '{buổi tới}', 20), ('việc chưa xong, tất cả việc', 'mọi việc còn mở', '{việc chưa xong}', 21),
  ('link đăng ký, mở đăng ký, tuyển thành viên', 'đang mở hay đóng, đường dẫn', '{đăng ký}', 22), ('sinh nhật hôm nay', 'ai sinh nhật hôm nay', '{sinh nhật hôm nay}', 23), ('sinh nhật tháng, sinh nhật tháng này', 'cả tháng này', '{sinh nhật tháng}', 24),
  ('tổng kết, báo cáo', 'mọi số chính trong một tin', '{tổng kết}', 25)) v(tu_khoa, mo_ta, tra_loi, thu_tu)
  where not exists (select 1 from public.zalo_hoi h where h.tra_loi = v.tra_loi);
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname like 'zl\_%' loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
end $$;
revoke all on function public.zalo_hoi_luu(jsonb) from public, anon; grant execute on function public.zalo_hoi_luu(jsonb) to authenticated;
commit;
