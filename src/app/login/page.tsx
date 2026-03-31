'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, Loader2, AlertCircle, Shield } from 'lucide-react';

export default function LoginPage() {
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  // 如果已经登录，跳转到仪表盘（仅在页面初始化时检查）
  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [loading]); // 只依赖 loading，避免登录过程中的重复跳转

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!accessCode.trim()) {
      setError('请输入访问码');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const success = await login(accessCode);

      if (success) {
        // 登录成功，立即跳转到仪表盘
        router.push('/dashboard');
      } else {
        setError('访问码错误，请重新输入');
        setAccessCode(''); // 清空输入框
      }
    } catch (error) {
      console.error('登录过程中发生错误:', error);
      setError('登录过程中发生错误，请重试');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAccessCode(e.target.value);
    if (error) {
      setError(null); // 清除错误提示
    }
  };

  // 处理键盘事件
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isSubmitting && accessCode.trim()) {
      handleSubmit(e as any);
    }
  };

  // 如果正在检查认证状态，显示加载
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <span className="text-lg text-gray-600 font-medium">系统初始化中...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col items-center justify-center py-8 px-4 sm:py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-lg space-y-6 sm:space-y-8 animate-in fade-in-0 slide-in-from-bottom-4 duration-700">


        {/* 登录卡片 - 使用与主页面一致的Card设计 */}
        <Card className="shadow-xl border-0 bg-white/90 backdrop-blur-sm hover:shadow-2xl transition-all duration-300">
          <CardHeader className="text-center pb-6 pt-8">
            <div className="flex items-center justify-center w-16 h-16 mx-auto bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl mb-6 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
              <Lock className="w-8 h-8 text-white" />
            </div>
            <CardTitle className="text-xl font-semibold text-gray-900 mb-2">
              呈尚策划 武汉分公司 身份验证
            </CardTitle>
            <p className="text-sm text-gray-600">
              为保护财务数据安全，请验证您的身份
            </p>
          </CardHeader>

          <CardContent className="px-8 pb-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 错误提示 */}
              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                  <div className="flex-shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{error}</p>
                  </div>
                </div>
              )}

              {/* 访问码输入框 */}
              <div className="space-y-3">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="w-5 h-5 text-gray-400" />
                  </div>
                  <input
                    id="accessCode"
                    type="password"
                    value={accessCode}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    placeholder="请输入系统访问码"
                    className="w-full pl-12 pr-4 py-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-white text-gray-900 placeholder-gray-500 text-lg shadow-sm hover:border-gray-400"
                    disabled={isSubmitting}
                    autoComplete="current-password"
                    autoFocus
                  />
                </div>
              </div>

              {/* 登录按钮 */}
              <Button
                type="submit"
                disabled={isSubmitting || !accessCode.trim()}
                className="w-full h-14 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold rounded-xl transition-all duration-200 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {isSubmitting ? (
                  <div className="flex items-center justify-center">
                    <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                    <span className="text-lg">验证中...</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    <Shield className="w-5 h-5 mr-3" />
                    <span className="text-lg">进入系统</span>
                  </div>
                )}
              </Button>

              {/* 安全提示 */}
              <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    <Shield className="w-4 h-4 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-blue-800 font-semibold">安全提示</p>
                    <p className="text-xs text-blue-700 mt-1 leading-relaxed">
                      系统采用访问码认证机制，确保您的财务数据安全。请妥善保管访问码，不要与他人分享。
                    </p>
                  </div>
                </div>
              </div>

              {/* 功能特性提示 */}
              <div className="mt-4 grid grid-cols-2 gap-3 text-center">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 mx-auto mb-2 bg-green-100 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <p className="text-xs text-gray-600 font-medium">数据安全</p>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg">
                  <div className="w-8 h-8 mx-auto mb-2 bg-blue-100 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <p className="text-xs text-gray-600 font-medium">高效管理</p>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* 版权信息 */}
        <div className="text-center space-y-3 pt-4">
          <div className="flex items-center justify-center space-x-2">
            <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
            <p className="text-sm text-gray-500 font-medium">© 2025 呈尚策划 武汉分公司 财务收支记账系统</p>
            <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
          </div>
          <div className="flex items-center justify-center space-x-4 text-xs text-gray-400">
            <span className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-green-400 rounded-full"></div>
              <span>专业</span>
            </span>
            <span className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
              <span>安全</span>
            </span>
            <span className="flex items-center space-x-1">
              <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
              <span>可靠</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
