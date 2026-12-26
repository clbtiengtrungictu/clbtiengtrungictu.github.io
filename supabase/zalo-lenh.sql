-- Bot Zalo: ghi việc xong, vắng có phép, đóng quỹ ngay trong nhóm; cảnh báo sớm; báo cáo tháng
alter table public.zalo add column if not exists bat_ghi boolean not null default true;
alter table public.zalo add column if not exists bat_canh boolean not null default true;
alter table public.zalo add column if not exists bat_thang boolean not null default true;
alter table public.zalo add column if not exists quy_min bigint;

-- Lúc việc chuyển sang Xong, để đếm việc xong trong tháng
alter table public.cong_viec add column if not exists xong_luc timestamptz;
create or replace function public.tg_xong_luc() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.trang_thai = 'Xong' then
    if tg_op = 'INSERT' or old.trang_thai is distinct from 'Xong' then new.xong_luc := now(); end if;
  else new.xong_luc := null; end if;
  return new;
end $$;
drop trigger if exists xong_luc on public.cong_viec;
create trigger xong_luc before insert or update of trang_thai on public.cong_viec for each row execute function public.tg_xong_luc();

-- Lệnh chờ xác nhận (đóng quỹ), mỗi người một lệnh, hết hạn sau 10 phút
create table if not exists public.zalo_cho (ai text primary key, lenh jsonb not null, han timestamptz not null);
alter table public.zalo_cho enable row level security;
revoke all on public.zalo_cho from public, anon, authenticated;
-- Cảnh báo đã báo, để mỗi việc chỉ báo một lần
create table if not exists public.zalo_canh (khoa text primary key, luc timestamptz not null default now());
alter table public.zalo_canh enable row level security;
revoke all on public.zalo_canh from public, anon, authenticated;

-- Ghi thay đổi dưới tên người nhắn trong Zalo, để Nhật ký biết ai làm
create or replace function public.zl_la(p_ten text) returns void language sql set search_path = '' as $$
  select set_config('request.jwt.claims', jsonb_build_object('email', 'zalo: ' || coalesce(nullif(public.zl_sach(p_ten, 60), ''), 'một bạn'))::text, true) $$;

-- Tìm đúng một thành viên đang hoạt động theo các chữ trong câu
create or replace function public.zl_mot_tv(q text, out id uuid, out ten text, out n int, out ds text) language plpgsql stable security definer set search_path = '' as $$
begin
  q := btrim(regexp_replace(q, '\s+', ' ', 'g'));
  if length(q) < 2 then n := 0; return; end if;
  select count(*), string_agg(case when x.r <= 6 then E'\n- ' || public.zl_sach(x.ho_ten, 60) || case when coalesce(x.chi_hoi, '') <> '' then ' (' || public.zl_sach(x.chi_hoi, 40) || ')' else '' end end, '' order by x.r), min(x.id::text)::uuid, min(x.ho_ten)
    into n, ds, id, ten
    from (select h.id, h.ho_ten, h.chi_hoi, row_number() over (order by h.ho_ten) r from public.thanh_vien h where h.deleted_at is null and h.trang_thai = 'Hoạt động'
      and (select bool_and(position(w in public.zl_kd(h.ho_ten || ' ' || h.mssv || ' ' || coalesce(h.chi_hoi, ''))) > 0) from regexp_split_to_table(q, ' ') w)) x;
  if n <> 1 then id := null; ten := null; end if;
end $$;

create or replace function public.zl_huong_dan() returns text language sql immutable set search_path = '' as $$
  select E'🛠 **Ghi nhanh qua bot** (nhắc tên em ở đầu tin):\n- **xong** tên việc: đánh dấu việc đã xong, em thôi nhắc\n- **phép** tên người ngày/tháng: ghi vắng có phép. Không ghi ngày thì tính buổi sắp tới\n- **đóng quỹ** tên người số tiền: ví dụ đóng quỹ Lê An 50k ck. Em hỏi lại, nhắn **ok** để lưu\n- **báo cáo tháng** hoặc **báo cáo tháng 11**: tổng kết một tháng\nGhi được cần liên kết Zalo một lần ở trang Tài khoản trên web.' $$;

-- Lệnh ghi. Trả null nếu tin không phải lệnh, để bot trả lời như câu hỏi thường
create or replace function public.zl_lenh(p text, p_ai text, p_ten text) returns text language plpgsql security definer set search_path = '' as $$
declare z public.zalo; k text := btrim(regexp_replace(public.zl_kd(p), '\s+', ' ', 'g')); q text; r record; v record; s public.su_kien; c record; n int; ds text; x text[];
  tien bigint; ht text; dot record; d date := public.zl_vn(now())::date; ngay date; cu public.diem_danh;
begin
  select * into z from public.zalo where id = 1;
  -- Bỏ phần nhắc tên bot (Zalo có thể ghi khác tên đã lưu, như @Bot 小安安可爱)
  k := btrim(regexp_replace(regexp_replace(k, '[^a-z0-9/.,: -]', ' ', 'g'), '\s+', ' ', 'g'));
  k := btrim(regexp_replace(k, '^(@?\s*bot\s*)+', ''));
  k := btrim(regexp_replace(k, '^[^a-z0-9]+|[.!?]+$', '', 'g'));
  if k ~ '^(lenh|cac lenh|huong dan|help|giup)$' then return public.zl_huong_dan(); end if;

  -- Liên kết Zalo với tài khoản web bằng mã 6 số lấy ở trang Tài khoản
  x := regexp_match(k, '^(?:(?:lien ket|ket noi|lk)(?: zalo)?(?: ma)? )?(\d{6})$');
  if x is not null then
    select l.*, b.ho_ten, b.vai_tro into r from public.zalo_lk l join public.bcn b on b.id = l.bcn_id and b.hoat_dong where l.ma = x[1] and l.han > now();
    if r.bcn_id is null then return 'Mã không đúng hoặc đã quá 10 phút. Vào trang Tài khoản trên web, bấm **Liên kết Zalo** để lấy mã mới.'; end if;
    if coalesce(p_ai, '') = '' then return 'Em chưa đọc được tài khoản Zalo của bạn, thử nhắn lại nhé.'; end if;
    delete from public.zalo_nguoi where uid = p_ai or bcn_id = r.bcn_id;
    insert into public.zalo_nguoi (bcn_id, uid, ten) values (r.bcn_id, p_ai, left(public.zl_sach(p_ten, 80), 80));
    delete from public.zalo_lk where bcn_id = r.bcn_id;
    insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) select b.email, 'Sửa', 'bcn', left('Liên kết Zalo ' || coalesce(public.zl_sach(p_ten, 60), ''), 300) from public.bcn b where b.id = r.bcn_id;
    return '✅ Đã liên kết Zalo **' || coalesce(nullif(public.zl_sach(p_ten, 60), ''), 'này') || '** với tài khoản **' || public.zl_sach(r.ho_ten, 60) || '** (' || case r.vai_tro when 'chu_nhiem' then 'Chủ nhiệm' when 'pho' then 'Phó Chủ nhiệm' else 'Ủy viên' end || E'). Từ giờ em ghi theo đúng quyền của tài khoản này.\nNếu đây không phải bạn, vào trang Tài khoản bấm Bỏ liên kết.';
  end if;
  if k ~ '^(lien ket|lien ket zalo|toi la ai|minh la ai|em la ai cua toi)$' then
    select b.* into v from public.zl_ai(p_ai) b;
    if v.id is null then return '🔒 Zalo này chưa liên kết. Vào ' || z.web || E'#tai-khoan, bấm **Liên kết Zalo**, rồi nhắn cho em: liên kết kèm mã 6 số.'; end if;
    return '👤 Zalo này là tài khoản **' || public.zl_sach(v.ho_ten, 60) || '** (' || case v.vai_tro when 'chu_nhiem' then 'Chủ nhiệm' when 'pho' then 'Phó Chủ nhiệm' else 'Ủy viên' end || ').';
  end if;

  -- Xác nhận hoặc bỏ lệnh đang chờ
  if k ~ '^(ok|oke|okay|dong y|xac nhan|luu)$' then
    select * into r from public.zalo_cho where ai = coalesce(p_ai, '') and han > now();
    if r.ai is null then return 'Không có lệnh nào đang chờ xác nhận.'; end if;
    delete from public.zalo_cho where ai = r.ai;
    if r.lenh ->> 'loai' = 'quy' then
      ds := public.zl_chan(p_ai, 'quy', p_ten); if ds is not null then return ds; end if;
      perform public.zl_la_tk(public.zl_ai(p_ai));
      select * into dot from public.dot_thu where id = (r.lenh ->> 'dot')::uuid;
      select * into c from public.dong_quy where dot_thu_id = dot.id and thanh_vien_id = (r.lenh ->> 'tv')::uuid for update;
      if c.hinh_thuc = 'Miễn' then return 'Người này đang được miễn đóng ' || public.zl_sach(dot.ten, 50) || ', em không ghi.'; end if;
      if c.id is null then
        insert into public.dong_quy (dot_thu_id, thanh_vien_id, so_tien, hinh_thuc, ngay) values (dot.id, (r.lenh ->> 'tv')::uuid, (r.lenh ->> 'tien')::bigint, r.lenh ->> 'ht', d);
      else update public.dong_quy set so_tien = so_tien + (r.lenh ->> 'tien')::bigint, hinh_thuc = r.lenh ->> 'ht', ngay = d where id = c.id; end if;
      select so_tien into tien from public.dong_quy where dot_thu_id = dot.id and thanh_vien_id = (r.lenh ->> 'tv')::uuid;
      return '✅ Đã ghi ' || public.zl_tien((r.lenh ->> 'tien')::bigint) || ' cho **' || public.zl_sach(r.lenh ->> 'ten', 60) || '** vào ' || public.zl_sach(dot.ten, 50) || '. Đã đóng ' || public.zl_tien(tien) || '/' || public.zl_tien(dot.so_tien) || case when tien >= dot.so_tien then ', đủ.' else '.' end;
    end if;
    return 'Lệnh này không còn dùng được.';
  end if;
  if k ~ '^(huy|thoi|bo|khong)$' then
    delete from public.zalo_cho where ai = coalesce(p_ai, '');
    if found then return 'Đã bỏ, em không ghi gì.'; end if; return null;
  end if;

  -- Báo cáo tháng
  x := regexp_match(k, '^bao cao thang(?: (\d{1,2})(?: (\d{4}))?)?$');
  if x is not null then
    if x[1] is null then return public.zl_thang(d); end if;
    if x[1]::int not between 1 and 12 then return 'Tháng chưa đúng, ví dụ **báo cáo tháng 11**.'; end if;
    ngay := make_date(coalesce(x[2]::int, extract(year from d)::int), x[1]::int, 1);
    if x[2] is null and ngay > d then ngay := ngay - interval '1 year'; end if;
    return public.zl_thang(ngay);
  end if;

  -- Việc xong: "xong in băng rôn", "đã xong việc thuê loa"
  x := regexp_match(k, '^(?:da )?(?:xong|hoan thanh)(?: viec)? (.+)$');
  if x is not null and x[1] !~ '^(roi|a|nhe|nha|r|roi a|roi nhe|roi nha|ca|het|chua|viec)$' and x[1] !~ '^(roi |chuyen|gui)' then
    if not z.bat_ghi then return 'Chủ nhiệm đang tắt ghi qua bot. Cập nhật tại ' || z.web || '#viec'; end if;
    ds := public.zl_chan(p_ai, 'viec', p_ten); if ds is not null then return ds; end if;
    q := btrim(x[1]);
    select count(*), string_agg(case when y.r <= 6 then E'\n- ' || public.zl_sach(y.tieu_de, 80) || ', ' || coalesce(nullif(public.zl_sach(y.ho_ten, 60), ''), 'chưa giao ai') end, '' order by y.r), min(y.id::text)::uuid into n, ds, q
      from (select c1.id, c1.tieu_de, m.ho_ten, row_number() over (order by c1.han nulls last, c1.tieu_de) r from public.cong_viec c1 left join public.thanh_vien m on m.id = c1.phu_trach_id
        where c1.trang_thai <> 'Xong' and (select bool_and(position(w in public.zl_kd(c1.tieu_de)) > 0) from regexp_split_to_table(q, ' ') w)) y;
    if n = 0 then return '🔎 Không thấy việc nào chưa xong khớp "' || public.zl_sach(x[1], 60) || '". Nhắn **việc chưa xong** để xem danh sách.'; end if;
    if n > 1 then return '🔎 Có ' || n || ' việc khớp, nhắn thêm vài chữ trong tên việc:' || ds || case when n > 6 then E'\n- và ' || (n - 6) || ' việc nữa' else '' end; end if;
    perform public.zl_la_tk(public.zl_ai(p_ai));
    update public.cong_viec set trang_thai = 'Xong' where id = q::uuid returning tieu_de, phu_trach_id into r;
    return '✅ Đã chuyển sang Xong: **' || public.zl_sach(r.tieu_de, 90) || '**' || coalesce(', ' || (select public.zl_sach(ho_ten, 60) from public.thanh_vien where id = r.phu_trach_id), '') || '. Em thôi nhắc việc này.';
  end if;

  -- Vắng có phép: "phép Nguyễn Văn A 30/12", "xin phép cho Lê An"
  x := regexp_match(k, '^(?:xin )?phep (.+)$');
  if x is not null then
    if not z.bat_ghi then return 'Chủ nhiệm đang tắt ghi qua bot. Ghi tại ' || z.web || '#su-kien'; end if;
    ds := public.zl_chan(p_ai, 'su_kien', p_ten); if ds is not null then return ds; end if;
    q := regexp_replace(x[1], ' (ly do|vi ly do) .*$', '');
    q := regexp_replace(q, '[/.-]', ' ', 'g'); ngay := public.zl_ngay(q);
    if ngay = 'infinity' then return 'Ngày chưa đúng, ví dụ **phép Lê An 30/12**.'; end if;
    q := regexp_replace(q, '(^|\s)\d{1,2}\s+\d{1,2}(\s+\d{2,4})?(\s|$)', ' ');
    q := btrim(regexp_replace(regexp_replace(' ' || q || ' ', ' (cho|ngay|buoi|sinh hoat) ', '  ', 'g'), ' (cho|ngay|buoi|sinh hoat) ', '  ', 'g'));
    select * into v from public.zl_mot_tv(q);
    if v.n = 0 then return '🔎 Không thấy thành viên nào khớp "' || public.zl_sach(q, 60) || '". Ví dụ: **phép Nguyễn Văn A 30/12**.'; end if;
    if v.n > 1 then return '🔎 Có ' || v.n || ' người khớp, nhắn thêm họ hoặc lớp:' || v.ds; end if;
    if ngay is null then
      select * into s from public.su_kien where deleted_at is null and coalesce(ket_thuc, bat_dau + interval '2 hours') > now() order by bat_dau limit 1;
      if s.id is null then return 'Chưa có buổi nào sắp tới. Nhắn kèm ngày, ví dụ **phép ' || public.zl_sach(v.ten, 40) || ' 30/12**.'; end if;
    else
      select * into s from public.su_kien where deleted_at is null and public.zl_vn(bat_dau)::date = ngay order by bat_dau limit 1;
      if s.id is null then return '📅 Ngày ' || to_char(ngay, 'DD/MM/YYYY') || ' không có buổi sinh hoạt nào.'; end if;
    end if;
    select * into cu from public.diem_danh where su_kien_id = s.id and thanh_vien_id = v.id;
    if cu.trang_thai = 'co_mat' then return '**' || public.zl_sach(v.ten, 60) || '** đã điểm danh có mặt buổi ' || public.zl_sach(s.ten, 60) || ', em không đổi.'; end if;
    if cu.trang_thai = 'vang_phep' then return '**' || public.zl_sach(v.ten, 60) || '** đã được ghi vắng có phép buổi ' || public.zl_sach(s.ten, 60) || ' rồi.'; end if;
    perform public.zl_la_tk(public.zl_ai(p_ai));
    insert into public.diem_danh (su_kien_id, thanh_vien_id, trang_thai, hinh_thuc) values (s.id, v.id, 'vang_phep', 'BCN')
      on conflict (su_kien_id, thanh_vien_id) do update set trang_thai = 'vang_phep', luc = now();
    return '🟡 Đã ghi **' || public.zl_sach(v.ten, 60) || '** vắng có phép buổi **' || public.zl_sach(s.ten, 80) || '**, ' || public.zl_khi(s.bat_dau) || '.';
  end if;

  -- Đóng quỹ: "đóng quỹ Lê An 50k ck", "thu quỹ Nguyễn Văn A 50.000 quý I/2027"
  x := regexp_match(k, '^(?:ghi )?(?:dong|thu|nop) quy (.+)$');
  if x is not null then
    if not z.bat_ghi then return 'Chủ nhiệm đang tắt ghi qua bot. Ghi tại ' || z.web || '#quy'; end if;
    ds := public.zl_chan(p_ai, 'quy', p_ten); if ds is not null then return ds; end if;
    q := ' ' || x[1] || ' ';
    ht := case when q ~ ' (chuyen khoan|ck|bank) ' then 'Chuyển khoản' else 'Tiền mặt' end;
    q := regexp_replace(q, ' (chuyen khoan|ck|bank|tien mat|tm) ', ' ', 'g');
    -- Quý: tên quý viết trong câu, không có thì lấy quý mở sớm nhất người này chưa đóng đủ
    select d1.* into dot from public.dot_thu d1 where not d1.ket_thuc and length(public.zl_kd(d1.ten)) > 2 and position(public.zl_kd(d1.ten) in q) > 0 order by length(d1.ten) desc limit 1;
    if dot.id is not null then q := replace(q, public.zl_kd(dot.ten), ' '); end if;
    x := regexp_match(q, '\s(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(k|nghin|ngan|tr|trieu|d|dong|vnd)?\s');
    if x is null then return 'Nhắn kèm số tiền, ví dụ **đóng quỹ Lê An 50k** hoặc **đóng quỹ Lê An 50.000 ck**.'; end if;
    tien := regexp_replace(x[1], '[.,]', '', 'g')::bigint * case when x[2] in ('k', 'nghin', 'ngan') then 1000 when x[2] in ('tr', 'trieu') then 1000000 when x[2] is null and length(x[1]) <= 3 then 1000 else 1 end;
    q := regexp_replace(q, '\s' || x[1] || '\s*' || coalesce(x[2], '') || '\s', ' ');
    q := btrim(regexp_replace(regexp_replace(' ' || q || ' ', ' (cho|tien) ', '  ', 'g'), ' (cho|tien) ', '  ', 'g'));
    if tien <= 0 or tien > 100000000 then return 'Số tiền chưa đúng.'; end if;
    select * into v from public.zl_mot_tv(q);
    if v.n = 0 then return '🔎 Không thấy thành viên nào khớp "' || public.zl_sach(q, 60) || '".'; end if;
    if v.n > 1 then return '🔎 Có ' || v.n || ' người khớp, nhắn thêm họ hoặc lớp:' || v.ds; end if;
    if dot.id is null then
      select d1.* into dot from public.dot_thu d1 where not d1.ket_thuc and not exists (select 1 from public.dong_quy k1 where k1.dot_thu_id = d1.id and k1.thanh_vien_id = v.id and (k1.hinh_thuc = 'Miễn' or k1.so_tien >= d1.so_tien)) order by d1.han_nop nulls last, d1.created_at limit 1;
      if dot.id is null then return '**' || public.zl_sach(v.ten, 60) || '** đã đóng đủ mọi quý đang mở. Muốn ghi vào quý cụ thể thì nhắn kèm tên quý.'; end if;
    end if;
    select coalesce(sum(so_tien), 0) into n from public.dong_quy where dot_thu_id = dot.id and thanh_vien_id = v.id;
    insert into public.zalo_cho (ai, lenh, han) values (coalesce(p_ai, ''), jsonb_build_object('loai', 'quy', 'tv', v.id, 'ten', v.ten, 'dot', dot.id, 'tien', tien, 'ht', ht), now() + interval '10 minutes')
      on conflict (ai) do update set lenh = excluded.lenh, han = excluded.han;
    return '💰 Ghi **' || public.zl_tien(tien) || '** ' || lower(ht) || ' cho **' || public.zl_sach(v.ten, 60) || '** vào **' || public.zl_sach(dot.ten, 50) || '**? Hiện đã đóng ' || public.zl_tien(n) || '/' || public.zl_tien(dot.so_tien) || E'.\nNhắc tên em kèm **ok** trong 10 phút để lưu, hoặc **hủy** để bỏ.';
  end if;
  return null;
end $$;

-- Báo cáo một tháng (tháng đang chạy thì tính đến hôm nay)
create or replace function public.zl_thang(p date) returns text language plpgsql stable security definer set search_path = '' as $$
declare a date := date_trunc('month', p)::date; b date := (date_trunc('month', p) + interval '1 month')::date; ta timestamptz; tb timestamptz; t text; n int; m int; k int; tl int; ten text; thu bigint; chi bigint; du bigint;
begin
  ta := a::timestamp at time zone 'Asia/Ho_Chi_Minh'; tb := b::timestamp at time zone 'Asia/Ho_Chi_Minh';
  select count(*) into n from public.thanh_vien where deleted_at is null and trang_thai = 'Hoạt động';
  select count(*) into m from public.thanh_vien where deleted_at is null and ngay_tham_gia >= a and ngay_tham_gia < b;
  select count(*) into k from public.don_dang_ky where created_at >= ta and created_at < tb;
  t := '🗓 **Báo cáo tháng ' || to_char(a, 'MM/YYYY') || '**' || case when b > public.zl_vn(now())::date then ' (đến hôm nay)' else '' end
    || E'\n\n👥 **Thành viên:** ' || n || ' đang hoạt động, ' || m || ' người mới, ' || k || ' đơn đăng ký mới';
  with s as (select s1.* from public.su_kien s1 where s1.deleted_at is null and s1.bat_dau >= ta and s1.bat_dau < tb and s1.bat_dau <= now()),
  bb as (select s.id, s.ten, s.bat_dau, count(*) filter (where d.trang_thai = 'co_mat') c, count(*) filter (where d.trang_thai is distinct from 'vang_phep') t from s cross join public.thanh_vien mm left join public.diem_danh d on d.su_kien_id = s.id and d.thanh_vien_id = mm.id
    where s.tinh_chuyen_can and exists (select 1 from public.diem_danh d2 where d2.su_kien_id = s.id) and mm.deleted_at is null and (d.id is not null or (mm.trang_thai = 'Hoạt động' and (mm.ngay_tham_gia is null or mm.ngay_tham_gia <= public.zl_vn(s.bat_dau)::date))) group by 1, 2, 3)
  select (select count(*) from s), round(100.0 * sum(bb.c) / greatest(sum(bb.t), 1)), (select public.zl_sach(x.ten, 50) || ' ' || to_char(public.zl_vn(x.bat_dau), 'DD/MM') || ' (' || x.c || ' người)' from bb x order by x.c desc limit 1) into k, tl, ten from bb;
  t := t || E'\n\n📅 **Sinh hoạt:** ' || k || ' buổi' || case when ten is not null then ', có mặt trung bình ' || tl || E'% (không tính vắng có phép)\n- Đông nhất: ' || ten else ', chưa có buổi nào được điểm danh' end;
  select string_agg(x.d, ', ' order by x.n desc, x.d) into ten from (select public.zl_sach(mm.ho_ten, 50) || ' (' || count(*) || ' buổi)' d, count(*) n from public.diem_danh d join public.su_kien s on s.id = d.su_kien_id and s.deleted_at is null and s.bat_dau >= ta and s.bat_dau < tb
    join public.thanh_vien mm on mm.id = d.thanh_vien_id and mm.deleted_at is null and mm.trang_thai = 'Hoạt động' where d.trang_thai = 'vang' group by mm.ho_ten having count(*) >= 2 order by count(*) desc, mm.ho_ten limit 5) x;
  if ten is not null then t := t || E'\n- Vắng không phép từ 2 buổi: ' || ten; end if;
  select coalesce((select sum(so_tien) from public.dong_quy where ngay >= a and ngay < b), 0) + coalesce((select sum(so_tien) from public.giao_dich where deleted_at is null and loai = 'Thu' and ngay >= a and ngay < b), 0),
    coalesce((select sum(so_tien) from public.giao_dich where deleted_at is null and loai = 'Chi' and ngay >= a and ngay < b), 0),
    coalesce((select sum(so_tien) from public.dong_quy where ngay < b), 0) + coalesce((select sum(case loai when 'Thu' then so_tien else -so_tien end) from public.giao_dich where deleted_at is null and ngay < b), 0) into thu, chi, du;
  t := t || E'\n\n💰 **Quỹ:** thu ' || public.zl_tien(thu) || ', chi ' || public.zl_tien(chi) || ', số dư cuối kỳ ' || public.zl_tien(du);
  select count(*) into k from public.cong_viec where xong_luc >= ta and xong_luc < tb;
  select count(*) into m from public.cong_viec where trang_thai <> 'Xong' and han < public.zl_vn(now())::date;
  t := t || E'\n\n📌 **Công việc:** ' || k || ' việc xong trong tháng, ' || m || ' việc đang quá hạn';
  return t;
end $$;

-- Cảnh báo sớm: mỗi điều chỉ báo một lần
create or replace function public.zl_canh(p_luc timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare z public.zalo; d date := public.zl_vn(p_luc)::date; ds text[] := '{}'; kh text[] := '{}'; r record; du bigint;
begin
  select * into z from public.zalo where id = 1;
  -- Buổi đã qua trong 7 ngày mà chưa điểm danh ai
  for r in select s.id, s.ten, s.bat_dau from public.su_kien s where s.deleted_at is null and coalesce(s.ket_thuc, s.bat_dau + interval '2 hours') between p_luc - interval '7 days' and p_luc - interval '1 hour'
      and not exists (select 1 from public.diem_danh x where x.su_kien_id = s.id) and not exists (select 1 from public.zalo_canh c where c.khoa = 'dd:' || s.id) order by s.bat_dau loop
    ds := ds || ('- Buổi **' || public.zl_sach(r.ten, 60) || '** ' || to_char(public.zl_vn(r.bat_dau), 'DD/MM') || ' chưa điểm danh ai. Điểm danh bù: ' || z.web || '#su-kien/' || r.id); kh := kh || ('dd:' || r.id);
  end loop;
  -- Buổi ngày mai chưa có địa điểm
  for r in select s.id, s.ten, s.bat_dau from public.su_kien s where s.deleted_at is null and public.zl_vn(s.bat_dau)::date = d + 1 and coalesce(btrim(s.dia_diem), '') = ''
      and not exists (select 1 from public.zalo_canh c where c.khoa = 'dc:' || s.id) loop
    ds := ds || ('- Buổi **' || public.zl_sach(r.ten, 60) || '**, ' || public.zl_khi(r.bat_dau) || ' chưa có địa điểm.'); kh := kh || ('dc:' || r.id);
  end loop;
  -- Thành viên vào trong 60 ngày, vắng 2 buổi gần nhất của mình
  for r in with b as (select s.id, s.bat_dau from public.su_kien s where s.deleted_at is null and s.tinh_chuyen_can and s.bat_dau <= p_luc and exists (select 1 from public.diem_danh x where x.su_kien_id = s.id)),
      y as (select m.id, m.ho_ten, b.id sk, d1.trang_thai, row_number() over (partition by m.id order by b.bat_dau desc) rn from public.thanh_vien m join b on public.zl_vn(b.bat_dau)::date >= m.ngay_tham_gia
        left join public.diem_danh d1 on d1.su_kien_id = b.id and d1.thanh_vien_id = m.id where m.deleted_at is null and m.trang_thai = 'Hoạt động' and m.ngay_tham_gia >= d - 60)
    select y.id, y.ho_ten, max(y.sk::text) filter (where y.rn = 1) sk from y where y.rn <= 2 group by y.id, y.ho_ten having count(*) = 2 and bool_and(y.trang_thai is distinct from 'co_mat')
      and not exists (select 1 from public.zalo_canh c where c.khoa = 'tv:' || y.id || ':' || max(y.sk::text) filter (where y.rn = 1)) order by y.ho_ten loop
    ds := ds || ('- Thành viên mới **' || public.zl_sach(r.ho_ten, 60) || '** vắng 2 buổi gần nhất, nên hỏi thăm.'); kh := kh || ('tv:' || r.id || ':' || r.sk);
  end loop;
  -- Quỹ dưới mức đã đặt, mỗi tuần nhắc một lần
  if z.quy_min is not null and not exists (select 1 from public.zalo_canh c where c.khoa = 'quy:' || to_char(d, 'IYYY-IW')) then
    select coalesce((select sum(so_tien) from public.dong_quy), 0) + coalesce((select sum(case loai when 'Thu' then so_tien else -so_tien end) from public.giao_dich where deleted_at is null), 0) into du;
    if du < z.quy_min then ds := ds || ('- Quỹ còn **' || public.zl_tien(du) || '**, dưới mức ' || public.zl_tien(z.quy_min) || '.'); kh := kh || ('quy:' || to_char(d, 'IYYY-IW')); end if;
  end if;
  if cardinality(ds) = 0 then return; end if;
  insert into public.zalo_canh (khoa) select unnest(kh) on conflict do nothing;
  perform public.zl_xep('canh:' || extract(epoch from clock_timestamp()), 'Cảnh báo', cardinality(ds) || ' điều', E'⚠️ **Cần để ý**\n' || array_to_string(ds[1:10], E'\n') || case when cardinality(ds) > 10 then E'\n- và ' || (cardinality(ds) - 10) || ' điều nữa' else '' end);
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
  -- Cảnh báo sớm, từ 9 đến 20 giờ
  if z.bat_canh and h between 9 and 20 then perform public.zl_canh(p_luc); end if;
  -- Báo cáo tháng trước: sáng ngày 1
  if z.bat_thang and extract(day from d) = 1 and h >= 8 and h < 12 and not exists (select 1 from public.zalo_tin where khoa = 'thang:' || to_char(d - 1, 'YYYY-MM')) then
    perform public.zl_xep('thang:' || to_char(d - 1, 'YYYY-MM'), 'Báo cáo tháng', to_char(d - 1, 'MM/YYYY'), public.zl_thang(d - 1));
  end if;
  -- 4. Tổng kết sáng thứ Hai
  if z.bat_tuan and extract(dow from d) = 1 and h >= 8 and h < 12 and not exists (select 1 from public.zalo_tin where khoa = 'tuan:' || d) then
    perform public.zl_xep('tuan:' || d, 'Tổng kết tuần', to_char(d, 'DD/MM'), E'{big}**🗓 Tổng kết đầu tuần ' || to_char(d, 'DD/MM') || E'**{/big}\n' || public.zl_quy() || E'\n\n' || public.zl_lich(7) || E'\n\n' || public.zl_viec() || E'\n\n' || public.zl_don() || E'\n\n' || public.zl_sn(7) || E'\n\n' || public.zl_vang());
  end if;
end $$;

create or replace function public.zalo_nhan(json) returns json language plpgsql security definer set search_path = '' as $$
declare z public.zalo; m jsonb := $1::jsonb -> 'message'; t text; t2 text; r jsonb;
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
  t2 := public.zl_lenh(t, m #>> '{from,id}', m #>> '{from,display_name}');
  r := public.zalo_goi(z.token, 'sendMessage', jsonb_build_object('chat_id', z.nhom_id, 'text', left(case when t2 is not null then t2 when public.zl_kd(t) ~ '(^|\s)(xong|da gui|da chuyen)( roi| a| nhe)*[\s.!]*$' and public.zl_kd(t) !~ '(chua xong|viec)' then public.zl_xong(m #>> '{from,display_name}') else public.zl_dap(t) end, 2000), 'parse_mode', 'markdown'), 2200);
  update public.zalo_tin set xong = coalesce((r ->> 'ok')::boolean, false), loi = case when coalesce((r ->> 'ok')::boolean, false) then null else public.zalo_loi(r) end where khoa = 'hoi:' || left(m ->> 'message_id', 80);
  return '{"ok":true}';
end $$;

create or replace function public.zl_dap(p text) returns text language plpgsql stable security definer set search_path = '' as $$
declare q text := ' ' || btrim(regexp_replace(public.zl_kd(p), '[^a-z0-9一-鿿]+', ' ', 'g')) || ' '; t text; w text; k text; v text; r text;
begin
  -- Câu tra người được xét trước; sau đó từ khóa dài nhất khớp trọn từ. Từ khóa chữ Hán chỉ cần nằm trong câu
  select h.tra_loi, x.c into t, w from public.zalo_hoi h cross join lateral regexp_split_to_table(h.tu_khoa, '\s*[,;\n]\s*') k1(tu)
    cross join lateral (select btrim(regexp_replace(public.zl_kd(k1.tu), '[^a-z0-9一-鿿]+', ' ', 'g')) c) x
    where h.bat and x.c <> '' and position(case when x.c ~ '[一-鿿]' then x.c else ' ' || x.c || ' ' end in q) > 0 order by position('{tìm}' in h.tra_loi) > 0 desc, length(x.c) desc, h.thu_tu limit 1;
  if t is null then
    return left(coalesce((select E'Em là bot tự động của CLB. Nhắc tên em kèm một trong các từ sau:\n' || string_agg('- **' || btrim(split_part(h.tu_khoa, ',', 1)) || '**' || case when h.mo_ta <> '' then ': ' || h.mo_ta else '' end, E'\n' order by h.thu_tu, h.tu_khoa) from public.zalo_hoi h where h.bat) || E'\n\nNhắn **lệnh** để xem cách ghi việc xong, vắng có phép, đóng quỹ qua em.', 'Em là bot tự động của CLB. Hiện chưa có câu hỏi nào được cài.'), 2000);
  end if;
  -- Phần chữ đứng sau từ khóa, bỏ vài từ đệm
  w := btrim(regexp_replace(substr(q, position(w in q) + length(w)), '^\s*(thanh vien|ban ten|nguoi ten|ten)\s+', ''));
  r := t;
  for k in select distinct m[1] from regexp_matches(t, '\{([^{}/]{1,30})\}', 'g') m loop
    v := public.zl_so(k, w); if v is not null then r := replace(r, '{' || k || '}', v); end if;
  end loop;
  return r;
end $$;

create or replace function public.zalo_tt() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return (select jsonb_build_object('co_bot', z.token is not null, 'ten_bot', z.ten_bot, 'co_nhom', z.nhom_id is not null, 'nhom_ten', z.nhom_ten,
    'bat', z.bat, 'bat_don', z.bat_don, 'bat_sk', z.bat_sk, 'bat_tuan', z.bat_tuan, 'bat_hoi', z.bat_hoi, 'bat_viec', z.bat_viec, 'bat_chot', z.bat_chot, 'bat_ghi', z.bat_ghi, 'bat_canh', z.bat_canh, 'bat_thang', z.bat_thang, 'quy_min', z.quy_min, 'nguoi_sn', z.nguoi_sn, 'nguoi_sk', z.nguoi_sk, 'gio', z.gio, 'mau', z.mau, 'dang_cho', z.ma_cho is not null and z.ma_han > now(),
    'thang_nay', (select count(*) from public.zalo_tin where xong and luc >= (date_trunc('month', public.zl_vn(now())) at time zone 'Asia/Ho_Chi_Minh')),
    'gan_day', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'loai', g.loai, 'ten', g.ten, 'luc', coalesce(g.luc, g.tao), 'xong', g.xong, 'loi', g.loi, 'cho', not g.xong and g.lan < 4 and g.het_han > now(), 'tv', public.zl_tv(g.khoa), 'nam', extract(year from public.zl_vn(g.tao))) order by g.id desc) from (select * from public.zalo_tin where loai <> 'Hỏi đáp' and not huy order by id desc limit 8) g), '[]'))
    from public.zalo z where z.id = 1);
end $$;

create or replace function public.zalo_luu(p jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.zalo_la_cn();
  if p ? 'gio' and (p ->> 'gio')::int not between 6 and 21 then raise exception 'Giờ gửi từ 6 đến 21'; end if;
  if p ? 'quy_min' and nullif(p ->> 'quy_min', '')::bigint not between 0 and 1000000000 then raise exception 'Mức quỹ không hợp lệ'; end if;
  if p ? 'mau' and (length(btrim(p ->> 'mau')) not between 10 and 1000 or position('{ten}' in p ->> 'mau') = 0) then raise exception 'Lời chúc dài 10 đến 1000 ký tự và phải có {ten}'; end if;
  update public.zalo set bat = coalesce((p ->> 'bat')::boolean, bat), bat_don = coalesce((p ->> 'bat_don')::boolean, bat_don), bat_sk = coalesce((p ->> 'bat_sk')::boolean, bat_sk),
    bat_viec = coalesce((p ->> 'bat_viec')::boolean, bat_viec), bat_chot = coalesce((p ->> 'bat_chot')::boolean, bat_chot),
    bat_ghi = coalesce((p ->> 'bat_ghi')::boolean, bat_ghi), bat_canh = coalesce((p ->> 'bat_canh')::boolean, bat_canh), bat_thang = coalesce((p ->> 'bat_thang')::boolean, bat_thang),
    quy_min = case when p ? 'quy_min' then nullif(p ->> 'quy_min', '')::bigint else quy_min end,
    nguoi_sn = case when p ? 'nguoi_sn' then nullif(p ->> 'nguoi_sn', '')::uuid else nguoi_sn end, nguoi_sk = case when p ? 'nguoi_sk' then nullif(p ->> 'nguoi_sk', '')::uuid else nguoi_sk end,
    bat_tuan = coalesce((p ->> 'bat_tuan')::boolean, bat_tuan), bat_hoi = coalesce((p ->> 'bat_hoi')::boolean, bat_hoi), gio = coalesce((p ->> 'gio')::int, gio), mau = coalesce(btrim(p ->> 'mau'), mau) where id = 1;
  perform public.zalo_ghi('Cài đặt bot Zalo');
  return public.zalo_tt();
end $$;

revoke all on function public.zl_la(text), public.zl_mot_tv(text), public.zl_huong_dan(), public.zl_lenh(text, text, text), public.zl_thang(date), public.zl_canh(timestamptz) from public, anon, authenticated;
revoke all on function public.tg_xong_luc() from public, anon, authenticated;
notify pgrst, 'reload schema';
