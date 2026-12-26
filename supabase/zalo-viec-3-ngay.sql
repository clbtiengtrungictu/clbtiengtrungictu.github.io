-- Nhắc việc: cứ 3 ngày nhắc tên người phụ trách một lần cho đến khi việc xong
-- Ngày đã nhắc từng việc, để 3 ngày nhắc một lần
create table if not exists public.zalo_viec_nhac (viec_id uuid not null references public.cong_viec(id) on delete cascade, ngay date not null, primary key (viec_id, ngay));
alter table public.zalo_viec_nhac enable row level security;
revoke all on public.zalo_viec_nhac from public, anon, authenticated;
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
  -- Công việc có hạn hoặc gắn sự kiện, chưa xong: cứ 3 ngày nhắc tên người phụ trách một lần, quá hạn vẫn nhắc đến khi xong
  if z.bat_viec and h between 8 and 21 then
    with v as (select c.id, c.tieu_de, c.uu_tien, c.trang_thai, m2.ho_ten, k1.ten sk, coalesce(least(c.han, public.zl_vn(k1.bat_dau)::date), c.han, public.zl_vn(k1.bat_dau)::date) ng
        from public.cong_viec c left join public.thanh_vien m2 on m2.id = c.phu_trach_id left join public.su_kien k1 on k1.id = c.su_kien_id and k1.deleted_at is null where c.trang_thai <> 'Xong'),
    den as (select v.* from v where v.ng is not null and not exists (select 1 from public.zalo_viec_nhac x where x.viec_id = v.id and x.ngay > d - 3)),
    moi as (insert into public.zalo_viec_nhac (viec_id, ngay) select den.id, d from den on conflict do nothing returning viec_id)
    select count(*), string_agg(case when x.r <= 12 then '- ' || coalesce('**@' || nullif(public.zl_sach(x.ho_ten, 60), '') || '**', '{red}Chưa giao ai{/red}') || ': ' || public.zl_sach(x.tieu_de, 90)
        || ', hạn ' || to_char(x.ng, 'DD/MM') || case when x.ng < d then ' {red}(quá ' || d - x.ng || ' ngày){/red}' when x.ng = d then ' (hôm nay)' else ' (còn ' || x.ng - d || ' ngày)' end
        || case when x.sk is not null then ', cho ' || public.zl_sach(x.sk, 60) else '' end || case when x.trang_thai = 'Đang làm' then ', đang làm' else '' end || case when x.uu_tien = 'Gấp' then ' {red}Gấp{/red}' else '' end end, E'\n' order by x.r)
      into n, ds from (select den.*, row_number() over (order by den.ng, den.tieu_de) r from den join moi on moi.viec_id = den.id) x;
    if n > 0 then perform public.zl_xep('viec:' || d, 'Nhắc việc', n || ' việc', E'📌 **Nhắc việc chưa xong**\n' || ds || case when n > 12 then E'\n- và ' || (n - 12) || ' việc nữa' else '' end || E'\nLàm xong nhớ đổi trạng thái tại ' || z.web || E'#viec, em sẽ thôi nhắc. Chưa xong em nhắc lại sau 3 ngày.'); end if;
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
revoke all on function public.zl_soan(timestamptz) from public, anon, authenticated;
