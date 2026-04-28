import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse, CreateRegistrantInput, RegistrantListData } from '@/lib/types';
import { requireAuth } from '@/lib/server/auth';
import { createRegistrant, getRegistrantListData } from '@/lib/server/registrants';

export const dynamic = 'force-dynamic';

// GET - 获取所有登记员列表
export async function GET(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const result = await getRegistrantListData();

    const response = NextResponse.json({
      success: true,
      data: result,
      message: `成功获取 ${result.registrants.length} 个登记员统计`
    } as ApiResponse<RegistrantListData>);
    response.headers.set('Cache-Control', 'no-store');
    return response;

  } catch (error) {
    console.error('获取登记员列表失败:', error);
    return NextResponse.json({
      success: false,
      error: '获取登记员列表失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}

// POST - 独立新增登记员
export async function POST(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const body = (await request.json().catch(() => ({}))) as Partial<CreateRegistrantInput>;
    const name = (body.name || '').trim();

    if (!name) {
      return NextResponse.json({
        success: false,
        error: '登记员名称不能为空'
      } as ApiResponse<null>, { status: 400 });
    }

    const registrant = await createRegistrant({ name });
    const response = NextResponse.json({
      success: true,
      data: {
        name: registrant.name,
        createdAt: registrant.createdAt
      },
      message: '登记员已保存'
    } as ApiResponse<{ name: string; createdAt: Date }>);
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (error) {
    console.error('保存登记员失败:', error);
    return NextResponse.json({
      success: false,
      error: '保存登记员失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}
