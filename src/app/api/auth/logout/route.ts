import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/lib/types';
import { SESSION_COOKIE_NAME } from '@/lib/session';

// POST - 登出（清除会话Cookie）
export async function POST(request: NextRequest) {
  const response = NextResponse.json(
    {
      success: true,
      message: '已退出登录'
    } as ApiResponse<null>,
    { status: 200 }
  );

  response.cookies.set({
    name: SESSION_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

