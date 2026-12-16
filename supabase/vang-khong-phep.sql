-- Điểm danh thêm tình trạng vắng không phép
alter table public.diem_danh drop constraint if exists diem_danh_trang_thai_check;
alter table public.diem_danh add constraint diem_danh_trang_thai_check check (trang_thai in ('co_mat','vang_phep','vang'));
