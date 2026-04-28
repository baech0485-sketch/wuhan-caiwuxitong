'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { TransactionDisplay, PaginatedResponse, ApiResponse } from '@/lib/types';
import TransactionFilters from '@/components/TransactionFilters';
import TransactionItem from '@/components/TransactionItem';
import AddTransactionForm from '@/components/forms/AddTransactionForm';
import AdvancedDateFilter, { DateRange } from '@/components/AdvancedDateFilter';
import ExportControls from '@/components/ExportControls';
import OperationHistoryModal from '@/components/OperationHistoryModal';
import { Plus, Loader2, RefreshCw, AlertCircle, Calendar, Download, History, TrendingUp, TrendingDown, DollarSign, ImageIcon } from 'lucide-react';
import { formatAmount } from '@/utils/format';

interface FilterOptions {
  type: 'all' | 'income' | 'expense';
  registrant: string;
  startDate: string;
  endDate: string;
  searchContent: string;
  sortBy: 'date' | 'amount';
  sortOrder: 'desc' | 'asc';
}

interface RecordsStatistics {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export default function RecordsPage() {
  const [transactions, setTransactions] = useState<TransactionDisplay[]>([]);
  const [showImages, setShowImages] = useState(false);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statistics, setStatistics] = useState<RecordsStatistics>({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0
  });
  const [filters, setFilters] = useState<FilterOptions>({
    type: 'all',
    registrant: '',
    startDate: '',
    endDate: '',
    searchContent: '',
    sortBy: 'date',
    sortOrder: 'desc'
  });
  const [registrants, setRegistrants] = useState<string[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showAdvancedDateFilter, setShowAdvancedDateFilter] = useState(false);
  const [showExportControls, setShowExportControls] = useState(false);
  const [showOperationHistory, setShowOperationHistory] = useState(false);
  const [currentDateRange, setCurrentDateRange] = useState<DateRange>({
    startDate: '',
    endDate: '',
    label: '全部时间'
  });

  // 获取登记员列表
  const fetchRegistrants = useCallback(async () => {
    try {
      const response = await fetch('/api/registrants', {
        cache: 'no-store'
      });
      if (response.ok) {
        const data: ApiResponse<{ registrants: string[] }> = await response.json();
        if (data.success && data.data) {
          setRegistrants(data.data.registrants);
        }
      }
    } catch (error) {
      console.error('获取登记员列表失败:', error);
    }
  }, []);

  // 获取当前筛选条件下的统计数据
  const fetchStatistics = useCallback(async () => {
    try {
      const searchParams = new URLSearchParams();

      // 添加筛选参数
      if (filters.type !== 'all') {
        searchParams.append('type', filters.type);
      }
      if (filters.registrant) {
        searchParams.append('registrant', filters.registrant);
      }
      if (filters.startDate) {
        searchParams.append('startDate', filters.startDate);
      }
      if (filters.endDate) {
        searchParams.append('endDate', filters.endDate);
      }
      // 优先使用高级日期筛选
      if (currentDateRange.startDate && !filters.startDate) {
        searchParams.append('startDate', currentDateRange.startDate);
      }
      if (currentDateRange.endDate && !filters.endDate) {
        searchParams.append('endDate', currentDateRange.endDate);
      }
      if (filters.searchContent) {
        searchParams.append('content', filters.searchContent);
      }

      searchParams.append('summary', '1');

      const response = await fetch(`/api/stats?${searchParams}`);
      if (response.ok) {
        const data: ApiResponse<any> = await response.json();
        if (data.success && data.data) {
          const stats = data.data;
          setStatistics({
            totalIncome: stats.totalIncome || 0,
            totalExpense: stats.totalExpense || 0,
            balance: stats.balance || 0
          });
        }
      }
    } catch (error) {
      console.error('获取统计数据失败:', error);
    }
  }, [filters, currentDateRange]);

  // 获取交易记录
  const fetchTransactions = useCallback(async (page = 1, includeImages = false) => {
    setLoading(true);
    setError(null);

    try {
      const searchParams = new URLSearchParams({
        page: page.toString(),
        limit: pagination.limit.toString(),
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder
      });

      // 添加筛选参数
      if (filters.type !== 'all') {
        searchParams.append('type', filters.type);
      }
      if (filters.registrant) {
        searchParams.append('registrant', filters.registrant);
      }
      if (filters.startDate) {
        searchParams.append('startDate', filters.startDate);
      }
      if (filters.endDate) {
        searchParams.append('endDate', filters.endDate);
      }
      // 优先使用高级日期筛选
      if (currentDateRange.startDate && !filters.startDate) {
        searchParams.append('startDate', currentDateRange.startDate);
      }
      if (currentDateRange.endDate && !filters.endDate) {
        searchParams.append('endDate', currentDateRange.endDate);
      }
      if (filters.searchContent) {
        searchParams.append('content', filters.searchContent);
      }

      if (includeImages) {
        searchParams.append('includeImages', '1');
      }

      const response = await fetch(`/api/transactions?${searchParams}`);
      if (!response.ok) {
        throw new Error(`请求失败: ${response.status}`);
      }

      const data: ApiResponse<PaginatedResponse<TransactionDisplay>> = await response.json();
      
      if (data.success && data.data) {
        setTransactions(data.data.data);
        setPagination(data.data.pagination);
      } else {
        throw new Error(data.error || '获取数据失败');
      }
    } catch (error) {
      console.error('获取交易记录失败:', error);
      setError(error instanceof Error ? error.message : '未知错误');
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  }, [filters, pagination.limit, currentDateRange]);

  // 处理筛选条件变化
  const handleFiltersChange = useCallback((newFilters: FilterOptions) => {
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, page: 1 })); // 重置到第一页
  }, []);

  // 处理日期范围变化
  const handleDateRangeChange = (range: DateRange) => {
    setCurrentDateRange(range);
    setPagination(prev => ({ ...prev, page: 1 })); // 重置到第一页
  };

  // 获取日期范围统计数据
  const getDateRangeStatistics = useCallback(async (range: DateRange) => {
    try {
      const searchParams = new URLSearchParams({
        startDate: range.startDate,
        endDate: range.endDate
      });
      searchParams.append('summary', '1');
      
      const response = await fetch(`/api/stats?${searchParams}`);
      if (response.ok) {
        const data = await response.json();
        if (data.success && data.data) {
          const stats = data.data;
          const daysDiff = Math.ceil((new Date(range.endDate).getTime() - new Date(range.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
          
          return {
            totalRecords: stats.transactionCount || 0,
            totalIncome: stats.totalIncome || 0,
            totalExpense: stats.totalExpense || 0,
            averagePerDay: daysDiff > 0 ? ((stats.totalIncome + stats.totalExpense) / daysDiff) : 0
          };
        }
      }
    } catch (error) {
      console.error('获取日期统计数据失败:', error);
    }
    return null;
  }, []);

  // 处理页码变化
  const handlePageChange = (newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage }));
    fetchTransactions(newPage, showImages);
  };

  // 处理每页条数变化
  const handleLimitChange = (newLimit: number) => {
    setPagination(prev => ({ ...prev, limit: newLimit, page: 1 }));
  };

  // 刷新数据
  const handleRefresh = () => {
    fetchTransactions(pagination.page, showImages);
    fetchStatistics();
  };

  // 处理添加记录成功
  const handleAddSuccess = (newTransaction: TransactionDisplay) => {
    // 如果当前在第一页，将新记录添加到列表开头
    if (pagination.page === 1) {
      setTransactions(prev => [newTransaction, ...prev.slice(0, pagination.limit - 1)]);
      setPagination(prev => ({ ...prev, total: prev.total + 1 }));
    }
    // 刷新数据以确保准确性
    fetchTransactions(pagination.page, showImages);
    fetchStatistics();
  };

  // 处理删除记录
  const handleDeleteTransaction = async (transaction: TransactionDisplay) => {
    try {
      const response = await fetch(`/api/transactions?id=${transaction.id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const result = await response.json();

      if (result.success) {
        // 从列表中移除已删除的记录
        setTransactions(prev => prev.filter(t => t.id !== transaction.id));
        setPagination(prev => ({ ...prev, total: prev.total - 1 }));

        // 如果当前页没有记录了，且不是第一页，则跳转到上一页
        if (transactions.length === 1 && pagination.page > 1) {
          handlePageChange(pagination.page - 1);
        } else {
          // 刷新当前页数据
          fetchTransactions(pagination.page, showImages);
        }

        // 更新统计数据
        fetchStatistics();
      } else {
        throw new Error(result.message || '删除失败');
      }
    } catch (error) {
      console.error('删除交易记录失败:', error);
      alert('删除失败: ' + (error instanceof Error ? error.message : '未知错误'));
    }
  };

  // 初始化和筛选条件变化时重新获取数据
  useEffect(() => {
    fetchRegistrants();
  }, [fetchRegistrants]);

  useEffect(() => {
    fetchTransactions(1, showImages);
  }, [fetchTransactions]);

  // 当筛选条件或日期范围变化时，重新获取统计数据
  useEffect(() => {
    fetchStatistics();
  }, [fetchStatistics]);

  const handleToggleImages = () => {
    const next = !showImages;
    setShowImages(next);
    fetchTransactions(pagination.page, next);
  };

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">收支记录</h1>
          <p className="text-gray-600 mt-1">
            管理和查看所有收支明细记录
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setShowAdvancedDateFilter(!showAdvancedDateFilter)}
            className="flex items-center gap-2"
            disabled={loading}
          >
            <Calendar className="w-4 h-4" />
            {showAdvancedDateFilter ? '隐藏' : '高级'}日期筛选
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowExportControls(!showExportControls)}
            className="flex items-center gap-2"
            disabled={loading}
          >
            <Download className="w-4 h-4" />
            {showExportControls ? '隐藏' : '数据'}导出
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowOperationHistory(true)}
            className="flex items-center gap-2"
            disabled={loading}
          >
            <History className="w-4 h-4" />
            操作历史
          </Button>
          <Button
            variant="outline"
            onClick={handleToggleImages}
            className="flex items-center gap-2"
            disabled={loading}
          >
            <ImageIcon className="w-4 h-4" />
            {showImages ? '隐藏' : '显示'}图片
          </Button>
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            刷新
          </Button>
          <Button className="flex items-center gap-2" onClick={() => setShowAddForm(true)}>
            <Plus className="w-4 h-4" />
            添加记录
          </Button>
        </div>
      </div>

      {/* 筛选组件 */}
      <TransactionFilters
        onFiltersChange={handleFiltersChange}
        loading={loading}
        registrants={registrants}
      />

      {/* 高级日期筛选 */}
      {showAdvancedDateFilter && (
        <AdvancedDateFilter
          onDateRangeChange={handleDateRangeChange}
          currentRange={currentDateRange}
          disabled={loading}
          showStatistics={true}
          onStatisticsRequest={getDateRangeStatistics}
        />
      )}

      {/* 数据导出控件 */}
      {showExportControls && (
        <ExportControls
          currentPageData={transactions}
          currentFilters={filters}
          totalCount={pagination.total}
          disabled={loading}
        />
      )}

      {/* 数据概览 */}
      <Card>
        <CardHeader>
          <CardTitle>数据概览</CardTitle>
          <CardDescription>
            当前筛选条件下的财务统计
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* 财务统计 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center p-4 bg-green-50 rounded-lg border border-green-200">
              <TrendingUp className="w-8 h-8 text-green-600 mr-3" />
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {formatAmount(statistics.totalIncome)}
                </div>
                <div className="text-sm text-green-800">总收入</div>
              </div>
            </div>
            <div className="flex items-center p-4 bg-red-50 rounded-lg border border-red-200">
              <TrendingDown className="w-8 h-8 text-red-600 mr-3" />
              <div>
                <div className="text-2xl font-bold text-red-600">
                  {formatAmount(statistics.totalExpense)}
                </div>
                <div className="text-sm text-red-800">总支出</div>
              </div>
            </div>
            <div className="flex items-center p-4 bg-blue-50 rounded-lg border border-blue-200">
              <DollarSign className={`w-8 h-8 mr-3 ${statistics.balance >= 0 ? 'text-green-600' : 'text-red-600'}`} />
              <div>
                <div className={`text-2xl font-bold ${statistics.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatAmount(statistics.balance)}
                </div>
                <div className="text-sm text-blue-800">净余额</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 交易记录列表 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>交易记录列表</CardTitle>
              <CardDescription>
                第 {pagination.page} 页
                {pagination.total > 0 && ` (共 ${pagination.total} 条记录)`}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">每页显示:</span>
              <select
                value={pagination.limit}
                onChange={(e) => handleLimitChange(parseInt(e.target.value))}
                className="p-1 border border-gray-300 rounded text-sm"
                disabled={loading}
              >
                <option value={5}>5条</option>
                <option value={10}>10条</option>
                <option value={20}>20条</option>
                <option value={50}>50条</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg mb-4">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <div>
                <div className="font-medium text-red-800">加载失败</div>
                <div className="text-sm text-red-600">{error}</div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                className="ml-auto"
              >
                重试
              </Button>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
              <span className="ml-2 text-gray-600">加载中...</span>
            </div>
          )}

          {!loading && !error && transactions.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 text-lg mb-2">暂无数据</div>
              <div className="text-gray-500 text-sm">
                请尝试调整筛选条件或添加新的记录
              </div>
            </div>
          )}

          {!loading && !error && transactions.length > 0 && (
            <div className="space-y-4">
              {transactions.map((transaction) => (
                <TransactionItem
                  key={transaction._id}
                  transaction={transaction}
                  showImages={showImages}
                  onDelete={handleDeleteTransaction}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 分页组件 */}
      {!loading && !error && pagination.totalPages > 1 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                显示第 {(pagination.page - 1) * pagination.limit + 1} 到{' '}
                {Math.min(pagination.page * pagination.limit, pagination.total)} 条，
                共 {pagination.total} 条记录
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page - 1)}
                  disabled={!pagination.hasPrev || loading}
                >
                  上一页
                </Button>
                
                {/* 页码显示 */}
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                    let pageNum;
                    if (pagination.totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (pagination.page <= 3) {
                      pageNum = i + 1;
                    } else if (pagination.page >= pagination.totalPages - 2) {
                      pageNum = pagination.totalPages - 4 + i;
                    } else {
                      pageNum = pagination.page - 2 + i;
                    }
                    
                    return (
                      <Button
                        key={pageNum}
                        variant={pageNum === pagination.page ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePageChange(pageNum)}
                        disabled={loading}
                        className="w-8 h-8 p-0"
                      >
                        {pageNum}
                      </Button>
                    );
                  })}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(pagination.page + 1)}
                  disabled={!pagination.hasNext || loading}
                >
                  下一页
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 添加记录表单弹窗 */}
      {showAddForm && (
        <AddTransactionForm
          onClose={() => setShowAddForm(false)}
          onSuccess={handleAddSuccess}
          registrants={registrants}
        />
      )}

      {/* 操作历史记录弹窗 */}
      <OperationHistoryModal
        isOpen={showOperationHistory}
        onClose={() => setShowOperationHistory(false)}
      />
    </div>
  );
}
