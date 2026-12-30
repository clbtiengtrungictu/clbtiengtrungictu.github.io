// Nhận ra các CLB thuộc từng màn chào chung. Dùng chung cho màn LED và trang quản trị để hai bên luôn đếm giống nhau.
(function () {
  const bo = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
  const laCLB = t => /\b(clb|cau lac bo|club)\b/.test(t);
  // Lục Đại Gia Tộc: 6 CLB tiếng Trung theo đúng thứ tự xếp logo; ICTU là chủ nhà, luôn có mặt
  const LUC_DAI = [
    { ma: 'ICHI', khop: /quoc te|ichi/ },
    { ma: 'TUEBA', khop: /kinh te|tueba/ },
    { ma: 'ICTU', chuNha: true },
    { ma: 'TNUS', khop: /khoa hoc|tnus/ },
    { ma: 'SFL', khop: /ngoai ngu|sfl|3c/ },
    { ma: 'TNUT', khop: /ky thuat cong nghiep|tnut|\bhj\b/ },
  ];
  function lucDai(ds) {
    return LUC_DAI.map(c => c.chuNha ? { ma: c.ma, chuNha: true, i: -1 } : { ma: c.ma, i: ds.findIndex(k => {
      const t = bo([k.ten, k.don_vi, k.ten_chay].join(' '));
      return laCLB(t) && /tieng trung|han ngu|chinese/.test(t) && c.khop.test(t);
    }) });
  }
  // Đại gia đình các CLB ICTU: tên có "CLB", đơn vị là Trường ĐH CNTT&TT / ICTU (CLB Tiếng Trung chủ nhà không nằm trong danh sách khách)
  function daiGiaDinh(ds) {
    const r = [];
    ds.forEach((k, i) => { if (laCLB(bo(k.ten)) && /cntt|ictu|cong nghe thong tin/.test(bo([k.don_vi, k.ten_chay].join(' ')))) r.push({ ma: k.ten, i }); });
    return r;
  }
  // Khách là người: Giảng viên, Cựu thành viên, hoặc tên bắt đầu bằng Ông/Bà/Anh/Chị/Thầy/Cô/Đồng chí/TS./ThS....
  window.CK_LA_NGUOI = k => ['Giảng viên', 'Cựu thành viên'].includes(k.nhom) || /^\s*(ông|bà|anh|chị|thầy|cô|ts|ths|pgs|gs|ncs|bs|đồng chí|đ\/c|đc)(\.|:|\s)/i.test(k.ten || '');
  window.CK_DOAN = { lucDai, daiGiaDinh };
})();
