'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FinanceStats, ApiResponse, TransactionDisplay } from '@/lib/types';
import { RefreshCw, TrendingUp, TrendingDown, DollarSign, Activity, Users, Clock, Filter } from 'lucide-react';
import { formatAmount } from '@/utils/format';
import MonthlyTrendChart from '@/components/charts/MonthlyTrendChart';
import FinancePieChart from '@/components/charts/FinancePieChart';
import RegistrantStatsCard from '@/components/charts/RegistrantStatsCard';
import MonthSelector from '@/components/MonthSelector';

export default function DashboardPage() {
  const [stats, setStats] = useState<FinanceStats | null>(null);
  const [recentTransactions, setRecentTransactions] = useState<TransactionDisplay[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [availableMonths, setAvailableMonths] = useState<string[]>([]);
  const [showMonthSelector, setShowMonthSelector] = useState(false);

  // 获取统计数据
  const fetchStats = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (selectedMonth) {
        params.append('selectedMonth', selectedMonth);
      } else {
        params.append('months', '12');
      }

      const response = await fetch(`/api/stats?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`请求失败: ${response.status}`);
      }
      const data: ApiResponse<FinanceStats> = await response.json();
      if (data.success && data.data) {
        setStats(data.data);
      } else {
        throw new Error(data.error || '获取统计数据失败');
      }
    } catch (error) {
      console.error('获取统计数据失败:', error);
      setError(error instanceof Error ? error.message : '未知错误');
    }
  }, [selectedMonth]);

  // 获取最近交易记录
  const fetchRecentTransactions = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: '1',
        limit: '5',
        sortBy: 'date',
        sortOrder: 'desc'
      });

      // 如果选择了特定月份，添加日期筛选
      if (selectedMonth) {
        const [year, month] = selectedMonth.split('-');
        const startDate = `${year}-${month}-01`;
        const endDate = `${year}-${month}-31`;
        params.append('startDate', startDate);
        params.append('endDate', endDate);
      }

      const response = await fetch(`/api/transactions?${params.toString()}`);
      if (!response.ok) {
        throw new Error(`请求失败: ${response.status}`);
      }
      const data: ApiResponse<any> = await response.json();
      if (data.success && data.data) {
        setRecentTransactions(data.data.data);
      }
    } catch (error) {
      console.error('获取最近交易记录失败:', error);
    }
  }, [selectedMonth]);

  // 获取可用月份列表
  const fetchAvailableMonths = useCallback(async () => {
    try {
      const response = await fetch('/api/stats?months=24');
      if (!response.ok) return;

      const data: ApiResponse<FinanceStats> = await response.json();
      if (data.success && data.data?.monthlyStats) {
        const months = data.data.monthlyStats
          .filter(stat => stat.count > 0)
          .map(stat => stat.month);
        setAvailableMonths(months);
      }
    } catch (error) {
      console.error('获取可用月份失败:', error);
    }
  }, []);

  // 处理月份选择
  const handleMonthChange = useCallback((month: string | null) => {
    setSelectedMonth(month);
  }, []);

  // 刷新数据
  const handleRefresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([fetchStats(), fetchRecentTransactions(), fetchAvailableMonths()]);
    } finally {
      setLoading(false);
    }
  }, [fetchStats, fetchRecentTransactions, fetchAvailableMonths]);

  // 初始化数据
  useEffect(() => {
    handleRefresh();
  }, [handleRefresh]);

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-6 h-6 animate-spin text-blue-500" />
          <span className="text-lg text-gray-600">加载仪表盘数据...</span>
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
          <h1 className="text-3xl font-bold text-gray-900">财务仪表盘</h1>
          <p className="text-gray-600 mt-1">
            {selectedMonth
              ? `${selectedMonth.replace('-', '年')}月的财务数据概览`
              : '实时查看财务数据概览和关键指标'
            }
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowMonthSelector(!showMonthSelector)}
            className="flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            {selectedMonth ? '月份筛选' : '筛选月份'}
          </Button>
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            刷新数据
          </Button>
        </div>
      </div>

      {/* 月份筛选器 */}
      {showMonthSelector && (
        <div className="mb-6">
          <MonthSelector
            selectedMonth={selectedMonth}
            onMonthChange={handleMonthChange}
            availableMonths={availableMonths}
          />
        </div>
      )}

      {/* 财务概览卡片 */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* 总收入 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总收入</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {formatAmount(stats.totalIncome)}
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedMonth
                  ? `${selectedMonth.replace('-', '年')}月收入`
                  : `来自 ${stats.monthlyStats?.filter(m => m.income > 0).length || 0} 个月的收入`
                }
              </p>
            </CardContent>
          </Card>

          {/* 总支出 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">总支出</CardTitle>
              <TrendingDown className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {formatAmount(stats.totalExpense)}
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedMonth
                  ? `${selectedMonth.replace('-', '年')}月支出`
                  : `来自 ${stats.monthlyStats?.filter(m => m.expense > 0).length || 0} 个月的支出`
                }
              </p>
            </CardContent>
          </Card>

          {/* 净余额 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">净余额</CardTitle>
              <DollarSign className={`h-4 w-4 ${stats.balance >= 0 ? 'text-green-600' : 'text-red-600'}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${stats.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatAmount(stats.balance)}
              </div>
              <p className="text-xs text-muted-foreground">
                {selectedMonth
                  ? `${selectedMonth.replace('-', '年')}月${stats.balance >= 0 ? '盈余' : '亏损'}`
                  : `${stats.balance >= 0 ? '盈余' : '亏损'} 状态`
                }
              </p>
            </CardContent>
          </Card>

          {/* 交易记录数 */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">交易记录</CardTitle>
              <Activity className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-blue-600">
                {stats.transactionCount}
              </div>
              <p className="text-xs text-muted-foreground">
                平均每笔 {formatAmount(stats.avgTransaction)}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 月度收支趋势图 */}
      {stats?.monthlyStats && stats.monthlyStats.length > 0 && !selectedMonth && (
        <Card>
          <CardHeader>
            <CardTitle>月度收支趋势</CardTitle>
            <CardDescription>
              过去12个月的收支变化趋势和交易数量统计
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MonthlyTrendChart data={stats.monthlyStats} />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 收支类型分布 */}
        {stats && (
          <Card>
            <CardHeader>
              <CardTitle>收支分布</CardTitle>
              <CardDescription>
                收入与支出的比例分析
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FinancePieChart 
                totalIncome={stats.totalIncome} 
                totalExpense={stats.totalExpense}
                height={280}
              />
            </CardContent>
          </Card>
        )}

        {/* 登记员统计 */}
        <RegistrantStatsCard />

        {/* 最近交易记录 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>{selectedMonth ? '月度交易' : '最近交易'}</CardTitle>
                <CardDescription>
                  {selectedMonth
                    ? `${selectedMonth.replace('-', '年')}月的交易记录`
                    : '最新的5条交易记录'
                  }
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" asChild>
                <a href="/records">查看全部</a>
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentTransactions.length > 0 ? (
              <div className="space-y-3">
                {recentTransactions.map((transaction) => (
                  <div key={transaction._id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className={`w-2 h-2 rounded-full ${
                        transaction.type === 'income' ? 'bg-green-500' : 'bg-red-500'
                      }`}></div>
                      <div>
                        <div className="font-medium text-sm">
                          {transaction.content.length > 20 
                            ? transaction.content.substring(0, 20) + '...' 
                            : transaction.content
                          }
                        </div>
                        <div className="text-xs text-gray-500">
                          {transaction.registrant} • {new Date(transaction.date).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                    <div className={`font-semibold ${
                      transaction.type === 'income' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.type === 'income' ? '+' : '-'}{formatAmount(transaction.amount)}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-gray-500">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <div className="text-sm">暂无最近交易记录</div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}