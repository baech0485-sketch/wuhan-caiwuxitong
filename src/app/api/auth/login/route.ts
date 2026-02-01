import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/lib/types';
import {
  constantTimeEqualString,
  createSessionToken,
  getLoginDelayMs,
  getSessionCookieOptions,
  SESSION_COOKIE_NAME
} from '@/lib/session';

interface LoginRequestBody {
  accessCode?: string;
}

// POST - 登录（服务端校验访问码，设置HttpOnly Cookie会话）
export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const expectedAccessCode = process.env.AUTH_ACCESS_CODE;
    if (!expectedAccessCode) {
      return NextResponse.json(
        {
          success: false,
          error: '服务端未配置AUTH_ACCESS_CODE，请在环境变量中设置访问码'
        } as ApiResponse<null>,
        { status: 500 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as LoginRequestBody;
    const accessCode = typeof body.accessCode === 'string' ? body.accessCode : '';

    if (!accessCode.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: '请输入访问码'
        } as ApiResponse<null>,
        { status: 400 }
      );
    }

    const isValid = constantTimeEqualString(accessCode, expectedAccessCode);

    const minDelay = await getLoginDelayMs(isValid);
    const elapsed = Date.now() - startTime;
    if (elapsed < minDelay) {
      await new Promise(resolve => setTimeout(resolve, minDelay - elapsed));
    }

    if (!isValid) {
      return NextResponse.json(
        {
          success: false,
          error: '访问码错误，请重新输入'
        } as ApiResponse<null>,
        { status: 401 }
      );
    }

    const token = await createSessionToken();
    const response = NextResponse.json(
      {
        success: true,
        message: '登录成功'
      } as ApiResponse<null>,
      { status: 200 }
    );

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      ...getSessionCookieOptions()
    });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (error) {
    console.error('登录接口异常:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : '登录失败'
      } as ApiResponse<null>,
      { status: 500 }
    );
  }
}

