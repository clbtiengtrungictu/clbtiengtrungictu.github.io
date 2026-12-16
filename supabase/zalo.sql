-- Chúc mừng sinh nhật tự động vào nhóm Zalo qua Zalo Bot chính thức (bot.zaloplatforms.com)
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
create table if not exists public.zalo_gui (
  ngay date primary key, ten text not null, luc timestamptz not null default now(),
  xong boolean not null default false, lan int not null default 0, loi text
);
alter table public.zalo enable row level security;
alter table public.zalo_gui enable row level security;
revoke all on public.zalo, public.zalo_gui from public, anon, authenticated;

-- Gọi Zalo. Lỗi mạng trả về dạng {ok:false}, không lộ địa chỉ có chứa mã bot
create or replace function public.zalo_goi(p_token text, p_ham text, p jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v text;
begin
  if p_token !~ '^[0-9]{5,30}:[A-Za-z0-9_-]{10,200}$' then return '{"ok":false,"description":"Mã bot chưa đúng dạng"}'; end if;
  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '6500');
  select r.content into v from extensions.http_post('https://bot-api.zaloplatforms.com/bot' || p_token || '/' || p_ham, p::text, 'application/json') r;
  return v::jsonb;
exception when others then return '{"ok":false,"error_code":0,"description":"Zalo chưa phản hồi"}';
end $$;

create or replace function public.zalo_loi(r jsonb) returns text language sql immutable set search_path = '' as $$
  select case r ->> 'error_code' when '401' then 'Mã bot sai hoặc đã bị đổi. Kết nối lại bot.'
    when '422' then 'Bot không còn trong nhóm. Thêm bot vào nhóm rồi kết nối lại nhóm.'
    when '429' then 'Bot đã hết lượt gửi của tháng này.'
    else 'Zalo báo: ' || left(coalesce(r ->> 'description', 'không rõ lỗi'), 150) end
$$;

create or replace function public.zalo_la_cn() returns void language plpgsql set search_path = '' as $$
begin if public.vai_tro_toi() is distinct from 'chu_nhiem' then raise exception 'Chỉ Chủ nhiệm được chỉnh phần này'; end if; end $$;
create or replace function public.zalo_ghi(p text) returns void language sql security definer set search_path = '' as $$
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong) values (lower(auth.jwt() ->> 'email'), 'Sửa', 'cai_dat', p) $$;

create or replace function public.zalo_tt() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.vai_tro_toi() is null then raise exception 'Không có quyền'; end if;
  return (select jsonb_build_object('co_bot', z.token is not null, 'ten_bot', z.ten_bot, 'co_nhom', z.nhom_id is not null, 'nhom_ten', z.nhom_ten,
    'bat', z.bat, 'gio', z.gio, 'mau', z.mau,
    'gan_day', coalesce((select jsonb_agg(to_jsonb(g) order by g.ngay desc) from (select * from public.zalo_gui order by ngay desc limit 5) g), '[]'))
    from public.zalo z where z.id = 1);
end $$;

create or replace function public.zalo_luu_bot(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb; t text := btrim(coalesce(p_token, ''));
begin
  perform public.zalo_la_cn();
  r := public.zalo_goi(t, 'getMe');
  if not coalesce((r ->> 'ok')::boolean, false) then raise exception '%', public.zalo_loi(r); end if;
  update public.zalo set token = t, ten_bot = left(coalesce(r #>> '{result,display_name}', r #>> '{result,account_name}', r #>> '{result,name}', 'Bot Zalo'), 80), nhom_id = null, nhom_ten = null, bat = false where id = 1;
  perform public.zalo_ghi('Kết nối bot Zalo');
  return public.zalo_tt() || jsonb_build_object('vao_nhom', r #> '{result,can_join_groups}');
end $$;

-- Tìm nhóm: người trong nhóm nhắc tên bot kèm mã xác nhận đang hiện trên web
create or replace function public.zalo_tim_nhom(p_ma text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb; m jsonb; t text;
begin
  perform public.zalo_la_cn();
  if coalesce(p_ma, '') !~ '^[0-9]{6}$' then raise exception 'Mã xác nhận chưa đúng'; end if;
  select token into t from public.zalo where id = 1;
  if t is null then raise exception 'Chưa kết nối bot'; end if;
  r := public.zalo_goi(t, 'getUpdates', '{"timeout":"4"}');
  for m in select x.v -> 'message' from jsonb_array_elements(case jsonb_typeof(r -> 'result') when 'array' then r -> 'result' when 'object' then jsonb_build_array(r -> 'result') else '[]' end) x(v) loop
    if position(p_ma in coalesce(m ->> 'text', '')) > 0 then
      if m #>> '{chat,chat_type}' = 'PRIVATE' then return '{"rieng":true}'; end if;
      update public.zalo set nhom_id = m #>> '{chat,id}', nhom_ten = left(coalesce(m #>> '{chat,name}', m #>> '{chat,title}', 'Nhóm do ' || coalesce(m #>> '{from,display_name}', m #>> '{from,name}') || ' kết nối', 'Nhóm Zalo'), 100) where id = 1;
      perform public.zalo_ghi('Kết nối nhóm Zalo');
      return public.zalo_tt();
    end if;
  end loop;
  -- Hết giờ chờ mà chưa có tin là bình thường; mã bot sai thì báo ngay
  if r ->> 'error_code' = '401' then raise exception '%', public.zalo_loi(r); end if;
  return '{}';
end $$;

create or replace function public.zalo_luu(p_bat boolean, p_gio int, p_mau text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform public.zalo_la_cn();
  if p_gio not between 6 and 21 then raise exception 'Giờ gửi từ 6 đến 21'; end if;
  if length(btrim(coalesce(p_mau, ''))) not between 10 and 1000 or position('{ten}' in p_mau) = 0 then raise exception 'Lời chúc dài 10 đến 1000 ký tự và phải có {ten}'; end if;
  if p_bat and exists (select 1 from public.zalo where id = 1 and nhom_id is null) then raise exception 'Kết nối bot và nhóm trước khi bật'; end if;
  update public.zalo set bat = p_bat, gio = p_gio, mau = btrim(p_mau) where id = 1;
  perform public.zalo_ghi(case when p_bat then 'Bật chúc sinh nhật Zalo' else 'Tắt chúc sinh nhật Zalo' end);
  return public.zalo_tt();
end $$;

create or replace function public.zalo_thu() returns text
language plpgsql security definer set search_path = '' as $$
declare z public.zalo; r jsonb;
begin
  perform public.zalo_la_cn();
  select * into z from public.zalo where id = 1;
  if z.token is null or z.nhom_id is null then raise exception 'Chưa kết nối bot và nhóm'; end if;
  r := public.zalo_goi(z.token, 'sendMessage', jsonb_build_object('chat_id', z.nhom_id, 'text', E'[Tin thử]\n' || replace(z.mau, '{ten}', 'Nguyễn Văn A (lớp mẫu)')));
  if not coalesce((r ->> 'ok')::boolean, false) then raise exception '%', public.zalo_loi(r); end if;
  return 'ok';
end $$;

-- Bộ hẹn giờ gọi mỗi giờ; mỗi ngày gửi đúng một tin, hỏng thì giờ sau thử lại, tối đa 3 lần
create or replace function public.gui_sinh_nhat(p_luc timestamptz default now()) returns text
language plpgsql security definer set search_path = '' as $$
declare z public.zalo; r jsonb; v timestamp := p_luc at time zone 'Asia/Ho_Chi_Minh'; d date := v::date; ds text[]; t text; g public.zalo_gui; tot boolean;
begin
  select * into z from public.zalo where id = 1 for update;
  if not z.bat or z.token is null or z.nhom_id is null then return 'tắt'; end if;
  if extract(hour from v) < z.gio or extract(hour from v) > 22 then return 'chưa đến giờ'; end if;
  select * into g from public.zalo_gui where ngay = d;
  if g.xong or g.lan >= 3 then return 'đã xử lý'; end if;
  -- Sinh 29/2 thì năm thường chúc vào 28/2
  select array_agg(m.ho_ten || case when coalesce(m.chi_hoi, '') <> '' then ' (' || m.chi_hoi || ')' else '' end order by m.ho_ten) into ds
    from public.thanh_vien m where m.trang_thai = 'Hoạt động' and m.deleted_at is null and m.ngay_sinh is not null
      and (to_char(m.ngay_sinh, 'MMDD') = to_char(d, 'MMDD') or (to_char(m.ngay_sinh, 'MMDD') = '0229' and to_char(d, 'MMDD') = '0228' and to_char(d + 1, 'MMDD') = '0301'));
  if ds is null then return 'không có ai'; end if;
  t := case when cardinality(ds) = 1 then ds[1] else array_to_string(ds[1:cardinality(ds) - 1], ', ') || ' và ' || ds[cardinality(ds)] end;
  r := public.zalo_goi(z.token, 'sendMessage', jsonb_build_object('chat_id', z.nhom_id, 'text', left(replace(z.mau, '{ten}', t), 2000)));
  tot := coalesce((r ->> 'ok')::boolean, false);
  insert into public.zalo_gui (ngay, ten, xong, lan, loi) values (d, t, tot, 1, case when tot then null else public.zalo_loi(r) end)
    on conflict (ngay) do update set ten = excluded.ten, luc = now(), xong = excluded.xong, lan = public.zalo_gui.lan + 1, loi = excluded.loi;
  return case when tot then 'đã gửi' else 'lỗi' end;
end $$;

do $$ declare f text; begin
  foreach f in array array['zalo_goi(text,text,jsonb)','zalo_loi(jsonb)','zalo_la_cn()','zalo_ghi(text)','zalo_tt()','zalo_luu_bot(text)','zalo_tim_nhom(text)','zalo_luu(boolean,int,text)','zalo_thu()','gui_sinh_nhat(timestamptz)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['zalo_tt()','zalo_luu_bot(text)','zalo_tim_nhom(text)','zalo_luu(boolean,int,text)','zalo_thu()'] loop
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end $$;
select cron.schedule('sinh-nhat-zalo', '2 * * * *', 'select public.gui_sinh_nhat()');
notify pgrst, 'reload schema';
