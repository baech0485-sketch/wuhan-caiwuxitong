import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/session';

const PUBLIC_PATHS = ['/login'];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname);
}

function isAuthApiPath(pathname: string): boolean {
  return pathname.startsWith('/api/auth');
}

function isApiPath(pathname: string): boolean {
  return pathname.startsWith('/api');
}

// 全局鉴权：保护页面与API接口（除登录与auth接口外）
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 允许认证相关接口直通
  if (isAuthApiPath(pathname)) {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const { ok } = await verifySessionToken(token);

  // 已登录访问/login，直接跳转仪表盘
  if (pathname === '/login') {
    if (ok) {
      const url = request.nextUrl.clone();
      url.pathname = '/dashboard';
      url.search = '';
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // 其他公开路径（当前仅/login）
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // 未登录：API返回401；页面跳转登录页
  if (!ok) {
    if (isApiPath(pathname)) {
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

    const url = request.nextUrl.clone();
    url.pathname = '/login';
    url.searchParams.set('from', pathname);
    return NextResponse.redirect(url);
  }

  // 已登录：默认不允许缓存（避免含Cookie鉴权的响应被共享缓存）
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']
};

