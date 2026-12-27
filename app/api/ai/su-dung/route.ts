import { NextResponse } from 'next/server';
import { HAN_MUC_NGAY, nhatKyGanDay, soLuotHomNay } from '@/lib/ai/usage';
import { canQuanTri } from '@/lib/rag/cong-quan-tri';

export async function GET() {
  const cong = await canQuanTri();
  if (!cong.duocPhep) return cong.chan;

  const [homNay, nhatKy] = await Promise.all([soLuotHomNay(), nhatKyGanDay(7)]);
  return NextResponse.json({ homNay, hanMuc: HAN_MUC_NGAY, nhatKy });
}
