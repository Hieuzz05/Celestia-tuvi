import { redirect } from 'next/navigation';

/*
 * Trang chọn chủ đề kiểu cũ đã thôi dùng (01/01/2027): hỏi lại ngày giờ sinh,
 * bài không lưu, và trùng việc với Luận giải chuyên sâu. Giữ đường dẫn để dấu
 * trang cũ vẫn tới đúng chủ đề.
 */
const CHU_DE_MOI: Record<string, string> = {
  'tong-quan': 'tinh-cach',
  'su-nghiep': 'su-nghiep',
  'tai-chinh': 'tien-bac',
  'tinh-duyen': 'tinh-duyen',
  'suc-khoe': 'suc-khoe',
  'gia-dao': 'gia-dinh',
  'van-han': 'van-han',
};

export default async function LuanGiaiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const vao = await searchParams;
  const ra = new URLSearchParams();
  for (const [khoa, giaTri] of Object.entries(vao)) {
    if (typeof giaTri === 'string') ra.set(khoa, giaTri);
  }
  if (!ra.get('ngay') || !ra.get('thang') || !ra.get('nam')) redirect('/la-so?tab=chuyen-sau');
  const chuDe = ra.get('chuDe');
  if (chuDe && CHU_DE_MOI[chuDe]) ra.set('chuDe', CHU_DE_MOI[chuDe]);
  redirect(`/luan-giai/sau?${ra.toString()}`);
}
