-- Trang Tài khoản giữ được mã liên kết đang chờ khi trang vẽ lại
create or replace function public.zalo_lk_tt() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare b uuid := public.zl_toi();
begin
  if b is null then raise exception 'Không có quyền'; end if;
  return jsonb_build_object('lk', (select jsonb_build_object('ten', n.ten, 'luc', n.luc) from public.zalo_nguoi n where n.bcn_id = b),
    'ma', (select l.ma from public.zalo_lk l where l.bcn_id = b and l.han > now()),
    'ten_bot', (select ten_bot from public.zalo where id = 1), 'co_nhom', (select nhom_id is not null and bat_hoi from public.zalo where id = 1));
end $$;
