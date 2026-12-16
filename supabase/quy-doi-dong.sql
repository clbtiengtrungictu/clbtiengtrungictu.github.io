begin;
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
revoke all on function public.quy_doi_dong(uuid, uuid, bigint) from public, anon;
grant execute on function public.quy_doi_dong(uuid, uuid, bigint) to authenticated;
notify pgrst, 'reload schema';
commit;
