-- Bot Zalo của Ban Chủ nhiệm (bot.zaloplatforms.com)
-- Sinh nhật, đơn đăng ký mới, buổi sinh hoạt, tổng kết thứ Hai, hỏi nhanh trong nhóm.
-- Mã bot nằm trong bảng riêng, web không đọc ngược ra được. Chạy lại nhiều lần được.
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

create table if not exists public.zalo (
  id int primary key default 1 check (id = 1),
  token text, ten_bot text, nhom_id text, nhom_ten text,
  bat boolean not null default false,
  gio smallint not null default 7 check (gio between 6 and 21),
  mau text not null default E'🎂 生日快乐! Chúc mừng sinh nhật {ten}!\nCLB Tiếng Trung ICTU chúc bạn tuổi mới thật nhiều sức khỏe, học tốt và luôn vui vẻ 🎉\nICC - 共同发展，共创辉煌。'
);
insert into public.zalo (id) values (1) on conflict (id) do nothing;
alter table public.zalo add column if not exists bat_don boolean not null default true;
alter table public.zalo add column if not exists bat_sk boolean not null default true;
alter table public.zalo add column if not exists bat_tuan boolean not null default true;
alter table public.zalo add column if not exists bat_hoi boolean not null default false;
alter table public.zalo add column if not exists khoa_hoi text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
alter table public.zalo add column if not exists ma_cho text;
alter table public.zalo add column if not exists ma_han timestamptz;
alter table public.zalo add column if not exists web text not null default 'https://clbtiengtrungictu.github.io/';

-- Hàng đợi tin: mỗi việc một khóa nên không bao giờ gửi trùng; hỏng thì 15 phút sau thử lại, tối đa 4 lần
create table if not exists public.zalo_tin (
  id bigint generated always as identity primary key,
  khoa text not null unique, loai text not null, ten text not null default '',
  ham text not null default 'sendMessage', noi_dung jsonb not null,
  tao timestamptz not null default now(), het_han timestamptz not null default now() + interval '12 hours',
  luc timestamptz, xong boolean not null default false, lan int not null default 0, loi text
);
-- Thiệp sinh nhật: web của Ban Chủ nhiệm vẽ trước, và ai đã gửi sang cộng đồng
create table if not exists public.thiep_sn (
  thanh_vien_id uuid not null references public.thanh_vien(id) on delete cascade, nam int not null,
  anh text, ten text, gui_boi text, gui_luc timestamptz, id uuid not null unique default gen_random_uuid(), primary key (thanh_vien_id, nam)
);
alter table public.zalo_tin add column if not exists huy boolean not null default false;
alter table public.thiep_sn add column if not exists cho_gui boolean not null default false;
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
-- Ngày đã nhắc từng việc, để 3 ngày nhắc một lần
create table if not exists public.zalo_viec_nhac (viec_id uuid not null references public.cong_viec(id) on delete cascade, ngay date not null, primary key (viec_id, ngay));
alter table public.zalo_viec_nhac enable row level security;
revoke all on public.zalo_viec_nhac from public, anon, authenticated;
alter table public.thanh_vien add column if not exists khong_chuc boolean not null default false;
drop table if exists public.zalo_gui;
alter table public.zalo enable row level security;
alter table public.zalo_tin enable row level security;
alter table public.thiep_sn enable row level security;
revoke all on public.zalo, public.zalo_tin, public.thiep_sn from public, anon, authenticated;
grant select on public.thiep_sn to authenticated;
drop policy if exists xem on public.thiep_sn;
create policy xem on public.thiep_sn for select to authenticated using ((select public.vai_tro_toi()) is not null);

-- Kho ảnh thiệp: tên tệp ngẫu nhiên, không liệt kê được từ ngoài
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('thiep', 'thiep', true, 1900000, array['image/jpeg'])
  on conflict (id) do update set public = true, file_size_limit = 1900000, allowed_mime_types = array['image/jpeg'];
drop policy if exists thiep_them on storage.objects;
create policy thiep_them on storage.objects for insert to authenticated
  with check (bucket_id = 'thiep' and name ~ '^[0-9a-f-]{36}\.jpg$' and (select public.vai_tro_toi()) is not null);

-- ---------- Gọi Zalo ----------
drop function if exists public.zalo_goi(text, text, jsonb);
create or replace function public.zalo_goi(p_token text, p_ham text, p jsonb default '{}', p_cho int default 6500) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  if p_token !~ '^[0-9]{5,30}:[A-Za-z0-9_-]{10,200}$' then return '{"ok":false,"description":"Mã bot chưa đúng dạng"}'; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', p_cho::text);
  select r.content into v from extensions.http_post('https://bot-api.zaloplatforms.com/bot' || p_token || '/' || p_ham, p::text, 'application/json') r;
  return v::jsonb;
exception when others then return '{"ok":false,"error_code":0,"description":"Zalo chưa phản hồi"}';
end $$;
create or replace function public.zalo_loi(r jsonb) returns text language sql immutable set search_path = '' as $$
  select case r ->> 'error_code' when '401' then 'Mã bot sai hoặc đã bị đổi. Kết nối lại bot.'
    when '410' then 'Không tìm thấy nhóm. Kết nối lại nhóm.'
    when '422' then 'Bot không còn trong nhóm. Thêm bot vào nhóm rồi kết nối lại nhóm.'
    when '423' then 'Zalo chặn vì nội dung có từ nhạy cảm. Sửa lại lời chúc.'
    when '424' then 'Zalo không nhận ảnh thiệp.'
    when '429' then 'Bot đã hết lượt gửi của tháng này.'
    when '503' then 'Zalo đang bảo trì.'
    else 'Zalo báo: ' || left(coalesce(r ->> 'description', 'không rõ lỗi'), 150) end
$$;
create or replace function public.zalo_la_cn() returns void language plpgsql set search_path = '' as $$
begin if not public.co_quyen('bot') then raise exception 'Bạn chưa được cấp quyền chỉnh bot Zalo'; end if; end $$;
create or replace function public.zalo_ghi(p text) returns void language sql security definer set search_path = '' as $$
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) values (lower(auth.jwt() ->> 'email'), 'Sửa', 'cai_dat', p) $$;

-- ---------- Soạn chữ ----------
-- Chữ do người dùng nhập: bỏ ký tự định dạng, xuống dòng và đường dẫn lạ trước khi đưa vào tin
create or replace function public.zl_sach(t text, n int default 120) returns text language sql immutable set search_path = '' as $$
  select left(btrim(regexp_replace(regexp_replace(regexp_replace(coalesce(t, ''), '(https?://|www\.)\S*', '', 'gi'), '[*_~`#{}<>\\\[\]]', '', 'g'), '\s+', ' ', 'g')), n) $$;
create or replace function public.zl_tien(n numeric) returns text language sql immutable set search_path = '' as $$
  select case when n < 0 then '-' else '' end || replace(to_char(abs(n), 'FM999,999,999,990'), ',', '.') || 'đ' $$;
create or replace function public.zl_vn(t timestamptz) returns timestamp language sql immutable set search_path = '' as $$ select t at time zone 'Asia/Ho_Chi_Minh' $$;
create or replace function public.zl_thu(d timestamp) returns text language sql immutable set search_path = '' as $$
  select (array['Chủ nhật','thứ Hai','thứ Ba','thứ Tư','thứ Năm','thứ Sáu','thứ Bảy'])[extract(dow from d)::int + 1] $$;
create or replace function public.zl_khi(t timestamptz) returns text language sql immutable set search_path = '' as $$
  select to_char(public.zl_vn(t), 'HH24:MI') || ' ' || public.zl_thu(public.zl_vn(t)) || ', ' || to_char(public.zl_vn(t), 'DD/MM') $$;
create or replace function public.zl_kd(t text) returns text language sql immutable set search_path = '' as $$
  select replace(regexp_replace(normalize(lower(coalesce(t, '')), NFD), '[̀-ͯ]', '', 'g'), 'đ', 'd') $$;

-- Người có sinh nhật vào một ngày. Sinh 29/2 thì năm thường tính 28/2
create or replace function public.zl_ds_sn(d date) returns table (id uuid, ho_ten text, nhan text)
language sql stable security definer set search_path = '' as $$
  select m.id, m.ho_ten, public.zl_sach(m.ho_ten, 80) || case when coalesce(m.chi_hoi, '') <> '' then ' (' || public.zl_sach(m.chi_hoi, 40) || ')' else '' end
  from public.thanh_vien m where m.trang_thai = 'Hoạt động' and m.deleted_at is null and not m.khong_chuc and m.ngay_sinh is not null
    and (to_char(m.ngay_sinh, 'MMDD') = to_char(d, 'MMDD') or (to_char(m.ngay_sinh, 'MMDD') = '0229' and to_char(d, 'MMDD') = '0228' and to_char(d + 1, 'MMDD') = '0301'))
  order by m.ho_ten $$;

create or replace function public.zl_quy() returns text language plpgsql stable security definer set search_path = '' as $$
declare t text; n int; r record;
begin
  select public.zl_tien(coalesce((select sum(so_tien) from public.dong_quy), 0) + coalesce((select sum(case loai when 'Thu' then so_tien else -so_tien end) from public.giao_dich where deleted_at is null), 0)) into t;
  t := '💰 **Quỹ CLB:** còn ' || t; select count(*) into n from public.thanh_vien where trang_thai = 'Hoạt động' and deleted_at is null;
  for r in select d.ten, d.han_nop, (select count(*) from public.dong_quy q join public.thanh_vien m on m.id = q.thanh_vien_id and m.trang_thai = 'Hoạt động' and m.deleted_at is null where q.dot_thu_id = d.id and (q.hinh_thuc = 'Miễn' or q.so_tien >= d.so_tien)) du
    from public.dot_thu d where not d.ket_thuc order by d.han_nop nulls last, d.ten limit 4 loop
    if r.du < n then t := t || E'\n- ' || public.zl_sach(r.ten, 60) || ': ' || r.du || '/' || n || ' người đã đóng, còn ' || (n - r.du) || case when r.han_nop < public.zl_vn(now())::date then ', đã quá hạn ' || to_char(r.han_nop, 'DD/MM') when r.han_nop is not null then ', hạn ' || to_char(r.han_nop, 'DD/MM') else '' end; end if;
  end loop;
  return t;
end $$;
create or replace function public.zl_lich(p_ngay int default 14) returns text language sql stable security definer set search_path = '' as $$
  select '📅 **Lịch ' || p_ngay || ' ngày tới:**' || coalesce(E'\n' || string_agg('- ' || public.zl_khi(s.bat_dau) || ': ' || public.zl_sach(s.ten, 80) || case when coalesce(s.dia_diem, '') <> '' then ', ' || public.zl_sach(s.dia_diem, 60) else '' end, E'\n' order by s.bat_dau), ' chưa có buổi nào.')
  from (select * from public.su_kien where deleted_at is null and coalesce(ket_thuc, bat_dau + interval '2 hours') > now() and bat_dau < now() + make_interval(days => p_ngay) order by bat_dau limit 8) s $$;
create or replace function public.zl_don() returns text language sql stable security definer set search_path = '' as $$
  select case when count(*) = 0 then '📥 **Đơn đăng ký:** không có đơn nào chờ duyệt.' else '📥 **Đơn đăng ký:** ' || count(*) || E' đơn chờ duyệt\n' || string_agg(x.d, E'\n' order by x.created_at) filter (where x.n <= 8) || case when count(*) > 8 then E'\n- và ' || (count(*) - 8) || ' đơn nữa' else '' end || E'\nDuyệt: ' || (select web from public.zalo) || '#tuyen' end
  from (select '- ' || public.zl_sach(ho_ten, 80) || case when coalesce(chi_hoi, '') <> '' then ', ' || public.zl_sach(chi_hoi, 40) else '' end as d, created_at, row_number() over (order by created_at) n from public.don_dang_ky where trang_thai = 'Chờ duyệt') x $$;
create or replace function public.zl_sn(p_ngay int default 7) returns text language sql stable security definer set search_path = '' as $$
  select '🎂 **Sinh nhật ' || p_ngay || ' ngày tới:**' || coalesce(E'\n' || string_agg('- ' || to_char(d, 'DD/MM') || ': ' || s.nhan, E'\n' order by d, s.nhan), ' không có ai.')
  from generate_series(0, p_ngay - 1) g cross join lateral (select public.zl_vn(now())::date + g as d) k cross join lateral public.zl_ds_sn(k.d) s $$;
create or replace function public.zl_viec() returns text language sql stable security definer set search_path = '' as $$
  select '📌 **Công việc:**' || coalesce(E'\n' || string_agg(x.d, E'\n' order by x.han), ' không có việc quá hạn hay đến hạn trong 7 ngày tới.')
  from (select v.han, '- ' || case when v.han < public.zl_vn(now())::date then '{red}Quá hạn{/red} ' else '' end || to_char(v.han, 'DD/MM') || ': ' || public.zl_sach(v.tieu_de, 90) || ', ' || coalesce(nullif(public.zl_sach(m.ho_ten, 60), ''), 'chưa giao ai') d
    from public.cong_viec v left join public.thanh_vien m on m.id = v.phu_trach_id where v.trang_thai <> 'Xong' and v.han < public.zl_vn(now())::date + 7 order by v.han limit 10) x $$;
-- Vắng liên tiếp: cùng cách tính với trang Chuyên cần
create or replace function public.zl_vang() returns text language sql stable security definer set search_path = '' as $$
  with b as (select s.id, s.bat_dau from public.su_kien s where s.deleted_at is null and s.tinh_chuyen_can and s.bat_dau <= now() and exists (select 1 from public.diem_danh d where d.su_kien_id = s.id)),
  x as (select m.id, m.ho_ten, m.chi_hoi, b.bat_dau, d.trang_thai = 'co_mat' as co from public.thanh_vien m cross join b left join public.diem_danh d on d.su_kien_id = b.id and d.thanh_vien_id = m.id
    where m.trang_thai = 'Hoạt động' and m.deleted_at is null and d.trang_thai is distinct from 'vang_phep' and (d.id is not null or m.ngay_tham_gia is null or public.zl_vn(b.bat_dau)::date >= m.ngay_tham_gia)),
  v as (select x.id, x.ho_ten, x.chi_hoi, count(*) n from x where x.bat_dau > coalesce((select max(y.bat_dau) from x y where y.id = x.id and y.co), '-infinity') group by 1, 2, 3 having count(*) >= 3)
  select '🚶 **Vắng từ 3 buổi liên tiếp:**' || case when count(*) = 0 then ' không có ai.' else ' ' || count(*) || E' người\n' || string_agg('- ' || public.zl_sach(k.ho_ten, 60) || case when coalesce(k.chi_hoi, '') <> '' then ' (' || public.zl_sach(k.chi_hoi, 40) || ')' else '' end || ', ' || k.n || ' buổi', E'\n' order by k.n desc, k.ho_ten) filter (where k.r <= 8) || case when count(*) > 8 then E'\n- và ' || (count(*) - 8) || ' người nữa' else '' end end
  from (select v.*, row_number() over (order by n desc, ho_ten) r from v) k $$;

-- ---------- Xếp tin vào hàng đợi ----------
create or replace function public.zl_xep(p_khoa text, p_loai text, p_ten text, p_chu text, p_han interval default '12 hours', p_md boolean default true) returns void
language sql security definer set search_path = '' as $$
  insert into public.zalo_tin (khoa, loai, ten, noi_dung, het_han) values (p_khoa, p_loai, left(p_ten, 200), jsonb_strip_nulls(jsonb_build_object('text', left(p_chu, 2000), 'parse_mode', case when p_md then 'markdown' end)), now() + p_han) on conflict (khoa) do nothing $$;

-- Tên người được giao chuyển tin sang cộng đồng
create or replace function public.zl_nho(p uuid) returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select '**' || public.zl_sach(ho_ten, 60) || '**' from public.bcn where id = p and hoat_dong), 'một bạn') $$;
-- Kết quả một buổi: tổng, có mặt, vắng có phép, không phép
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

-- Nhắc liên kết Zalo trong một ngày: gửi hướng dẫn, gọi tên người chưa liên kết lúc 9, 12, 15, 21 giờ, đủ người thì dừng
alter table public.zalo add column if not exists lk_nhac date;

-- Tên các tài khoản đang hoạt động chưa liên kết
create or replace function public.zl_lk_chua(out n int, out ds text) language sql stable security definer set search_path = '' as $$
  select count(*)::int, string_agg('**@' || public.zl_sach(b.ho_ten, 60) || '**', ', ' order by b.ho_ten)
  from public.bcn b where b.hoat_dong and not exists (select 1 from public.zalo_nguoi n where n.bcn_id = b.id) $$;

create or replace function public.zl_lk_cach() returns text language sql stable security definer set search_path = '' as $$
  select E'1. Mở web, vào **Tài khoản**, bấm **Liên kết Zalo**: ' || (select web from public.zalo where id = 1) || E'#tai-khoan\n2. Trong nhóm này gõ **@**, chọn **' || coalesce((select public.zl_sach(ten_bot, 60) from public.zalo where id = 1), 'bot') || E'**, nhắn: **liên kết** kèm mã 6 số trên web\n3. Em báo đã liên kết là xong' $$;

-- Bắt đầu nhắc trong ngày hôm nay: tạo việc, gửi hướng dẫn ngay
create or replace function public.zl_lk_bat() returns text language plpgsql security definer set search_path = '' as $$
declare d date := public.zl_vn(now())::date; h int := extract(hour from public.zl_vn(now())); c record; v uuid; con text;
begin
  select * into c from public.zl_lk_chua();
  if c.n = 0 then return 'Mọi tài khoản đã liên kết Zalo.'; end if;
  update public.zalo set lk_nhac = d where id = 1;
  select id into v from public.cong_viec where tieu_de = 'Liên kết tài khoản Zalo với web' and trang_thai <> 'Xong' limit 1;
  if v is null then
    insert into public.cong_viec (tieu_de, mo_ta, han, uu_tien) values ('Liên kết tài khoản Zalo với web', 'Mỗi tài khoản Ban Chủ nhiệm liên kết Zalo một lần ở trang Tài khoản, để ghi việc xong, vắng có phép, đóng quỹ qua bot. Bot nhắc trong nhóm lúc 9, 12, 15, 21 giờ và tự chuyển sang Xong khi đủ người.', d, 'Gấp') returning id into v;
  end if;
  -- Việc này đã có lời nhắc riêng, không để nhắc việc 3 ngày gửi trùng
  insert into public.zalo_viec_nhac (viec_id, ngay) values (v, d) on conflict do nothing;
  select string_agg(x || 'h', ', ' order by x) into con from unnest(array[9, 12, 15, 21]) x where x > h;
  perform public.zl_xep('lk:' || d || ':bat', 'Nhắc liên kết', c.n || ' người', E'{big}**📲 LIÊN KẾT ZALO VỚI TÀI KHOẢN WEB**{/big}\nTừ nay ghi việc xong, vắng có phép, đóng quỹ ngay trong nhóm này bằng cách nhắn em. Mỗi người làm một lần:\n'
    || public.zl_lk_cach() || E'\n\nNhắn **@' || coalesce((select public.zl_sach(ten_bot, 40) from public.zalo where id = 1), 'bot') || E' lệnh** để xem cách ghi.\n\nChưa liên kết (' || c.n || '): ' || c.ds || coalesce(E'\nEm sẽ nhắc lại lúc ' || con || ' hôm nay.', ''), '10 hours');
  return 'Đã gửi hướng dẫn, ' || c.n || ' người chưa liên kết.';
end $$;

-- Gọi mỗi phút trong zl_soan
create or replace function public.zl_lk_nhac(p_luc timestamptz) returns void language plpgsql security definer set search_path = '' as $$
declare z public.zalo; v timestamp := public.zl_vn(p_luc); d date := v::date; h int := extract(hour from v); c record;
begin
  select * into z from public.zalo where id = 1;
  if z.lk_nhac is distinct from d then return; end if;
  select * into c from public.zl_lk_chua();
  if c.n = 0 then
    update public.zalo set lk_nhac = null where id = 1;
    update public.cong_viec set trang_thai = 'Xong' where tieu_de = 'Liên kết tài khoản Zalo với web' and trang_thai <> 'Xong';
    perform public.zl_xep('lk:' || d || ':du', 'Nhắc liên kết', 'Đủ người', '🎉 Cả Ban Chủ nhiệm đã liên kết Zalo. Cảm ơn mọi người! Nhắn **lệnh** để xem cách ghi qua em.');
    return;
  end if;
  if h in (9, 12, 15, 21) and not exists (select 1 from public.zalo_tin where khoa in ('lk:' || d || ':' || h, 'lk:' || d || ':bat') and tao > p_luc - interval '50 minutes') then
    perform public.zl_xep('lk:' || d || ':' || h, 'Nhắc liên kết', c.n || ' người', '⏰ **Còn ' || c.n || E' người chưa liên kết Zalo:** ' || c.ds || E'\n' || public.zl_lk_cach()
      || case when h = 21 then E'\nĐây là lần nhắc cuối hôm nay.' else '' end, '2 hours');
  end if;
  if h >= 22 then update public.zalo set lk_nhac = null where id = 1; end if;
end $$;

-- Nút trên web cho người được chỉnh bot
create or replace function public.zalo_lk_nhac() returns jsonb language plpgsql security definer set search_path = '' as $$
declare t text;
begin
  perform public.zalo_la_cn();
  t := public.zl_lk_bat(); perform public.zalo_ghi('Nhắc liên kết Zalo');
  return public.zalo_tt() || jsonb_build_object('bao', t);
end $$;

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
  -- Nhắc liên kết Zalo trong ngày đã bật
  perform public.zl_lk_nhac(p_luc);
  -- 4. Tổng kết sáng thứ Hai
  if z.bat_tuan and extract(dow from d) = 1 and h >= 8 and h < 12 and not exists (select 1 from public.zalo_tin where khoa = 'tuan:' || d) then
    perform public.zl_xep('tuan:' || d, 'Tổng kết tuần', to_char(d, 'DD/MM'), E'{big}**🗓 Tổng kết đầu tuần ' || to_char(d, 'DD/MM') || E'**{/big}\n' || public.zl_quy() || E'\n\n' || public.zl_lich(7) || E'\n\n' || public.zl_viec() || E'\n\n' || public.zl_don() || E'\n\n' || public.zl_sn(7) || E'\n\n' || public.zl_vang());
  end if;
end $$;

alter table public.don_dang_ky add column if not exists da_bao boolean not null default false;

-- Gửi các tin đang chờ, đúng thứ tự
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
create or replace function public.zl_nhip() returns int language plpgsql security definer set search_path = '' as $$
begin
  perform public.zl_soan(now());
  if extract(hour from now()) = 18 and extract(minute from now()) = 0 then
    delete from public.zalo_tin where tao < now() - interval '90 days'; delete from cron.job_run_details where end_time < now() - interval '2 days';
  end if;
  return public.zl_gui();
end $$;

-- ---------- Hỏi nhanh: Zalo gọi vào đây khi có người nhắc tên bot ----------
-- ---------- Số liệu để chèn vào câu trả lời ----------
-- Nối tên thành một dòng, dừng trước khi tin quá dài
create or replace function public.zl_ten(a text[], p_dai int default 1300) returns text language sql immutable set search_path = '' as $$
  select coalesce(string_agg(x.t, ', ' order by x.n) filter (where x.d <= p_dai) || case when count(*) filter (where x.d > p_dai) > 0 then ' và ' || count(*) filter (where x.d > p_dai) || ' người nữa' else '' end, 'không có ai')
  from (select public.zl_sach(u.t, 60) t, u.n, sum(length(public.zl_sach(u.t, 60)) + 2) over (order by u.n) d from unnest(a) with ordinality u(t, n)) x $$;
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
  select '⭐ **Ban Chủ nhiệm:**' || coalesce(string_agg(E'\n- ' || public.zl_sach(ho_ten, 60) || ': ' || case vai_tro when 'chu_nhiem' then 'Chủ nhiệm' when 'pho' then 'Phó Chủ nhiệm' else 'Ủy viên' end || case when vai_tro = 'chu_nhiem' or (select (q.quyen ->> 'quy')::boolean from public.vai_tro_quyen q where q.id = bcn.vai_tro) then ', quản lý quỹ' else '' end, '' order by array_position(array['chu_nhiem','pho','uy_vien'], vai_tro), ho_ten), ' chưa có ai.')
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
-- ---------- Chuyển quỹ giữa các quý ----------
alter table public.giao_dich add column if not exists dot_thu_id uuid references public.dot_thu(id) on delete set null;
create table if not exists public.chuyen_quy (
  id uuid primary key default gen_random_uuid(), tu_dot uuid not null references public.dot_thu(id) on delete restrict, den_dot uuid not null references public.dot_thu(id) on delete restrict,
  so_tien bigint not null constraint chuyen_quy_so_tien_check check (so_tien > 0 or chi_tiet is not null), ngay date not null default current_date, ghi_chu text, nguoi_ghi text, chi_tiet jsonb, deleted_at timestamptz, created_at timestamptz not null default now(), check (tu_dot <> den_dot)
);
alter table public.chuyen_quy enable row level security;
revoke all on public.chuyen_quy from public, anon, authenticated; grant select on public.chuyen_quy to authenticated;
drop policy if exists xem on public.chuyen_quy; create policy xem on public.chuyen_quy for select to authenticated using ((select public.vai_tro_toi()) is not null);
-- Số còn lại của một quý: đóng quỹ + thu - chi + chuyển đến - chuyển đi. p null là các khoản chưa xếp quý
create or replace function public.quy_con(p uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(so_tien) from public.dong_quy where dot_thu_id = p), 0) + coalesce((select sum(case loai when 'Thu' then so_tien else -so_tien end) from public.giao_dich where deleted_at is null and dot_thu_id is not distinct from p), 0)
    + coalesce((select sum(so_tien) from public.chuyen_quy where deleted_at is null and chi_tiet is null and den_dot = p), 0) - coalesce((select sum(so_tien) from public.chuyen_quy where deleted_at is null and chi_tiet is null and tu_dot = p), 0))::bigint $$;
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
-- Chuyển cả quý: người đóng và thu chi về hẳn quý nhận, quý cũ trống. chi_tiet giữ dấu vết để hủy được
alter table public.chuyen_quy add column if not exists chi_tiet jsonb;
alter table public.chuyen_quy drop constraint if exists chuyen_quy_so_tien_check;
alter table public.chuyen_quy add constraint chuyen_quy_so_tien_check check (so_tien > 0 or chi_tiet is not null);
create or replace function public.quy_gop_lam(p_tu uuid, p_den uuid, p_ngay date, p_ghi_chu text, p_khep boolean, p_email text) returns uuid language plpgsql security definer set search_path = '' as $$
declare t text; s text; v_con bigint; dong jsonb; gd jsonb; c_tu jsonb; c_den jsonb; c_xoa jsonb; v_id uuid;
begin
  if p_tu = p_den then raise exception 'Chọn hai quý khác nhau'; end if;
  perform 1 from public.dot_thu where id in (p_tu, p_den) order by id for update;
  select ten into t from public.dot_thu where id = p_tu; select ten into s from public.dot_thu where id = p_den; if t is null or s is null then raise exception 'Không tìm thấy quý'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('tv', q.thanh_vien_id, 'id', q.id, 'so_tien', q.so_tien, 'hinh_thuc', q.hinh_thuc, 'ngay', q.ngay, 'cu', c.hinh_thuc)), '[]') into dong from public.dong_quy q left join public.dong_quy c on c.dot_thu_id = p_den and c.thanh_vien_id = q.thanh_vien_id where q.dot_thu_id = p_tu;
  select coalesce(jsonb_agg(id), '[]') into gd from public.giao_dich where dot_thu_id = p_tu;
  select coalesce(jsonb_agg(id), '[]') into c_xoa from public.chuyen_quy where deleted_at is null and chi_tiet is null and ((tu_dot = p_tu and den_dot = p_den) or (tu_dot = p_den and den_dot = p_tu));
  select coalesce(jsonb_agg(id) filter (where tu_dot = p_tu), '[]'), coalesce(jsonb_agg(id) filter (where den_dot = p_tu), '[]') into c_tu, c_den from public.chuyen_quy where deleted_at is null and chi_tiet is null and not c_xoa ? id::text and p_tu in (tu_dot, den_dot);
  if dong = '[]' and gd = '[]' and c_tu = '[]' and c_den = '[]' and c_xoa = '[]' then raise exception '% không có gì để chuyển', t; end if;
  update public.chuyen_quy set deleted_at = now() where c_xoa ? id::text;
  v_con := public.quy_con(p_tu);
  perform set_config('icc.im', '1', true);
  -- Quý nhận đã có khoản của người đó thì cộng thêm, chưa có thì chuyển nguyên khoản
  update public.dong_quy c set so_tien = c.so_tien + q.so_tien, hinh_thuc = case when c.hinh_thuc = 'Miễn' and q.so_tien > 0 then q.hinh_thuc else c.hinh_thuc end from public.dong_quy q where q.dot_thu_id = p_tu and c.dot_thu_id = p_den and c.thanh_vien_id = q.thanh_vien_id;
  delete from public.dong_quy q using public.dong_quy c where q.dot_thu_id = p_tu and c.dot_thu_id = p_den and c.thanh_vien_id = q.thanh_vien_id;
  update public.dong_quy set dot_thu_id = p_den where dot_thu_id = p_tu;
  update public.giao_dich set dot_thu_id = p_den where dot_thu_id = p_tu;
  update public.chuyen_quy set tu_dot = p_den where c_tu ? id::text; update public.chuyen_quy set den_dot = p_den where c_den ? id::text;
  perform set_config('icc.im', '', true);
  insert into public.chuyen_quy (tu_dot, den_dot, so_tien, ngay, ghi_chu, nguoi_ghi, chi_tiet) values (p_tu, p_den, v_con, coalesce(p_ngay, public.zl_vn(now())::date), left(btrim(p_ghi_chu), 300), p_email, jsonb_build_object('dong', dong, 'gd', gd, 'c_tu', c_tu, 'c_den', c_den, 'c_xoa', c_xoa)) returning id into v_id;
  if p_khep then update public.dot_thu set ket_thuc = true where id = p_tu and not ket_thuc; end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) values (p_email, 'Thêm', 'chuyen_quy', 'Toàn bộ ' || t || ' sang ' || s || ': ' || jsonb_array_length(dong) || ' người đóng, ' || jsonb_array_length(gd) || ' khoản thu chi, còn ' || public.zl_tien(v_con));
  return v_id;
end $$;
create or replace function public.quy_gop(p_tu uuid, p_den uuid, p_ngay date, p_ghi_chu text, p_khep boolean default false) returns uuid language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.duoc_quan_ly_quy(), false) then raise exception 'Bạn chưa được giao quản lý quỹ'; end if;
  return public.quy_gop_lam(p_tu, p_den, p_ngay, p_ghi_chu, p_khep, lower(auth.jwt() ->> 'email'));
end $$;
create or replace function public.quy_huy_chuyen(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare r public.chuyen_quy; x jsonb; c public.dong_quy; n bigint;
begin
  if not coalesce(public.duoc_quan_ly_quy(), false) then raise exception 'Bạn chưa được giao quản lý quỹ'; end if;
  select * into r from public.chuyen_quy where id = p_id; perform 1 from public.dot_thu where id in (r.tu_dot, r.den_dot) order by id for update;
  update public.chuyen_quy set deleted_at = now() where id = p_id and deleted_at is null returning * into r; if r.id is null then raise exception 'Lần chuyển này đã được hủy'; end if;
  if r.chi_tiet is not null then
    if exists (select 1 from public.chuyen_quy k where k.deleted_at is null and k.chi_tiet is not null and k.created_at > r.created_at and k.tu_dot = r.den_dot) then raise exception 'Quý nhận đã được chuyển tiếp. Hủy lần chuyển sau trước.'; end if;
    perform set_config('icc.im', '1', true);
    for x in select * from jsonb_array_elements(r.chi_tiet -> 'dong') loop
      n := (x ->> 'so_tien')::bigint;
      select * into c from public.dong_quy where dot_thu_id = r.den_dot and (thanh_vien_id = (x ->> 'tv')::uuid or (x ->> 'tv' is null and id = (x ->> 'id')::uuid));
      if c.id is null or c.so_tien < n then raise exception 'Khoản đóng của % ở quý nhận đã bị sửa hoặc chuyển đi nên không hủy tự động được', coalesce((select ho_ten from public.thanh_vien where id = (x ->> 'tv')::uuid), 'thành viên đã xóa'); end if;
      if x ->> 'cu' is null and c.so_tien = n and not exists (select 1 from public.dong_quy where dot_thu_id = r.tu_dot and thanh_vien_id = c.thanh_vien_id) then update public.dong_quy set dot_thu_id = r.tu_dot where id = c.id;
      else
        if x ->> 'cu' is null and c.so_tien = n then delete from public.dong_quy where id = c.id;
        else update public.dong_quy set so_tien = so_tien - n, hinh_thuc = case when x ->> 'cu' = 'Miễn' and so_tien = n then 'Miễn' else hinh_thuc end where id = c.id; end if;
        insert into public.dong_quy as d (dot_thu_id, thanh_vien_id, so_tien, hinh_thuc, ngay) values (r.tu_dot, (x ->> 'tv')::uuid, n, x ->> 'hinh_thuc', (x ->> 'ngay')::date) on conflict (dot_thu_id, thanh_vien_id) do update set so_tien = d.so_tien + excluded.so_tien;
      end if;
    end loop;
    update public.giao_dich set dot_thu_id = r.tu_dot where r.chi_tiet -> 'gd' ? id::text and dot_thu_id = r.den_dot;
    update public.chuyen_quy set tu_dot = r.tu_dot where r.chi_tiet -> 'c_tu' ? id::text and tu_dot = r.den_dot; update public.chuyen_quy set den_dot = r.tu_dot where r.chi_tiet -> 'c_den' ? id::text and den_dot = r.den_dot;
    update public.chuyen_quy set deleted_at = null where r.chi_tiet -> 'c_xoa' ? id::text;
    perform set_config('icc.im', '', true);
  end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) select lower(auth.jwt() ->> 'email'), 'Xóa', 'chuyen_quy', a.ten || ' sang ' || b.ten || ': ' || public.zl_tien(r.so_tien) from public.dot_thu a, public.dot_thu b where a.id = r.tu_dot and b.id = r.den_dot;
end $$;
-- Chuyển khoản đóng của một người sang quý khác. Tổng quỹ không đổi
create or replace function public.quy_doi_dong(p_id uuid, p_den uuid, p_tien bigint) returns void language plpgsql security definer set search_path = '' as $$
declare q public.dong_quy; c public.dong_quy; t text; s text; a text;
begin
  if not coalesce(public.duoc_quan_ly_quy(), false) then raise exception 'Bạn chưa được giao quản lý quỹ'; end if;
  select * into q from public.dong_quy where id = p_id; if q.id is null then raise exception 'Khoản đóng này không còn. Tải lại trang rồi thử lại.'; end if;
  perform 1 from public.dot_thu where id in (q.dot_thu_id, p_den) order by id for update;
  select * into q from public.dong_quy where id = p_id for update; if q.id is null then raise exception 'Khoản đóng này không còn. Tải lại trang rồi thử lại.'; end if;
  if q.dot_thu_id = p_den then raise exception 'Chọn quý khác với quý đang đóng'; end if;
  select ten into t from public.dot_thu where id = q.dot_thu_id; select ten into s from public.dot_thu where id = p_den; if s is null then raise exception 'Không tìm thấy quý'; end if;
  select ho_ten into a from public.thanh_vien where id = q.thanh_vien_id;
  if coalesce(p_tien, 0) <= 0 then raise exception 'Số tiền phải lớn hơn 0'; end if;
  if p_tien > q.so_tien then raise exception '% chỉ đóng % ở %', a, public.zl_tien(q.so_tien), t; end if;
  if p_tien > public.quy_con(q.dot_thu_id) then raise exception '% chỉ còn %, không đủ để chuyển khoản này', t, public.zl_tien(public.quy_con(q.dot_thu_id)); end if;
  select * into c from public.dong_quy where dot_thu_id = p_den and thanh_vien_id = q.thanh_vien_id for update;
  if c.hinh_thuc = 'Miễn' then raise exception '% đang được miễn đóng %', a, s; end if;
  if c.id is null and p_tien = q.so_tien then update public.dong_quy set dot_thu_id = p_den where id = q.id;
  else
    if c.id is null then insert into public.dong_quy (dot_thu_id, thanh_vien_id, so_tien, hinh_thuc, ngay) values (p_den, q.thanh_vien_id, p_tien, q.hinh_thuc, q.ngay);
    else update public.dong_quy set so_tien = so_tien + p_tien where id = c.id; end if;
    if p_tien = q.so_tien then delete from public.dong_quy where id = q.id; else update public.dong_quy set so_tien = so_tien - p_tien where id = q.id; end if;
  end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) values (lower(auth.jwt() ->> 'email'), 'Sửa', 'dong_quy', left('Chuyển ' || public.zl_tien(p_tien) || ' của ' || coalesce(a, '') || ' từ ' || t || ' sang ' || s, 300));
end $$;
create or replace function public.quy_xep(p_den uuid) returns int language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if not coalesce(public.duoc_quan_ly_quy(), false) then raise exception 'Bạn chưa được giao quản lý quỹ'; end if;
  update public.giao_dich set dot_thu_id = p_den where dot_thu_id is null and deleted_at is null and exists (select 1 from public.dot_thu where id = p_den); get diagnostics n = row_count; return n;
end $$;
create or replace function public.zl_quy_dot() returns text language sql stable security definer set search_path = '' as $$
  select '💰 **Quỹ từng quý:**' || coalesce(string_agg(E'\n- ' || public.zl_sach(d.ten, 50) || ': còn ' || public.zl_tien(public.quy_con(d.id)), '' order by d.han_nop nulls last, d.ten), '') || case when public.quy_con(null) <> 0 then E'\n- Chưa xếp quý: ' || public.zl_tien(public.quy_con(null)) else '' end || E'\n**Tổng: ' || public.zl_tien(coalesce(sum(public.quy_con(d.id)), 0) + public.quy_con(null)) || '**' from public.dot_thu d $$;

-- Một cửa: tên số liệu thành nội dung. q là phần chữ sau từ khóa, dùng khi tra người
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

-- Danh sách câu hỏi nhanh, Chủ nhiệm sửa được trên web. Trong câu trả lời, {quỹ} {lịch} {đơn} {việc} {sinh nhật} {vắng} {web} được thay bằng số liệu lúc hỏi
create table if not exists public.zalo_hoi (
  id uuid primary key default gen_random_uuid(), tu_khoa text not null, mo_ta text not null default '', tra_loi text not null,
  bat boolean not null default true, thu_tu int not null default 100
);
alter table public.zalo_hoi enable row level security;
revoke all on public.zalo_hoi from public, anon, authenticated;
insert into public.zalo_hoi (tu_khoa, mo_ta, tra_loi, thu_tu) select * from (values
  ('quỹ, đóng quỹ, thu quỹ, tiền', 'số dư và số người chưa đóng', '{quỹ}', 1), ('lịch, sự kiện, buổi, sinh hoạt', 'các buổi 14 ngày tới, hoặc một ngày: lịch 24/12', '{lịch}', 2),
  ('đơn, đăng ký', 'đơn đăng ký chờ duyệt', '{đơn}', 3), ('việc, công việc, hạn', 'việc quá hạn và sắp đến hạn', '{việc}', 4),
  ('sinh nhật, sn', '14 ngày tới', '{sinh nhật}', 5), ('vắng nhiều, vắng liên tiếp', 'người vắng từ 3 buổi liên tiếp', '{vắng}', 6),
  ('điểm danh', 'buổi gần nhất, thêm ngày để xem buổi khác: điểm danh 20/12', '{điểm danh}', 7), ('có mặt', 'ai có mặt buổi gần nhất', '{có mặt}', 8), ('vắng mặt, ai vắng, vắng', 'ai vắng buổi gần nhất, có phép và không phép', '{vắng mặt}', 9),
  ('có phép, vắng có phép', 'ai vắng có phép', '{có phép}', 10), ('không phép, vắng không phép', 'ai vắng không phép', '{không phép}', 11), ('chưa điểm danh', 'ai chưa được điểm danh', '{chưa điểm danh}', 12),
  ('chuyên cần, tỷ lệ', 'tỷ lệ có mặt các buổi', '{chuyên cần}', 13), ('thành viên, số thành viên', 'tổng số, theo ban, theo khoa', '{thành viên}', 14), ('các ban, danh sách ban, trưởng ban', 'số người và trưởng ban', '{các ban}', 15),
  ('ban chủ nhiệm, bcn', 'danh sách và chức vụ', '{ban chủ nhiệm}', 16), ('tìm, tra cứu', 'nhắn kèm tên để xem một người', '{tìm}', 17), ('chưa đóng, chưa đóng quỹ, nợ quỹ', 'ai chưa đóng quỹ', '{chưa đóng quỹ}', 18),
  ('thu chi, chi tiêu', 'thu chi tháng này và các khoản gần nhất', '{thu chi}', 19), ('buổi tới, buổi sau, buổi tiếp theo', 'giờ, địa điểm, nội dung buổi kế tiếp', '{buổi tới}', 20), ('việc chưa xong, tất cả việc', 'mọi việc còn mở', '{việc chưa xong}', 21),
  ('link đăng ký, mở đăng ký, tuyển thành viên', 'đang mở hay đóng, đường dẫn', '{đăng ký}', 22), ('sinh nhật hôm nay', 'ai sinh nhật hôm nay', '{sinh nhật hôm nay}', 23), ('sinh nhật tháng, sinh nhật tháng này', 'cả tháng này', '{sinh nhật tháng}', 24),
  ('tổng kết, báo cáo', 'mọi số chính trong một tin', '{tổng kết}', 25), ('quỹ từng quý, quỹ các quý', 'mỗi quý còn bao nhiêu', '{quỹ từng quý}', 26)) v
  where not exists (select 1 from public.zalo_hoi);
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
-- Có người báo đã chuyển tin sang cộng đồng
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

-- ---------- Hàm cho web ----------
-- Tin thuộc về thành viên nào, đọc từ khóa của tin
create or replace function public.zl_tv(k text) returns uuid language sql immutable set search_path = '' as $$
  select substring(k from '^(?:tay:|dg:|sn:[0-9-]{10}:)([0-9a-f]{8}-[0-9a-f-]{27})')::uuid $$;
create or replace function public.zalo_tt() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return (select jsonb_build_object('co_bot', z.token is not null, 'ten_bot', z.ten_bot, 'co_nhom', z.nhom_id is not null, 'nhom_ten', z.nhom_ten,
    'bat', z.bat, 'bat_don', z.bat_don, 'bat_sk', z.bat_sk, 'bat_tuan', z.bat_tuan, 'bat_hoi', z.bat_hoi, 'bat_viec', z.bat_viec, 'bat_chot', z.bat_chot, 'bat_ghi', z.bat_ghi, 'bat_canh', z.bat_canh, 'bat_thang', z.bat_thang, 'quy_min', z.quy_min, 'lk_nhac', z.lk_nhac = public.zl_vn(now())::date, 'lien_ket', coalesce((select jsonb_agg(jsonb_build_object('ho_ten', b.ho_ten, 'zalo', n.ten) order by b.ho_ten) from public.zalo_nguoi n join public.bcn b on b.id = n.bcn_id and b.hoat_dong), '[]'), 'nguoi_sn', z.nguoi_sn, 'nguoi_sk', z.nguoi_sk, 'gio', z.gio, 'mau', z.mau, 'dang_cho', z.ma_cho is not null and z.ma_han > now(),
    'thang_nay', (select count(*) from public.zalo_tin where xong and luc >= (date_trunc('month', public.zl_vn(now())) at time zone 'Asia/Ho_Chi_Minh')),
    'gan_day', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'loai', g.loai, 'ten', g.ten, 'luc', coalesce(g.luc, g.tao), 'xong', g.xong, 'loi', g.loi, 'cho', not g.xong and g.lan < 4 and g.het_han > now(), 'tv', public.zl_tv(g.khoa), 'nam', extract(year from public.zl_vn(g.tao))) order by g.id desc) from (select * from public.zalo_tin where loai <> 'Hỏi đáp' and not huy order by id desc limit 8) g), '[]'))
    from public.zalo z where z.id = 1);
end $$;
create or replace function public.zalo_luu_bot(p_token text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; t text := btrim(coalesce(p_token, ''));
begin
  perform public.zalo_la_cn();
  r := public.zalo_goi(t, 'getMe');
  if not coalesce((r ->> 'ok')::boolean, false) then raise exception '%', public.zalo_loi(r); end if;
  update public.zalo set token = t, ten_bot = left(coalesce(r #>> '{result,display_name}', r #>> '{result,account_name}', 'Bot Zalo'), 80), nhom_id = null, nhom_ten = null, bat_hoi = false where id = 1;
  perform public.zalo_ghi('Kết nối bot Zalo');
  return public.zalo_tt();
end $$;
-- Bật nhận tin: đăng ký địa chỉ để Zalo gọi vào zalo_nhan, có khóa riêng ở tiêu đề
create or replace function public.zalo_nghe(p_goc text, p_khoa text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare z public.zalo; r jsonb;
begin
  perform public.zalo_la_cn();
  if p_goc !~ '^https://[a-z0-9]{20}\.supabase\.co$' or p_khoa !~ '^sb_publishable_[A-Za-z0-9_-]{10,100}$' then raise exception 'Địa chỉ chưa hợp lệ'; end if;
  select * into z from public.zalo where id = 1; if z.token is null then raise exception 'Chưa kết nối bot'; end if;
  r := public.zalo_goi(z.token, 'setWebhook', jsonb_build_object('url', p_goc || '/rest/v1/rpc/zalo_nhan?apikey=' || p_khoa, 'secret_token', z.khoa_hoi));
  if not coalesce((r ->> 'ok')::boolean, false) then raise exception '%', public.zalo_loi(r); end if;
  update public.zalo set bat_hoi = true where id = 1;
  return public.zalo_tt() || jsonb_build_object('kiem', r #> '{result,verification}');
end $$;
create or replace function public.zalo_tim_nhom(p_ma text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.zalo_la_cn();
  if coalesce(p_ma, '') !~ '^[0-9]{6}$' then raise exception 'Mã xác nhận chưa đúng'; end if;
  update public.zalo set ma_cho = p_ma, ma_han = now() + interval '5 minutes' where id = 1;
  return public.zalo_tt();
end $$;
drop function if exists public.zalo_luu(boolean, int, text);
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
create or replace function public.zalo_thu() returns text language plpgsql security definer set search_path = '' as $$
declare z public.zalo; r jsonb;
begin
  perform public.zalo_la_cn();
  select * into z from public.zalo where id = 1;
  if z.token is null or z.nhom_id is null then raise exception 'Chưa kết nối bot và nhóm'; end if;
  r := public.zalo_goi(z.token, 'sendMessage', jsonb_build_object('chat_id', z.nhom_id, 'text', E'**[Tin thử]** Bot đang hoạt động.\n\n' || public.zl_lich(14) || E'\n\n' || public.zl_sn(7), 'parse_mode', 'markdown'));
  if not coalesce((r ->> 'ok')::boolean, false) then raise exception '%', public.zalo_loi(r); end if;
  return 'ok';
end $$;
create or replace function public.thiep_luu(p_tv uuid, p_nam int, p_anh text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if p_anh !~ '^https://[a-z0-9]{20}\.supabase\.co/storage/v1/object/public/thiep/[0-9a-f-]{36}\.jpg$' or p_nam not between 2026 and 2100 then raise exception 'Ảnh chưa hợp lệ'; end if;
  insert into public.thiep_sn (thanh_vien_id, nam, anh, ten) select m.id, p_nam, p_anh, m.ho_ten from public.thanh_vien m where m.id = p_tv
    on conflict (thanh_vien_id, nam) do update set anh = excluded.anh, ten = excluded.ten;
end $$;
-- Ai bấm trước thì ghi tên người đó; bot báo lại trong nhóm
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
  if tot then update public.zalo_tin set huy = true where not xong and khoa like 'sn:%' and public.zl_tv(khoa) = p_tv; end if;
  insert into public.zalo_tin (khoa, loai, ten, noi_dung, het_han, luc, xong, lan, loi) values ('tay:' || p_tv || ':' || extract(epoch from clock_timestamp()), 'Thiệp gửi tay', t, '{}', now(), now(), tot, 4, case when tot then null else public.zalo_loi(r) end);
  return case when tot then 'ok' else public.zalo_loi(r) end;
end $$;

-- ---------- Gửi lại và hủy một tin trong mục Tin gần đây ----------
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
-- Hủy: tin đang chờ thì không gửi nữa; tin về sinh nhật thì đưa người đó về trạng thái chờ gửi. Tin đã nằm trong Zalo thì không rút lại được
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

-- Gửi lại kết quả điểm danh của một buổi sau khi sửa danh sách
create or replace function public.sk_gui_kq(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  if not exists (select 1 from public.zalo where id = 1 and token is not null and nhom_id is not null) then raise exception 'Bot chưa kết nối nhóm. Vào Cài đặt, mục Bot Zalo.'; end if;
  if exists (select 1 from public.zalo_tin where khoa like 'kq:' || p_id || ':%' and tao > now() - interval '2 minutes') then raise exception 'Vừa gửi rồi. Chờ 2 phút nếu muốn gửi lại.'; end if;
  perform public.zl_xep('kq:' || p_id || ':' || extract(epoch from clock_timestamp()), 'Kết quả buổi', s.ten, public.zl_kq(s.id)) from public.su_kien s where s.id = p_id and s.deleted_at is null;
  if not found then raise exception 'Không tìm thấy buổi này'; end if;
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
    if (select count(*) from public.zalo_hoi) >= 80 then raise exception 'Tối đa 80 câu hỏi'; end if;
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

do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and (p.proname like 'zl\_%' or p.proname like 'zalo\_%' or p.proname like 'thiep\_%' or p.proname like 'quy\_%' or p.proname in ('gui_sinh_nhat', 'sk_gui_kq')) loop
    execute 'revoke all on function ' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['zalo_tt()','zalo_luu_bot(text)','zalo_nghe(text,text)','zalo_tim_nhom(text)','zalo_luu(jsonb)','zalo_thu()','thiep_luu(uuid,int,text)','thiep_gui(uuid,int)','thiep_ve_nhom(uuid,int)','zalo_tin_lai(bigint)','zalo_tin_huy(bigint)','zalo_hoi_ds()','zalo_hoi_luu(jsonb)','zalo_hoi_xoa(uuid)','zalo_hoi_thu(text)','thiep_cho(uuid,int)','sk_gui_kq(uuid)','quy_chuyen(uuid,uuid,bigint,date,text,boolean)','quy_huy_chuyen(uuid)','quy_gop(uuid,uuid,date,text,boolean)','quy_xep(uuid)','quy_doi_dong(uuid,uuid,bigint)','zalo_lk_tt()','zalo_lk_ma()','zalo_lk_bo()','zalo_lk_nhac()'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  grant execute on function public.zalo_nhan(json) to anon;
end $$;
drop function if exists public.gui_sinh_nhat(timestamptz);
do $$ begin perform cron.unschedule(jobid) from cron.job where jobname in ('sinh-nhat-zalo', 'zalo-nhip'); end $$;
select cron.schedule('zalo-nhip', '* * * * *', 'select public.zl_nhip()');
notify pgrst, 'reload schema';
