import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function OriginalHomePage() {
  return (
    <div className="space-y-6">
      {/* 欢迎信息 */}
      <div className="text-center py-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          欢迎使用财务收支记账系统
        </h2>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          基于Next.js和MongoDB构建的现代化财务管理应用，帮助您轻松管理收支记录、查看统计分析和生成财务报表。
        </p>
      </div>

      {/* 功能卡片网格 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">📊</span>
              仪表盘
            </CardTitle>
            <CardDescription>
              查看财务概览、统计图表和关键指标
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/dashboard">进入仪表盘</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">📝</span>
              收支记录
            </CardTitle>
            <CardDescription>
              查看、添加和管理所有收支明细记录
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full">
              <Link href="/records">管理记录</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">📈</span>
              数据分析
            </CardTitle>
            <CardDescription>
              深入分析收支趋势和操作历史统计
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full" variant="outline">
              <Link href="/analytics">查看分析</Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">🔧</span>
              API测试
            </CardTitle>
            <CardDescription>
              测试后端API接口功能和响应
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild className="w-full" variant="secondary">
              <Link href="/api-test">API测试</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 系统状态 */}
      <Card>
        <CardHeader>
          <CardTitle>系统信息</CardTitle>
          <CardDescription>
            当前系统运行状态和基本信息
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">126</div>
              <div className="text-sm text-green-800">总记录数</div>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">57.1%</div>
              <div className="text-sm text-blue-800">包含支付凭证</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">23.8%</div>
              <div className="text-sm text-purple-800">包含聊天记录</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 开发进度 */}
      <Card>
        <CardHeader>
          <CardTitle>开发进度</CardTitle>
          <CardDescription>
            当前项目开发状态和完成情况
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>整体进度</span>
                <span>95%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '95%' }}></div>
              </div>
            </div>
            <div className="text-sm text-gray-600">
              <p><strong>当前阶段:</strong> 第五阶段 - 测试与部署</p>
              <p><strong>下一步:</strong> 生产环境部署和上线</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
