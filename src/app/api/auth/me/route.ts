import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/lib/types';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session';

// GET - 获取当前登录状态（用于前端初始化）
export async function GET(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const { ok } = await verifySessionToken(token);

  const response = NextResponse.json(
    {
      success: true,
      data: {
        isAuthenticated: ok
      },
      message: ok ? '已登录' : '未登录'
    } as ApiResponse<{ isAuthenticated: boolean }>,
    { status: 200 }
  );

  response.headers.set('Cache-Control', 'no-store');
  return response;
}

