-- Liên kết tài khoản Zalo với tài khoản web: bot biết ai đang nhắn, chỉ cho ghi đúng quyền của vai trò
create table if not exists public.zalo_nguoi (bcn_id uuid primary key references public.bcn(id) on delete cascade, uid text not null unique, ten text, luc timestamptz not null default now());
create table if not exists public.zalo_lk (bcn_id uuid primary key references public.bcn(id) on delete cascade, ma text not null, han timestamptz not null);
alter table public.zalo_nguoi enable row level security;
alter table public.zalo_lk enable row level security;
revoke all on public.zalo_nguoi, public.zalo_lk from public, anon, authenticated;

-- Tài khoản web của người đang đăng nhập
create or replace function public.zl_toi() returns uuid language sql stable security definer set search_path = '' as $$
  select b.id from public.bcn b where b.hoat_dong and public.vai_tro_toi() is not null and (b.uid = auth.uid() or b.email = lower(auth.jwt() ->> 'email')) order by b.uid = auth.uid() desc limit 1 $$;

create or replace function public.zalo_lk_tt() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b uuid := public.zl_toi();
begin
  if b is null then raise exception 'Không có quyền'; end if;
  return jsonb_build_object('lk', (select jsonb_build_object('ten', n.ten, 'luc', n.luc) from public.zalo_nguoi n where n.bcn_id = b),
    'ma', (select l.ma from public.zalo_lk l where l.bcn_id = b and l.han > now()),
    'ten_bot', (select ten_bot from public.zalo where id = 1), 'co_nhom', (select nhom_id is not null and bat_hoi from public.zalo where id = 1));
end $$;
create or replace function public.zalo_lk_ma() returns jsonb language plpgsql security definer set search_path = '' as $$
declare b uuid := public.zl_toi(); m text := lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
begin
  if b is null then raise exception 'Không có quyền'; end if;
  insert into public.zalo_lk (bcn_id, ma, han) values (b, m, now() + interval '10 minutes') on conflict (bcn_id) do update set ma = excluded.ma, han = excluded.han;
  return public.zalo_lk_tt() || jsonb_build_object('ma', m);
end $$;
create or replace function public.zalo_lk_bo() returns jsonb language plpgsql security definer set search_path = '' as $$
declare b uuid := public.zl_toi();
begin
  if b is null then raise exception 'Không có quyền'; end if;
  delete from public.zalo_nguoi where bcn_id = b; delete from public.zalo_lk where bcn_id = b;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) values (lower(auth.jwt() ->> 'email'), 'Sửa', 'bcn', 'Bỏ liên kết Zalo');
  return public.zalo_lk_tt();
end $$;

-- Người nhắn trong Zalo là tài khoản nào, có quyền gì theo vai trò
create or replace function public.zl_ai(p_uid text) returns public.bcn language sql stable security definer set search_path = '' as $$
  select b.* from public.zalo_nguoi n join public.bcn b on b.id = n.bcn_id and b.hoat_dong where n.uid = p_uid $$;
create or replace function public.zl_quyen(b public.bcn, k text) returns boolean language sql stable security definer set search_path = '' as $$
  select b.id is not null and b.hoat_dong and (b.vai_tro = 'chu_nhiem' or coalesce((select (q.quyen ->> k)::boolean from public.vai_tro_quyen q where q.id = b.vai_tro), false)) $$;
-- Ghi thay đổi dưới email tài khoản đã liên kết, để Nhật ký hiện đúng người
create or replace function public.zl_la_tk(b public.bcn) returns void language sql set search_path = '' as $$
  select set_config('request.jwt.claims', jsonb_build_object('email', b.email)::text, true) $$;
-- Kiểm tra trước khi ghi: đã liên kết và có quyền. Trả câu báo lỗi, hoặc null nếu được ghi
create or replace function public.zl_chan(p_uid text, k text, p_ten text) returns text language plpgsql stable security definer set search_path = '' as $$
declare b public.bcn := public.zl_ai(p_uid); w text := (select web from public.zalo where id = 1);
begin
  if b.id is null then return '🔒 Zalo **' || coalesce(nullif(public.zl_sach(p_ten, 60), ''), 'này') || E'** chưa liên kết với tài khoản web nên em chưa ghi được.\nVào ' || w || E'#tai-khoan, bấm **Liên kết Zalo**, rồi nhắn mã cho em trong nhóm này.'; end if;
  if not public.zl_quyen(b, k) then return '🔒 Tài khoản **' || public.zl_sach(b.ho_ten, 60) || '** chưa có quyền ' || case k when 'quy' then 'ghi quỹ' when 'viec' then 'sửa công việc' when 'su_kien' then 'điểm danh' else k end || '. Nhờ Chủ nhiệm bật ở Phân quyền.'; end if;
  return null;
end $$;

create or replace function public.zl_huong_dan() returns text language sql immutable set search_path = '' as $$
  select E'🛠 **Ghi nhanh qua bot** (nhắc tên em ở đầu tin):\n- **xong** tên việc: đánh dấu việc đã xong, em thôi nhắc\n- **phép** tên người ngày/tháng: ghi vắng có phép. Không ghi ngày thì tính buổi sắp tới\n- **đóng quỹ** tên người số tiền: ví dụ đóng quỹ Lê An 50k ck. Em hỏi lại, nhắn **ok** để lưu\n- **báo cáo tháng** hoặc **báo cáo tháng 11**: tổng kết một tháng\nGhi được cần liên kết Zalo một lần ở trang Tài khoản trên web.' $$;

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

create or replace function public.zalo_tt() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return (select jsonb_build_object('co_bot', z.token is not null, 'ten_bot', z.ten_bot, 'co_nhom', z.nhom_id is not null, 'nhom_ten', z.nhom_ten,
    'bat', z.bat, 'bat_don', z.bat_don, 'bat_sk', z.bat_sk, 'bat_tuan', z.bat_tuan, 'bat_hoi', z.bat_hoi, 'bat_viec', z.bat_viec, 'bat_chot', z.bat_chot, 'bat_ghi', z.bat_ghi, 'bat_canh', z.bat_canh, 'bat_thang', z.bat_thang, 'quy_min', z.quy_min, 'lien_ket', coalesce((select jsonb_agg(jsonb_build_object('ho_ten', b.ho_ten, 'zalo', n.ten) order by b.ho_ten) from public.zalo_nguoi n join public.bcn b on b.id = n.bcn_id and b.hoat_dong), '[]'), 'nguoi_sn', z.nguoi_sn, 'nguoi_sk', z.nguoi_sk, 'gio', z.gio, 'mau', z.mau, 'dang_cho', z.ma_cho is not null and z.ma_han > now(),
    'thang_nay', (select count(*) from public.zalo_tin where xong and luc >= (date_trunc('month', public.zl_vn(now())) at time zone 'Asia/Ho_Chi_Minh')),
    'gan_day', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'loai', g.loai, 'ten', g.ten, 'luc', coalesce(g.luc, g.tao), 'xong', g.xong, 'loi', g.loi, 'cho', not g.xong and g.lan < 4 and g.het_han > now(), 'tv', public.zl_tv(g.khoa), 'nam', extract(year from public.zl_vn(g.tao))) order by g.id desc) from (select * from public.zalo_tin where loai <> 'Hỏi đáp' and not huy order by id desc limit 8) g), '[]'))
    from public.zalo z where z.id = 1);
end $$;

revoke all on function public.zl_toi(), public.zalo_lk_tt(), public.zalo_lk_ma(), public.zalo_lk_bo(), public.zl_ai(text), public.zl_quyen(public.bcn, text), public.zl_la_tk(public.bcn), public.zl_chan(text, text, text) from public, anon, authenticated;
grant execute on function public.zalo_lk_tt(), public.zalo_lk_ma(), public.zalo_lk_bo() to authenticated;
notify pgrst, 'reload schema';
