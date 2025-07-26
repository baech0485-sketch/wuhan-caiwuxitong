'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Search, Filter, RefreshCw } from 'lucide-react';

interface FilterOptions {
  type: 'all' | 'income' | 'expense';
  registrant: string;
  startDate: string;
  endDate: string;
  searchContent: string;
  sortBy: 'date' | 'amount';
  sortOrder: 'desc' | 'asc';
}

interface TransactionFiltersProps {
  onFiltersChange: (filters: FilterOptions) => void;
  loading?: boolean;
  registrants?: string[];
}

export default function TransactionFilters({ 
  onFiltersChange, 
  loading = false,
  registrants = []
}: TransactionFiltersProps) {
  const [filters, setFilters] = useState<FilterOptions>({
    type: 'all',
    registrant: '',
    startDate: '',
    endDate: '',
    searchContent: '',
    sortBy: 'date',
    sortOrder: 'desc'
  });

  const [showAdvanced, setShowAdvanced] = useState(false);

  // 当筛选条件改变时通知父组件
  useEffect(() => {
    onFiltersChange(filters);
  }, [filters, onFiltersChange]);

  const handleFilterChange = (key: keyof FilterOptions, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters({
      type: 'all',
      registrant: '',
      startDate: '',
      endDate: '',
      searchContent: '',
      sortBy: 'date',
      sortOrder: 'desc'
    });
  };

  const getDatePreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    
    setFilters(prev => ({
      ...prev,
      startDate: start.toISOString().split('T')[0],
      endDate: end.toISOString().split('T')[0]
    }));
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            筛选和搜索
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              {showAdvanced ? '简单筛选' : '高级筛选'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetFilters}
              disabled={loading}
            >
              <RefreshCw className="w-4 h-4 mr-1" />
              重置
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 基础筛选 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 收支类型 */}
          <div>
            <label className="block text-sm font-medium mb-2">收支类型</label>
            <select
              value={filters.type}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={loading}
            >
              <option value="all">全部</option>
              <option value="income">收入</option>
              <option value="expense">支出</option>
            </select>
          </div>

          {/* 搜索内容 */}
          <div>
            <label className="block text-sm font-medium mb-2">搜索内容</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                value={filters.searchContent}
                onChange={(e) => handleFilterChange('searchContent', e.target.value)}
                placeholder="搜索交易内容..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={loading}
              />
            </div>
          </div>

          {/* 登记员 */}
          <div>
            <label className="block text-sm font-medium mb-2">登记员</label>
            <select
              value={filters.registrant}
              onChange={(e) => handleFilterChange('registrant', e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              disabled={loading}
            >
              <option value="">全部登记员</option>
              {registrants.map(registrant => (
                <option key={registrant} value={registrant}>
                  {registrant}
                </option>
              ))}
            </select>
          </div>

          {/* 排序 */}
          <div>
            <label className="block text-sm font-medium mb-2">排序方式</label>
            <div className="flex gap-2">
              <select
                value={filters.sortBy}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={loading}
              >
                <option value="date">按日期</option>
                <option value="amount">按金额</option>
              </select>
              <select
                value={filters.sortOrder}
                onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
                className="flex-1 p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                disabled={loading}
              >
                <option value="desc">降序</option>
                <option value="asc">升序</option>
              </select>
            </div>
          </div>
        </div>

        {/* 高级筛选 */}
        {showAdvanced && (
          <div className="border-t pt-4 space-y-4">
            {/* 日期范围 */}
            <div>
              <label className="block text-sm font-medium mb-2">日期范围</label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => handleFilterChange('startDate', e.target.value)}
                  className="p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                />
                <span className="text-gray-500">至</span>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => handleFilterChange('endDate', e.target.value)}
                  className="p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  disabled={loading}
                />
              </div>
              
              {/* 快速日期选择 */}
              <div className="flex flex-wrap gap-2 mt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => getDatePreset(7)}
                  disabled={loading}
                >
                  最近7天
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => getDatePreset(30)}
                  disabled={loading}
                >
                  最近30天
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => getDatePreset(90)}
                  disabled={loading}
                >
                  最近3个月
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const now = new Date();
                    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
                    setFilters(prev => ({
                      ...prev,
                      startDate: startOfMonth.toISOString().split('T')[0],
                      endDate: now.toISOString().split('T')[0]
                    }));
                  }}
                  disabled={loading}
                >
                  本月
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}