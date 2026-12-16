begin;
alter table public.zalo add column if not exists bat_viec boolean not null default true;
alter table public.zalo add column if not exists bat_chot boolean not null default true;
alter table public.zalo add column if not exists nguoi_sn uuid references public.bcn(id) on delete set null;
alter table public.zalo add column if not exists nguoi_sk uuid references public.bcn(id) on delete set null;
-- Tin cần một người chuyển tay sang cộng đồng: chờ tới khi có người xác nhận
alter table public.zalo_tin add column if not exists can_tay boolean not null default false;
alter table public.zalo_tin add column if not exists chuyen_boi text;
create table if not exists public.zalo_viec (viec_id uuid not null references public.cong_viec(id) on delete cascade, ngay date not null, primary key (viec_id, ngay));
alter table public.zalo_viec enable row level security;
revoke all on public.zalo_viec from public, anon, authenticated;
-- ---------- Chuyển quỹ giữa các quý ----------
alter table public.giao_dich add column if not exists dot_thu_id uuid references public.dot_thu(id) on delete set null;
create table if not exists public.chuyen_quy (
  id uuid primary key default gen_random_uuid(), tu_dot uuid not null references public.dot_thu(id) on delete restrict, den_dot uuid not null references public.dot_thu(id) on delete restrict,
  so_tien bigint not null check (so_tien > 0), ngay date not null default current_date, ghi_chu text, nguoi_ghi text, deleted_at timestamptz, created_at timestamptz not null default now(), check (tu_dot <> den_dot)
);
alter table public.chuyen_quy enable row level security;
revoke all on public.chuyen_quy from public, anon, authenticated; grant select on public.chuyen_quy to authenticated;
drop policy if exists xem on public.chuyen_quy; create policy xem on public.chuyen_quy for select to authenticated using ((select public.vai_tro_toi()) is not null);
-- Số còn lại của một quý: đóng quỹ + thu - chi + chuyển đến - chuyển đi. p null là các khoản chưa xếp quý
create or replace function public.quy_con(p uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(so_tien) from public.dong_quy where dot_thu_id = p), 0) + coalesce((select sum(case loai when 'Thu' then so_tien else -so_tien end) from public.giao_dich where deleted_at is null and dot_thu_id is not distinct from p), 0)
    + coalesce((select sum(so_tien) from public.chuyen_quy where deleted_at is null and den_dot = p), 0) - coalesce((select sum(so_tien) from public.chuyen_quy where deleted_at is null and tu_dot = p), 0))::bigint $$;
create or replace function public.quy_chuyen(p_tu uuid, p_den uuid, p_tien bigint, p_ngay date, p_ghi_chu text, p_khep boolean default false) returns setof public.chuyen_quy language plpgsql security definer set search_path = '' as $$
declare t text; s text; r public.chuyen_quy;
begin
  if not coalesce(public.duoc_quan_ly_quy(), false) then raise exception 'Bạn chưa được giao quản lý quỹ'; end if;
  if p_tu = p_den then raise exception 'Chọn hai quý khác nhau'; end if;
  perform 1 from public.dot_thu where id in (p_tu, p_den) order by id for update;
  select ten into t from public.dot_thu where id = p_tu; select ten into s from public.dot_thu where id = p_den; if t is null or s is null then raise exception 'Không tìm thấy quý'; end if;
  if coalesce(p_tien, 0) <= 0 then raise exception 'Số tiền phải lớn hơn 0'; end if;
  if p_tien > public.quy_con(p_tu) then raise exception '% chỉ còn %', t, public.zl_tien(public.quy_con(p_tu)); end if;
  insert into public.chuyen_quy (tu_dot, den_dot, so_tien, ngay, ghi_chu, nguoi_ghi) values (p_tu, p_den, p_tien, coalesce(p_ngay, public.zl_vn(now())::date), left(btrim(p_ghi_chu), 300), lower(auth.jwt() ->> 'email')) returning * into r;
  if p_khep then update public.dot_thu set ket_thuc = true where id = p_tu and not ket_thuc; end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) values (lower(auth.jwt() ->> 'email'), 'Thêm', 'chuyen_quy', t || ' sang ' || s || ': ' || public.zl_tien(p_tien));
  return next r;
end $$;
create or replace function public.quy_huy_chuyen(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.chuyen_quy;
begin
  if not coalesce(public.duoc_quan_ly_quy(), false) then raise exception 'Bạn chưa được giao quản lý quỹ'; end if;
  update public.chuyen_quy set deleted_at = now() where id = p_id and deleted_at is null returning * into r; if r.id is null then raise exception 'Lần chuyển này đã được hủy'; end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) select lower(auth.jwt() ->> 'email'), 'Xóa', 'chuyen_quy', a.ten || ' sang ' || b.ten || ': ' || public.zl_tien(r.so_tien) from public.dot_thu a, public.dot_thu b where a.id = r.tu_dot and b.id = r.den_dot;
end $$;
create or replace function public.quy_xep(p_den uuid) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not coalesce(public.duoc_quan_ly_quy(), false) then raise exception 'Bạn chưa được giao quản lý quỹ'; end if;
  update public.giao_dich set dot_thu_id = p_den where dot_thu_id is null and deleted_at is null and exists (select 1 from public.dot_thu where id = p_den); get diagnostics n = row_count; return n;
end $$;
create or replace function public.zl_quy_dot() returns text language sql stable security definer set search_path = '' as $$
  select '💰 **Quỹ từng quý:**' || coalesce(string_agg(E'\n- ' || public.zl_sach(d.ten, 50) || ': còn ' || public.zl_tien(public.quy_con(d.id)), '' order by d.han_nop nulls last, d.ten), '') || case when public.quy_con(null) <> 0 then E'\n- Chưa xếp quý: ' || public.zl_tien(public.quy_con(null)) else '' end || E'\n**Tổng: ' || public.zl_tien(coalesce(sum(public.quy_con(d.id)), 0) + public.quy_con(null)) || '**' from public.dot_thu d $$;

create or replace function public.zl_so(k text, q text) returns text language plpgsql stable security definer set search_path = '' as $$
begin
  return case k when 'điểm danh' then public.zl_dd('') when 'có mặt' then public.zl_dd('co_mat') when 'vắng mặt' then public.zl_dd('vang') when 'có phép' then public.zl_dd('phep') when 'không phép' then public.zl_dd('khong') when 'chưa điểm danh' then public.zl_dd('chua')
    when 'chuyên cần' then public.zl_cc() when 'vắng' then public.zl_vang() when 'thành viên' then public.zl_thanhvien() when 'các ban' then public.zl_ban() when 'ban chủ nhiệm' then public.zl_bcn() when 'tìm' then public.zl_tim(q)
    when 'quỹ' then public.zl_quy() when 'quỹ từng quý' then public.zl_quy_dot() when 'chưa đóng quỹ' then public.zl_chua_dong() when 'thu chi' then public.zl_thu_chi()
    when 'lịch' then public.zl_lich(14) when 'buổi tới' then public.zl_buoi_toi() when 'việc' then public.zl_viec() when 'việc chưa xong' then public.zl_viec_mo()
    when 'đơn' then public.zl_don() when 'đăng ký' then public.zl_dang_ky() when 'sinh nhật' then public.zl_sn(14) when 'sinh nhật hôm nay' then public.zl_sn_nay() when 'sinh nhật tháng' then public.zl_sn_thang()
    when 'tổng kết' then public.zl_tong() when 'web' then (select web from public.zalo where id = 1) end;
end $$;
create or replace function public.zl_nho(p uuid) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select '**' || public.zl_sach(ho_ten, 60) || '**' from public.bcn where id = p and hoat_dong), 'một bạn') $$;
create or replace function public.zl_kq(p uuid) returns text language plpgsql stable security definer set search_path = '' as $$
declare s public.su_kien; c int; h int; n int; ph text[]; kp text[]; np int; nk int;
begin
  select * into s from public.su_kien where id = p; if s.id is null then return null; end if;
  select count(*) filter (where x.trang_thai = 'co_mat'), count(*) filter (where x.id is null), count(*), array_agg(m.ho_ten order by m.ho_ten) filter (where x.trang_thai = 'vang_phep'), array_agg(m.ho_ten order by m.ho_ten) filter (where x.trang_thai = 'vang') into c, h, n, ph, kp
    from public.thanh_vien m left join public.diem_danh x on x.su_kien_id = s.id and x.thanh_vien_id = m.id
    where m.deleted_at is null and (x.id is not null or (m.trang_thai = 'Hoạt động' and (m.ngay_tham_gia is null or m.ngay_tham_gia <= public.zl_vn(s.bat_dau)::date)));
  np := coalesce(cardinality(ph), 0); nk := coalesce(cardinality(kp), 0);
  return E'{big}**✅ KẾT QUẢ ĐIỂM DANH**{/big}\n**' || public.zl_sach(s.ten, 100) || '**, ' || public.zl_khi(s.bat_dau)
    || case when c + np + nk = 0 then E'\nBuổi này chưa điểm danh ai.' else
      E'\n\n**Tổng: ' || n || E'**\n- Có mặt: **' || c || '** (' || round(100.0 * c / greatest(n, 1)) || E'%)\n- Vắng: **' || np + nk || E'**\n- Trong đó có phép: ' || np || ' | không phép: ' || nk || case when h > 0 then E'\n- Chưa điểm danh: ' || h else '' end
      || case when np > 0 then E'\n\n**Có phép:** ' || public.zl_ten(ph, 450) else '' end || case when nk > 0 then E'\n\n**Không phép:** ' || public.zl_ten(kp, 800) else '' end end
    || E'\n\nDanh sách đầy đủ: ' || (select web from public.zalo where id = 1) || '#su-kien/' || s.id;
end $$;
create or replace function public.zl_soan(p_luc timestamptz default now()) returns void
language plpgsql security definer set search_path = '' as $$
declare z public.zalo; v timestamp := public.zl_vn(p_luc); d date := v::date; h int := extract(hour from v); s record; n int; t text; ds text; k int; m int; p int; co boolean;
begin
  select * into z from public.zalo where id = 1;
  if z.token is null or z.nhom_id is null or h < 6 then return; end if;
  -- 1. Sinh nhật: một tin nhắc, rồi mỗi người một thiệp để chuyển tiếp
  if z.bat and h between z.gio and 21 and not exists (select 1 from public.zalo_tin where khoa = 'sn:' || d) then
    select count(*), string_agg(nhan, ', ') into n, ds from public.zl_ds_sn(d);
    if n > 0 then
      perform public.zl_xep('sn:' || d, 'Sinh nhật', ds, E'{red}{big}**🎂 Hôm nay sinh nhật ' || ds || E'**{/big}{/red}\nNhờ ' || public.zl_nho(z.nguoi_sn) || E' chuyển thiệp bên dưới sang cộng đồng CLB: nhấn giữ thiệp, chọn Chuyển tiếp.\nXong thì nhắc tên em kèm chữ **xong**.', '10 hours');
      for s in select x.*, c.anh from public.zl_ds_sn(d) x left join public.thiep_sn c on c.thanh_vien_id = x.id and c.nam = extract(year from d) and c.ten = x.ho_ten loop
        t := left(replace(z.mau, '{ten}', s.nhan), 2000);
        insert into public.zalo_tin (khoa, loai, ten, can_tay, ham, noi_dung, het_han) values ('sn:' || d || ':' || s.id, 'Thiệp sinh nhật', s.nhan, true,
          case when s.anh is null then 'sendMessage' else 'sendPhoto' end, case when s.anh is null then jsonb_build_object('text', t) else jsonb_build_object('photo', s.anh, 'caption', t) end, now() + interval '10 hours') on conflict (khoa) do nothing;
      end loop;
    end if;
  end if;
  -- 2. Đơn mới: gộp các đơn chưa báo thành một tin
  if z.bat_don and h between 7 and 21 then
    select count(*), string_agg(case when x.r <= 8 then x.d end, E'\n' order by x.r), max(x.r) into n, ds, k from (
      select '- **' || public.zl_sach(o.ho_ten, 80) || '**' || case when coalesce(o.chi_hoi, '') <> '' then ', ' || public.zl_sach(o.chi_hoi, 40) else '' end || case when coalesce(o.trinh_do, '') <> '' then ', ' || public.zl_sach(o.trinh_do, 30) else '' end || case when b.ten is not null then ', muốn vào ' || public.zl_sach(b.ten, 40) else '' end d,
        row_number() over (order by o.created_at) r from public.don_dang_ky o left join public.ban b on b.id = o.ban_id where o.trang_thai = 'Chờ duyệt' and not o.da_bao) x;
    if n > 0 then
      perform public.zl_xep('don:' || extract(epoch from clock_timestamp()), 'Đơn mới', n || ' đơn', '📥 **Có ' || n || E' đơn đăng ký mới**\n' || ds || case when n > 8 then E'\n- và ' || (n - 8) || ' đơn nữa' else '' end || E'\nDuyệt tại ' || z.web || '#tuyen');
      update public.don_dang_ky set da_bao = true where trang_thai = 'Chờ duyệt' and not da_bao;
    end if;
  end if;
  -- 3. Buổi sinh hoạt: nhắc trước một ngày kèm tin soạn sẵn
  if z.bat_sk and h between 8 and 21 then
    for s in select * from public.su_kien where deleted_at is null and bat_dau > p_luc + interval '1 hour' and (public.zl_vn(bat_dau)::date = d + 1 or (public.zl_vn(bat_dau)::date = d and created_at > p_luc - interval '20 hours')) loop
      t := 'sk:' || s.id || ':' || extract(epoch from s.bat_dau);
      perform public.zl_xep(t, 'Nhắc buổi', s.ten, '📅 **Nhắc lịch:** ' || public.zl_sach(s.ten, 100) || ', ' || public.zl_khi(s.bat_dau) || E'.\nNhờ ' || public.zl_nho(z.nguoi_sk) || E' chuyển tin bên dưới sang cộng đồng CLB: nhấn giữ tin, chọn Chuyển tiếp.\nXong thì nhắc tên em kèm chữ **xong**.', s.bat_dau - p_luc);
      perform public.zl_xep(t || ':gui', 'Tin báo cộng đồng', s.ten, E'{red}{big}**📣 THÔNG BÁO CLB TIẾNG TRUNG**{/big}{/red}\n**' || public.zl_sach(s.ten, 120) || E'**\n🕖 ' || public.zl_khi(s.bat_dau) || case when coalesce(s.dia_diem, '') <> '' then E'\n📍 ' || public.zl_sach(s.dia_diem, 120) else '' end || case when coalesce(s.mo_ta, '') <> '' then E'\n📝 ' || public.zl_sach(s.mo_ta, 600) else '' end || E'\nMọi người nhớ tham gia đúng giờ nhé!\nICC - 共同发展，共创辉煌。', s.bat_dau - p_luc);
      update public.zalo_tin set can_tay = true where khoa = t || ':gui' and not can_tay;
    end loop;
  end if;
  -- Hết giờ 5 phút: đóng mã QR, ghi vắng không phép cho người còn lại, báo kết quả
  for s in select * from public.su_kien x where x.deleted_at is null and coalesce(x.ket_thuc, x.bat_dau + interval '2 hours') between p_luc - interval '16 hours' and p_luc - interval '5 minutes' and not exists (select 1 from public.zalo_tin g where g.khoa = 'skx:' || x.id) loop
    if s.mo_diem_danh then update public.su_kien set mo_diem_danh = false where id = s.id; end if;
    if z.bat_chot and s.tinh_chuyen_can and exists (select 1 from public.diem_danh where su_kien_id = s.id and trang_thai = 'co_mat') then
      insert into public.diem_danh (su_kien_id, thanh_vien_id, trang_thai, hinh_thuc) select s.id, m1.id, 'vang', 'BCN' from public.thanh_vien m1
        where m1.trang_thai = 'Hoạt động' and m1.deleted_at is null and (m1.ngay_tham_gia is null or m1.ngay_tham_gia <= public.zl_vn(s.bat_dau)::date) on conflict (su_kien_id, thanh_vien_id) do nothing;
    end if;
    if z.bat_sk and h >= 7 then perform public.zl_xep('skx:' || s.id, 'Kết quả buổi', s.ten, public.zl_kq(s.id)); end if;
  end loop;
  -- Công việc: nhắc trước 3 ngày so với hạn hoặc ngày diễn ra sự kiện, mỗi việc một lần cho mỗi hạn
  if z.bat_viec and h between 8 and 21 then
    with v as (select c.id, c.tieu_de, c.uu_tien, m2.ho_ten, k1.ten sk, least(c.han, public.zl_vn(k1.bat_dau)::date) ng from public.cong_viec c left join public.thanh_vien m2 on m2.id = c.phu_trach_id left join public.su_kien k1 on k1.id = c.su_kien_id and k1.deleted_at is null where c.trang_thai <> 'Xong'),
    moi as (insert into public.zalo_viec (viec_id, ngay) select v.id, v.ng from v where v.ng between d and d + 3 on conflict do nothing returning viec_id)
    select count(*), string_agg('- ' || to_char(v.ng, 'DD/MM') || case when v.ng = d then ' (hôm nay)' else ' (còn ' || v.ng - d || ' ngày)' end || ': **' || public.zl_sach(v.tieu_de, 90) || '**, ' || coalesce(nullif(public.zl_sach(v.ho_ten, 60), ''), 'chưa giao ai') || case when v.sk is not null then ', cho ' || public.zl_sach(v.sk, 60) else '' end || case when v.uu_tien = 'Gấp' then ' {red}Gấp{/red}' else '' end, E'\n' order by v.ng) into n, ds from v join moi on moi.viec_id = v.id;
    if n > 0 then perform public.zl_xep('viec:' || extract(epoch from clock_timestamp()), 'Nhắc việc', n || ' việc', E'📌 **Nhắc việc sắp đến hạn**\n' || ds || E'\nCập nhật tại ' || z.web || '#viec'); end if;
  end if;
  -- Tin còn chờ người chuyển sang cộng đồng: nhắc lại lúc 12 giờ và 19 giờ
  if h in (12, 19) then
    select string_agg(distinct x.loai || ': ' || public.zl_sach(x.ten, 80), E'\n- '), string_agg(distinct public.zl_nho(case when x.loai = 'Thiệp sinh nhật' then z.nguoi_sn else z.nguoi_sk end), ', ') into ds, t from public.zalo_tin x
      where x.can_tay and x.xong and not x.huy and x.chuyen_boi is null and public.zl_vn(x.luc)::date = d and x.luc < p_luc - interval '1 hour';
    if ds is not null then perform public.zl_xep('nhac:' || d || ':' || h, 'Nhắc chuyển tin', '', '⏰ Nhờ ' || t || E' chuyển giúp sang cộng đồng CLB:\n- ' || ds || E'\nXong thì nhắc tên em kèm chữ **xong**.', '2 hours'); end if;
  end if;
  -- 4. Tổng kết sáng thứ Hai
  if z.bat_tuan and extract(dow from d) = 1 and h >= 8 and h < 12 and not exists (select 1 from public.zalo_tin where khoa = 'tuan:' || d) then
    perform public.zl_xep('tuan:' || d, 'Tổng kết tuần', to_char(d, 'DD/MM'), E'{big}**🗓 Tổng kết đầu tuần ' || to_char(d, 'DD/MM') || E'**{/big}\n' || public.zl_quy() || E'\n\n' || public.zl_lich(7) || E'\n\n' || public.zl_viec() || E'\n\n' || public.zl_don() || E'\n\n' || public.zl_sn(7) || E'\n\n' || public.zl_vang());
  end if;
end $$;
create or replace function public.zl_xong(p_ai text, p_tv uuid default null) returns text language plpgsql security definer set search_path = '' as $$
declare ds text; a text := coalesce(nullif(public.zl_sach(p_ai, 60), ''), 'một bạn');
begin
  with x as (update public.zalo_tin t set chuyen_boi = a where t.can_tay and t.xong and not t.huy and t.chuyen_boi is null and t.tao > now() - interval '2 days' and (p_tv is null or public.zl_tv(t.khoa) = p_tv) returning t.khoa, t.loai, t.ten, t.tao),
  y as (insert into public.thiep_sn (thanh_vien_id, nam, gui_boi, gui_luc) select public.zl_tv(x.khoa), extract(year from public.zl_vn(x.tao)), a, now() from x join public.thanh_vien m on m.id = public.zl_tv(x.khoa)
    on conflict (thanh_vien_id, nam) do update set gui_boi = coalesce(public.thiep_sn.gui_boi, excluded.gui_boi), gui_luc = coalesce(public.thiep_sn.gui_luc, now()), cho_gui = false returning 1)
  select string_agg(x.loai || ' ' || public.zl_sach(x.ten, 80), ', ') into ds from x;
  return case when ds is null then 'Hiện không có tin nào đang chờ chuyển.' else '✅ Cảm ơn ' || a || '! Đã ghi nhận chuyển sang cộng đồng: ' || ds || '.' end;
end $$;
create or replace function public.zalo_nhan(json) returns json language plpgsql security definer set search_path = '' as $$
declare z public.zalo; m jsonb := $1::jsonb -> 'message'; t text; r jsonb;
begin
  select * into z from public.zalo where id = 1;
  if coalesce(current_setting('request.headers', true), '') = '' or (current_setting('request.headers', true)::jsonb ->> 'x-bot-api-secret-token') is distinct from z.khoa_hoi then
    perform set_config('response.status', '403', true); return '{"ok":false}';
  end if;
  if m is null or coalesce((m #>> '{from,is_bot}')::boolean, false) then return '{"ok":true}'; end if;
  t := left(coalesce(m ->> 'text', m ->> 'caption', ''), 500);
  -- Đang chờ chọn nhóm: tin có đúng mã 6 số trong vòng 5 phút
  if z.ma_cho is not null and z.ma_han > now() and position(z.ma_cho in t) > 0 and m #>> '{chat,chat_type}' = 'GROUP' then
    update public.zalo set nhom_id = m #>> '{chat,id}', nhom_ten = left('Nhóm do ' || coalesce(m #>> '{from,display_name}', 'một bạn') || ' kết nối', 100), ma_cho = null where id = 1;
    perform public.zalo_goi(z.token, 'sendMessage', jsonb_build_object('chat_id', m #>> '{chat,id}', 'text', 'Đã kết nối nhóm này với web CLB.'), 2200);
    return '{"ok":true}';
  end if;
  -- Chỉ trả lời trong nhóm Ban Chủ nhiệm, tối đa 30 câu mỗi giờ, mỗi tin một lần
  if not z.bat_hoi or z.nhom_id is null or m #>> '{chat,id}' is distinct from z.nhom_id or (select count(*) from public.zalo_tin where loai = 'Hỏi đáp' and tao > now() - interval '1 hour') >= 30 then return '{"ok":true}'; end if;
  t := replace(t, coalesce(z.ten_bot, ''), ' ');
  insert into public.zalo_tin (khoa, loai, ten, noi_dung, lan, luc, het_han) values ('hoi:' || left(m ->> 'message_id', 80), 'Hỏi đáp', public.zl_sach(t, 60), '{}', 4, now(), now()) on conflict (khoa) do nothing;
  if not found then return '{"ok":true}'; end if;
  r := public.zalo_goi(z.token, 'sendMessage', jsonb_build_object('chat_id', z.nhom_id, 'text', left(case when public.zl_kd(t) ~ '(^|\s)(xong|da gui|da chuyen)( roi| a| nhe)*[\s.!]*$' and public.zl_kd(t) !~ '(chua xong|viec)' then public.zl_xong(m #>> '{from,display_name}') else public.zl_dap(t) end, 2000), 'parse_mode', 'markdown'), 2200);
  update public.zalo_tin set xong = coalesce((r ->> 'ok')::boolean, false), loi = case when coalesce((r ->> 'ok')::boolean, false) then null else public.zalo_loi(r) end where khoa = 'hoi:' || left(m ->> 'message_id', 80);
  return '{"ok":true}';
end $$;
create or replace function public.zalo_tt() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return (select jsonb_build_object('co_bot', z.token is not null, 'ten_bot', z.ten_bot, 'co_nhom', z.nhom_id is not null, 'nhom_ten', z.nhom_ten,
    'bat', z.bat, 'bat_don', z.bat_don, 'bat_sk', z.bat_sk, 'bat_tuan', z.bat_tuan, 'bat_hoi', z.bat_hoi, 'bat_viec', z.bat_viec, 'bat_chot', z.bat_chot, 'nguoi_sn', z.nguoi_sn, 'nguoi_sk', z.nguoi_sk, 'gio', z.gio, 'mau', z.mau, 'dang_cho', z.ma_cho is not null and z.ma_han > now(),
    'thang_nay', (select count(*) from public.zalo_tin where xong and luc >= (date_trunc('month', public.zl_vn(now())) at time zone 'Asia/Ho_Chi_Minh')),
    'gan_day', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'loai', g.loai, 'ten', g.ten, 'luc', coalesce(g.luc, g.tao), 'xong', g.xong, 'loi', g.loi, 'cho', not g.xong and g.lan < 4 and g.het_han > now(), 'tv', public.zl_tv(g.khoa), 'nam', extract(year from public.zl_vn(g.tao))) order by g.id desc) from (select * from public.zalo_tin where loai <> 'Hỏi đáp' and not huy order by id desc limit 8) g), '[]'))
    from public.zalo z where z.id = 1);
end $$;
create or replace function public.zalo_luu(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.zalo_la_cn();
  if p ? 'gio' and (p ->> 'gio')::int not between 6 and 21 then raise exception 'Giờ gửi từ 6 đến 21'; end if;
  if p ? 'mau' and (length(btrim(p ->> 'mau')) not between 10 and 1000 or position('{ten}' in p ->> 'mau') = 0) then raise exception 'Lời chúc dài 10 đến 1000 ký tự và phải có {ten}'; end if;
  update public.zalo set bat = coalesce((p ->> 'bat')::boolean, bat), bat_don = coalesce((p ->> 'bat_don')::boolean, bat_don), bat_sk = coalesce((p ->> 'bat_sk')::boolean, bat_sk),
    bat_viec = coalesce((p ->> 'bat_viec')::boolean, bat_viec), bat_chot = coalesce((p ->> 'bat_chot')::boolean, bat_chot),
    nguoi_sn = case when p ? 'nguoi_sn' then nullif(p ->> 'nguoi_sn', '')::uuid else nguoi_sn end, nguoi_sk = case when p ? 'nguoi_sk' then nullif(p ->> 'nguoi_sk', '')::uuid else nguoi_sk end,
    bat_tuan = coalesce((p ->> 'bat_tuan')::boolean, bat_tuan), bat_hoi = coalesce((p ->> 'bat_hoi')::boolean, bat_hoi), gio = coalesce((p ->> 'gio')::int, gio), mau = coalesce(btrim(p ->> 'mau'), mau) where id = 1;
  perform public.zalo_ghi('Cài đặt bot Zalo');
  return public.zalo_tt();
end $$;
create or replace function public.thiep_gui(p_tv uuid, p_nam int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.thiep_sn; ai text; t text; moi boolean;
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if p_nam not between 2026 and 2100 then raise exception 'Năm chưa đúng'; end if;
  select ho_ten into ai from public.bcn where uid = auth.uid(); select ho_ten into t from public.thanh_vien where id = p_tv; if t is null then raise exception 'Không tìm thấy thành viên'; end if;
  insert into public.thiep_sn (thanh_vien_id, nam) values (p_tv, p_nam) on conflict do nothing;
  update public.thiep_sn set gui_boi = ai, gui_luc = now(), cho_gui = false where thanh_vien_id = p_tv and nam = p_nam and gui_boi is null; moi := found;
  update public.zalo_tin set chuyen_boi = ai where can_tay and chuyen_boi is null and public.zl_tv(khoa) = p_tv;
  select * into r from public.thiep_sn where thanh_vien_id = p_tv and nam = p_nam;
  if moi and (select bat and nhom_id is not null from public.zalo where id = 1) then perform public.zl_xep('dg:' || p_tv || ':' || p_nam, 'Đã chúc', t, '✅ ' || public.zl_sach(ai, 60) || ' đã gửi lời chúc sinh nhật ' || public.zl_sach(t, 80) || ' sang cộng đồng CLB.', '2 hours'); end if;
  return to_jsonb(r) || jsonb_build_object('moi', moi);
end $$;
create or replace function public.sk_gui_kq(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if not exists (select 1 from public.zalo where id = 1 and token is not null and nhom_id is not null) then raise exception 'Bot chưa kết nối nhóm. Vào Cài đặt, mục Bot Zalo.'; end if;
  if exists (select 1 from public.zalo_tin where khoa like 'kq:' || p_id || ':%' and tao > now() - interval '2 minutes') then raise exception 'Vừa gửi rồi. Chờ 2 phút nếu muốn gửi lại.'; end if;
  perform public.zl_xep('kq:' || p_id || ':' || extract(epoch from clock_timestamp()), 'Kết quả buổi', s.ten, public.zl_kq(s.id)) from public.su_kien s where s.id = p_id and s.deleted_at is null;
  if not found then raise exception 'Không tìm thấy buổi này'; end if;
end $$;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname like 'zl\_%' or p.proname like 'zalo\_%' or p.proname like 'thiep\_%' or p.proname like 'quy\_%' or p.proname in ('gui_sinh_nhat', 'sk_gui_kq')) loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['zalo_tt()','zalo_luu_bot(text)','zalo_nghe(text,text)','zalo_tim_nhom(text)','zalo_luu(jsonb)','zalo_thu()','thiep_luu(uuid,int,text)','thiep_gui(uuid,int)','thiep_ve_nhom(uuid,int)','zalo_tin_lai(bigint)','zalo_tin_huy(bigint)','zalo_hoi_ds()','zalo_hoi_luu(jsonb)','zalo_hoi_xoa(uuid)','zalo_hoi_thu(text)','thiep_cho(uuid,int)','sk_gui_kq(uuid)','quy_chuyen(uuid,uuid,bigint,date,text,boolean)','quy_huy_chuyen(uuid)','quy_xep(uuid)'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  grant execute on function public.zalo_nhan(json) to anon;
end $$;
-- Xếp các khoản "Đóng Quý I/2026: ..." vào đúng quý; khoản khác để chưa xếp
alter table public.giao_dich disable trigger user;
update public.giao_dich g set dot_thu_id = d.id from public.dot_thu d where g.dot_thu_id is null and (g.noi_dung like 'Đóng ' || d.ten || ':%' or g.noi_dung like '%đóng ' || d.ten || '%');
alter table public.giao_dich enable trigger user;
insert into public.zalo_hoi (tu_khoa, mo_ta, tra_loi, thu_tu) select 'quỹ từng quý, quỹ các quý', 'mỗi quý còn bao nhiêu', '{quỹ từng quý}', 26 where not exists (select 1 from public.zalo_hoi where tra_loi = '{quỹ từng quý}');
notify pgrst, 'reload schema';
commit;
