'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, Loader2, AlertCircle, Shield } from 'lucide-react';

export default function LoginPage() {
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, isAuthenticated, loading } = useAuth();
  const router = useRouter();

  // 如果已经登录，跳转到仪表盘
  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, loading, router]);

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
        // 登录成功，AuthProvider会自动更新状态
        // useEffect会处理跳转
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

  // 如果正在检查认证状态，显示加载
  if (loading) {
    return (
      <div className="fixed inset-0 w-screen h-screen bg-gray-50 flex items-center justify-center m-0 p-0">
        <div className="flex items-center space-x-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
          <span className="text-lg text-gray-600 font-medium">系统初始化中...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 w-screen h-screen bg-gray-50 flex flex-col items-center justify-center p-4 relative overflow-hidden m-0" style={{ margin: 0, padding: '1rem', minHeight: '100vh', height: '100vh' }}>
      {/* 系统标题 */}
      <div className="text-center mb-8 relative z-10">
        <div className="flex flex-col items-center space-y-4">
          {/* Logo区域 - 与导航栏保持一致的设计 */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center shadow-sm">
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-700 to-gray-900 bg-clip-text text-transparent">
              呈尚策划 财务收支记账系统
            </h1>
          </div>
        </div>
      </div>

      {/* 登录卡片 - 使用与主页面一致的设计风格 */}
      <Card className="w-full max-w-md shadow-md border border-gray-200 bg-white relative z-10">
        <CardHeader className="text-center space-y-3 pb-4">
          <div className="mx-auto w-12 h-12 bg-blue-50 rounded-lg flex items-center justify-center mb-2">
            <Lock className="w-6 h-6 text-blue-600" />
          </div>
          <CardTitle className="text-xl font-semibold text-gray-900">
            系统访问验证
          </CardTitle>
        </CardHeader>
        
        <CardContent className="px-6 pb-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 错误提示 */}
            {error && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* 访问码输入框 */}
            <div className="space-y-2">
              <label htmlFor="accessCode" className="block text-sm font-medium text-gray-700">
                访问码
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="accessCode"
                  type="password"
                  value={accessCode}
                  onChange={handleInputChange}
                  placeholder="请输入系统访问码"
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors bg-white"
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
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  验证中...
                </>
              ) : (
                <>
                  <Shield className="w-4 h-4 mr-2" />
                  进入系统
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 版权信息 */}
      <div className="mt-8 text-center text-sm text-gray-500 relative z-10">
        <p>© 2025 呈尚策划 财务收支记账系统</p>
      </div>
    </div>
  );
}