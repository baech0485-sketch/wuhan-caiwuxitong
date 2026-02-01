import 'server-only';

import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session';

// 统一的服务端鉴权（用于API Route）
export async function requireAuth(request: NextRequest): Promise<NextResponse | null> {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const { ok } = await verifySessionToken(token);

  if (ok) return null;

  const response = NextResponse.json(
    {
      success: false,
      error: '未登录或登录已过期'
    },
    { status: 401 }
  );
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

