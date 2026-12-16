begin;
create or replace function public.tg_nhat_ky() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  cu jsonb := '{}'; moi jsonb := '{}'; r jsonb; hd text; ct jsonb; ten text;
begin
  if current_setting('icc.im', true) = '1' then return null; end if; -- chuyển cả quý: chỉ ghi một dòng tổng
  if tg_op <> 'INSERT' then cu := to_jsonb(old) - 'updated_at'; end if;
  if tg_op <> 'DELETE' then moi := to_jsonb(new) - 'updated_at'; end if;
  if tg_op = 'UPDATE' and cu = moi then return null; end if;
  r := case when tg_op = 'DELETE' then cu else moi end;
  hd := case
    when tg_op = 'INSERT' then 'Thêm'
    when tg_op = 'DELETE' then 'Xóa hẳn'
    when cu ->> 'deleted_at' is null and moi ->> 'deleted_at' is not null then 'Xóa'
    when cu ->> 'deleted_at' is not null and moi ->> 'deleted_at' is null then 'Khôi phục'
    else 'Sửa' end;
  if hd = 'Sửa' then
    select jsonb_object_agg(k, jsonb_build_array(cu -> k, moi -> k)) into ct
      from jsonb_object_keys(moi) k where cu -> k is distinct from moi -> k;
  end if;
  ten := coalesce(r ->> 'ho_ten', r ->> 'ten', r ->> 'tieu_de', r ->> 'noi_dung', r ->> 'ten_clb');
  if r ? 'thanh_vien_id' then
    select t.ho_ten into ten from public.thanh_vien t where t.id = (r ->> 'thanh_vien_id')::uuid;
  end if;
  if r ? 'so_tien' then ten := coalesce(ten, 'Thành viên đã xóa') || ' - ' || (r ->> 'so_tien') || 'đ'; end if;
  insert into public.nhat_ky (email, hanh_dong, bang, doi_tuong, chi_tiet)
    values (lower(auth.jwt() ->> 'email'), hd, tg_table_name, ten, ct);
  return null;
end $$;
alter table public.chuyen_quy add column if not exists chi_tiet jsonb;
-- Số còn lại của một quý: đóng quỹ + thu - chi + chuyển đến - chuyển đi. p null là các khoản chưa xếp quý
create or replace function public.quy_con(p uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select (coalesce((select sum(so_tien) from public.dong_quy where dot_thu_id = p), 0) + coalesce((select sum(case loai when 'Thu' then so_tien else -so_tien end) from public.giao_dich where deleted_at is null and dot_thu_id is not distinct from p), 0)
    + coalesce((select sum(so_tien) from public.chuyen_quy where deleted_at is null and chi_tiet is null and den_dot = p), 0) - coalesce((select sum(so_tien) from public.chuyen_quy where deleted_at is null and chi_tiet is null and tu_dot = p), 0))::bigint $$;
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
revoke all on function public.quy_gop_lam(uuid, uuid, date, text, boolean, text) from public, anon, authenticated;
revoke all on function public.quy_gop(uuid, uuid, date, text, boolean) from public, anon;
grant execute on function public.quy_gop(uuid, uuid, date, text, boolean) to authenticated;
-- Lần chuyển cũ đã lấy hết tiền của một quý: đổi thành chuyển cả quý
do $$ declare r public.chuyen_quy; begin
  for r in select * from public.chuyen_quy where deleted_at is null and chi_tiet is null order by created_at loop
    if public.quy_con(r.tu_dot) = 0 then perform public.quy_gop_lam(r.tu_dot, r.den_dot, r.ngay, r.ghi_chu, false, r.nguoi_ghi); end if;
  end loop;
end $$;
notify pgrst, 'reload schema';
commit;
