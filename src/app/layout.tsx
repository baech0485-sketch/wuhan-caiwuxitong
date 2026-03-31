'use client';

import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { usePathname } from 'next/navigation';
import { AuthProvider } from '@/components/auth/AuthProvider';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import Navigation from '@/components/Navigation';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

// 由于使用了'use client'，metadata需要在单独的组件中处理
// 或者我们可以使用动态方式设置

function LayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === '/login';

  // 登录页面使用独立的布局
  if (isLoginPage) {
    return (
      <>
        <ProtectedRoute>
          {children}
        </ProtectedRoute>
      </>
    );
  }

  // 其他页面使用标准布局
  return (
    <div className="min-h-screen bg-gray-50">
      {/* 导航栏 */}
      <Navigation />

      {/* 主要内容区域 */}
      <main>
        <ProtectedRoute>
          <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </ProtectedRoute>
      </main>

      {/* 页脚 */}
      <footer className="bg-white border-t mt-auto">
        <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
          <p className="text-center text-sm text-gray-500">
            © 2025 呈尚策划 武汉分公司 财务收支记账系统
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="h-full">
      <head>
        <title>呈尚策划 武汉分公司 财务收支记账系统</title>
        <meta name="description" content="基于Next.js和MongoDB的财务管理应用" />
        <meta name="keywords" content="财务,记账,收支,MongoDB,Next.js" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className={`${inter.className} h-full m-0 p-0`} style={{ margin: 0, padding: 0, height: '100vh' }}>
        <AuthProvider>
          <LayoutContent>
            {children}
          </LayoutContent>
        </AuthProvider>
      </body>
    </html>
  );
}
