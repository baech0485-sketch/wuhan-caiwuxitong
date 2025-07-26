'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/components/auth/AuthProvider';
import { RefreshCw } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export default function ProtectedRoute({ 
  children, 
  redirectTo = '/login' 
}: ProtectedRouteProps) {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // 不需要保护的页面路径
  const publicPaths = ['/login'];
  const isPublicPath = publicPaths.includes(pathname);

  useEffect(() => {
    // 如果是公共页面，不需要检查认证状态
    if (isPublicPath) return;

    // 如果加载完成且未认证，跳转到登录页
    if (!loading && !isAuthenticated) {
      router.push(redirectTo);
    }
  }, [isAuthenticated, loading, router, pathname, redirectTo, isPublicPath]);

  // 显示加载状态（仅对受保护的页面）
  if (!isPublicPath && loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center space-x-3">
          <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
          <span className="text-lg text-gray-600 font-medium">系统初始化中...</span>
        </div>
      </div>
    );
  }

  // 如果是公共页面，直接渲染内容
  if (isPublicPath) {
    return <>{children}</>;
  }

  // 如果未认证，不渲染内容（等待跳转）
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-gray-500 mb-2">正在跳转到登录页面...</div>
          <RefreshCw className="w-6 h-6 animate-spin text-blue-500 mx-auto" />
        </div>
      </div>
    );
  }

  // 认证通过，渲染内容
  return <>{children}</>;
}