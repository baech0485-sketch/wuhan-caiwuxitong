'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ApiResponse } from '@/lib/types';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { formatAmount } from '@/utils/format';
import { RefreshCw, TrendingUp, Calendar, Users, Activity, BarChart3, Clock, Target } from 'lucide-react';

interface OperationHistory {
  date: string;
  totalTransactions: number;
  totalAmount: number;
  incomeCount: number;
  expenseCount: number;
  incomeAmount: number;
  expenseAmount: number;
  uniqueRegistrants: number;
  avgTransactionAmount: number;
}

interface OperationStats {
  dailyHistory: OperationHistory[];
  weeklyHistory: OperationHistory[];
  monthlyHistory: OperationHistory[];
  summary: {
    totalDays: number;
    totalTransactions: number;
    totalAmount: number;
    avgDailyTransactions: number;
    avgDailyAmount: number;
    mostActiveDay: string;
    mostActiveRegistrant: string;
  };
}

export default function OperationHistoryPage() {
  const [stats, setStats] = useState<OperationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [days, setDays] = useState(30);

  // 获取操作历史统计
  const fetchOperationHistory = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/operation-history?period=${period}&days=${days}`);
      if (!response.ok) {
        throw new Error(`请求失败: ${response.status}`);
      }
      
      const data: ApiResponse<OperationStats> = await response.json();
      if (data.success && data.data) {
        setStats(data.data);
      } else {
        throw new Error(data.error || '获取操作历史统计失败');
      }
    } catch (error) {
      console.error('获取操作历史统计失败:', error);
      setError(error instanceof Error ? error.message : '未知错误');
    } finally {
      setLoading(false);
    }
  }, [period, days]);

  // 刷新数据
  const handleRefresh = () => {
    fetchOperationHistory();
  };

  // 初始化数据
  useEffect(() => {
    fetchOperationHistory();
  }, [fetchOperationHistory]);

  // 获取当前显示的数据
  const getCurrentData = () => {
    if (!stats) return [];
    
    switch (period) {
      case 'weekly':
        return stats.weeklyHistory;
      case 'monthly':
        return stats.monthlyHistory;
      default:
        return stats.dailyHistory;
    }
  };

  const currentData = getCurrentData();

  // 自定义工具提示
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-md">
          <p className="font-medium mb-2">{`日期: ${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} style={{ color: entry.color }} className="text-sm">
              {`${entry.dataKey}: ${
                entry.dataKey.includes('Amount') || entry.dataKey === '总金额' ? 
                formatAmount(entry.value) : entry.value
              }`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-500" />
          <span className="text-lg text-gray-600">加载操作历史数据...</span>
        </div>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
        <div className="text-red-500 text-center">
          <div className="text-xl font-semibold mb-2">加载失败</div>
          <div className="text-sm">{error}</div>
        </div>
        <Button onClick={handleRefresh} variant="outline">
          <RefreshCw className="w-4 h-4 mr-2" />
          重试
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">操作历史统计</h1>
          <p className="text-gray-600 mt-1">
            查看系统操作活动的历史数据和趋势分析
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={days}
            onChange={(e) => setDays(parseInt(e.target.value))}
            className="p-2 border border-gray-300 rounded-md text-sm"
          >
            <option value={7}>最近7天</option>
            <option value={30}>最近30天</option>
            <option value={90}>最近90天</option>
            <option value={180}>最近180天</option>
          </select>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'daily' | 'weekly' | 'monthly')}
            className="p-2 border border-gray-300 rounded-md text-sm"
          >
            <option value="daily">按日统计</option>
            <option value="weekly">按周统计</option>
            <option value="monthly">按月统计</option>
          </select>
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            刷新
          </Button>
        </div>
      </div>

      {/* 汇总统计卡片 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* 总交易数 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总交易数</CardTitle>
              <Activity className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {stats.summary.totalTransactions}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.summary.totalDays} 天统计期间
              </p>
            </CardContent>
          </Card>

          {/* 总金额 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总金额</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatAmount(stats.summary.totalAmount)}
              </div>
              <p className="text-xs text-muted-foreground">
                涉及资金流动
              </p>
            </CardContent>
          </Card>

          {/* 日均交易数 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">日均交易数</CardTitle>
              <BarChart3 className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">
                {stats.summary.avgDailyTransactions.toFixed(1)}
              </div>
              <p className="text-xs text-muted-foreground">
                每日平均操作频次
              </p>
            </CardContent>
          </Card>

          {/* 日均金额 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">日均金额</CardTitle>
              <Target className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {formatAmount(stats.summary.avgDailyAmount)}
              </div>
              <p className="text-xs text-muted-foreground">
                每日平均资金流动
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 关键信息卡片 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-blue-600" />
                最活跃日期
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-4">
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {stats.summary.mostActiveDay || '暂无数据'}
                </div>
                <p className="text-sm text-gray-600">
                  该日期的交易活动最为频繁
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5 text-green-600" />
                最活跃登记员
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-4">
                <div className="text-3xl font-bold text-green-600 mb-2">
                  {stats.summary.mostActiveRegistrant || '暂无数据'}
                </div>
                <p className="text-sm text-gray-600">
                  处理交易记录最多的登记员
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 交易数量趋势图 */}
      {currentData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>交易数量趋势</CardTitle>
            <CardDescription>
              {period === 'daily' ? '每日' : period === 'weekly' ? '每周' : '每月'}交易数量变化趋势
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={currentData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  tickLine={{ stroke: '#e5e7eb' }}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  tickLine={{ stroke: '#e5e7eb' }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="totalTransactions" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                  name="总交易数"
                />
                <Line 
                  type="monotone" 
                  dataKey="incomeCount" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ fill: '#10b981', strokeWidth: 2, r: 3 }}
                  name="收入笔数"
                />
                <Line 
                  type="monotone" 
                  dataKey="expenseCount" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={{ fill: '#ef4444', strokeWidth: 2, r: 3 }}
                  name="支出笔数"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* 金额分布柱状图 */}
      {currentData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>金额分布分析</CardTitle>
            <CardDescription>
              收入与支出金额的分布对比
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={currentData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis 
                  dataKey="date" 
                  tick={{ fontSize: 12 }}
                  tickLine={{ stroke: '#e5e7eb' }}
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  tickLine={{ stroke: '#e5e7eb' }}
                  tickFormatter={(value) => `¥${(value / 1000).toFixed(0)}k`}
                />
                <Tooltip 
                  content={<CustomTooltip />}
                  cursor={{ fill: 'rgba(59, 130, 246, 0.1)' }}
                />
                <Legend />
                <Bar 
                  dataKey="incomeAmount" 
                  fill="#10b981" 
                  radius={[2, 2, 0, 0]}
                  name="收入金额"
                />
                <Bar 
                  dataKey="expenseAmount" 
                  fill="#ef4444" 
                  radius={[2, 2, 0, 0]}
                  name="支出金额"
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* 详细数据表格 */}
      {currentData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>详细数据</CardTitle>
            <CardDescription>
              完整的历史统计数据表格
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left p-3">日期</th>
                    <th className="text-right p-3">总交易数</th>
                    <th className="text-right p-3">总金额</th>
                    <th className="text-right p-3">收入笔数</th>
                    <th className="text-right p-3">支出笔数</th>
                    <th className="text-right p-3">平均金额</th>
                    <th className="text-right p-3">登记员数</th>
                  </tr>
                </thead>
                <tbody>
                  {currentData.map((item, index) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="p-3 font-medium">{item.date}</td>
                      <td className="p-3 text-right">{item.totalTransactions}</td>
                      <td className="p-3 text-right">{formatAmount(item.totalAmount)}</td>
                      <td className="p-3 text-right text-green-600">{item.incomeCount}</td>
                      <td className="p-3 text-right text-red-600">{item.expenseCount}</td>
                      <td className="p-3 text-right">{formatAmount(item.avgTransactionAmount)}</td>
                      <td className="p-3 text-right">{item.uniqueRegistrants}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}