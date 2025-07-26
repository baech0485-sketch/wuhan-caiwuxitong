import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import Link from 'next/link';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: '呈尚策划 财务收支记账系统',
  description: '基于Next.js和MongoDB的财务管理应用',
  keywords: ['财务', '记账', '收支', 'MongoDB', 'Next.js'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        <div className="min-h-screen bg-gray-50">
          {/* 导航栏 */}
          <nav className="bg-white shadow-md border-b border-gray-200/60 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between h-16">
                <div className="flex items-center">
                  <Link href="/" className="flex items-center space-x-3 text-gray-800 hover:text-gray-600 transition-all duration-300 group">
                    <div className="w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center group-hover:bg-gray-200 transition-all duration-300 shadow-sm">
                      <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                      </svg>
                    </div>
                    <span className="text-xl font-bold bg-gradient-to-r from-gray-700 to-gray-900 bg-clip-text text-transparent">呈尚策划 财务收支记账系统</span>
                  </Link>
                </div>
                <div className="flex items-center space-x-6">
                  {/* 导航菜单 */}
                  <div className="hidden md:flex items-center space-x-1">
                    <Link
                      href="/dashboard"
                      className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 group"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      <span>仪表盘</span>
                    </Link>
                    <Link
                      href="/records"
                      className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 group"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <span>收支记录</span>
                    </Link>
                    <Link
                      href="/analytics"
                      className="flex items-center space-x-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 group"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      <span>数据分析</span>
                    </Link>
                  </div>
                  <div className="flex items-center space-x-3">
                    <span className="px-3 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded-full border border-gray-200 shadow-sm">
                      v{process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </nav>

          {/* 主要内容区域 */}
          <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
            {children}
          </main>

          {/* 页脚 */}
          <footer className="bg-white border-t mt-auto">
            <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
              <p className="text-center text-sm text-gray-500">
                © 2025 呈尚策划 财务收支记账系统
              </p>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}