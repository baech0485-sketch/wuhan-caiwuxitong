'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Calendar, Clock, TrendingUp, ArrowRight, BarChart3, Zap } from 'lucide-react';

export interface DateRange {
  startDate: string;
  endDate: string;
  label: string;
  preset?: boolean;
  category?: 'quick' | 'period' | 'custom';
}

interface AdvancedDateFilterProps {
  onDateRangeChange: (range: DateRange) => void;
  currentRange?: DateRange;
  disabled?: boolean;
  showStatistics?: boolean;
  onStatisticsRequest?: (range: DateRange) => Promise<DateRangeStats | null>;
}

interface DateRangeStats {
  totalRecords: number;
  totalIncome: number;
  totalExpense: number;
  averagePerDay: number;
}

export default function AdvancedDateFilter({ 
  onDateRangeChange, 
  currentRange,
  disabled = false,
  showStatistics = false,
  onStatisticsRequest
}: AdvancedDateFilterProps) {
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [statistics, setStatistics] = useState<DateRangeStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  // 获取日期预设选项
  const getDatePresets = (): { quick: DateRange[], period: DateRange[] } => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    const quick: DateRange[] = [
      // 今日
      {
        startDate: today.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        label: '今日',
        preset: true,
        category: 'quick'
      },
      // 昨日
      {
        startDate: new Date(today.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: new Date(today.getTime() - 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        label: '昨日',
        preset: true,
        category: 'quick'
      },
      // 最近7天
      {
        startDate: new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        label: '最近7天',
        preset: true,
        category: 'quick'
      },
      // 最近30天
      {
        startDate: new Date(today.getTime() - 29 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        label: '最近30天',
        preset: true,
        category: 'quick'
      },
      // 最近90天
      {
        startDate: new Date(today.getTime() - 89 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        label: '最近90天',
        preset: true,
        category: 'quick'
      }
    ];

    const period: DateRange[] = [
      // 本周
      {
        startDate: new Date(today.getTime() - (today.getDay() || 7) * 24 * 60 * 60 * 1000 + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        label: '本周',
        preset: true,
        category: 'period'
      },
      // 上周
      {
        startDate: new Date(today.getTime() - (today.getDay() || 7) * 24 * 60 * 60 * 1000 - 6 * 24 * 60 * 60 * 1000 + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        endDate: new Date(today.getTime() - (today.getDay() || 7) * 24 * 60 * 60 * 1000 + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        label: '上周',
        preset: true,
        category: 'period'
      },
      // 本月
      {
        startDate: new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        label: '本月',
        preset: true,
        category: 'period'
      },
      // 上月
      {
        startDate: new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0],
        endDate: new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0],
        label: '上月',
        preset: true,
        category: 'period'
      },
      // 本季度
      {
        startDate: new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1).toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        label: '本季度',
        preset: true,
        category: 'period'
      },
      // 上季度
      {
        startDate: new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 - 3, 1).toISOString().split('T')[0],
        endDate: new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 0).toISOString().split('T')[0],
        label: '上季度',
        preset: true,
        category: 'period'
      },
      // 本年
      {
        startDate: new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        label: '本年',
        preset: true,
        category: 'period'
      },
      // 去年
      {
        startDate: new Date(now.getFullYear() - 1, 0, 1).toISOString().split('T')[0],
        endDate: new Date(now.getFullYear() - 1, 11, 31).toISOString().split('T')[0],
        label: '去年',
        preset: true,
        category: 'period'
      }
    ];

    return { quick, period };
  };

  const { quick: quickPresets, period: periodPresets } = getDatePresets();

  const handlePresetClick = async (preset: DateRange) => {
    onDateRangeChange(preset);
    // 加载统计数据
    if (showStatistics && onStatisticsRequest) {
      await loadStatistics(preset);
    }
  };

  const handleCustomDateRange = async () => {
    if (customStartDate && customEndDate) {
      const range: DateRange = {
        startDate: customStartDate,
        endDate: customEndDate,
        label: '自定义日期',
        preset: false,
        category: 'custom'
      };
      onDateRangeChange(range);
      // 加载统计数据
      if (showStatistics && onStatisticsRequest) {
        await loadStatistics(range);
      }
    }
  };

  const clearDateFilter = () => {
    onDateRangeChange({
      startDate: '',
      endDate: '',
      label: '全部时间',
      preset: false,
      category: 'custom'
    });
    setCustomStartDate('');
    setCustomEndDate('');
    setStatistics(null);
  };

  // 加载统计数据
  const loadStatistics = async (range: DateRange) => {
    if (!onStatisticsRequest) return;
    
    setLoadingStats(true);
    try {
      const stats = await onStatisticsRequest(range);
      setStatistics(stats);
    } catch (error) {
      console.error('加载统计数据失败:', error);
      setStatistics(null);
    } finally {
      setLoadingStats(false);
    }
  };

  // 当显示统计数据且有当前范围时，自动加载统计
  useEffect(() => {
    if (showStatistics && currentRange && currentRange.startDate && currentRange.endDate && onStatisticsRequest) {
      loadStatistics(currentRange);
    }
  }, [showStatistics, currentRange?.startDate, currentRange?.endDate, onStatisticsRequest, loadStatistics]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          高级日期筛选
        </CardTitle>
        <CardDescription>
          选择日期范围筛选交易记录
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 当前选择显示 */}
        {currentRange && (currentRange.startDate || currentRange.endDate) && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-blue-900 mb-1">当前筛选</div>
                <div className="text-sm text-blue-700 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {currentRange.label}
                  {currentRange.startDate && currentRange.endDate && currentRange.startDate !== currentRange.endDate && (
                    <span>({currentRange.startDate} 至 {currentRange.endDate})</span>
                  )}
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={clearDateFilter}
                disabled={disabled}
                className="text-blue-600 border-blue-200 hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                清除筛选
              </Button>
            </div>
          </div>
        )}

        {/* 快速日期预设 */}
        <div>
          <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4" />
            快速选择
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
            {quickPresets.map((preset) => {
              const isActive = currentRange?.startDate === preset.startDate && 
                              currentRange?.endDate === preset.endDate;
              
              return (
                <Button
                  key={preset.label}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePresetClick(preset)}
                  disabled={disabled}
                  className={`text-xs h-8 ${isActive ? 'bg-blue-600 text-white' : 'hover:bg-blue-50'}`}
                >
                  {preset.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* 时间段预设 */}
        <div>
          <h3 className="font-medium text-gray-900 mb-3 flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            时间段选择
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {periodPresets.map((preset) => {
              const isActive = currentRange?.startDate === preset.startDate && 
                              currentRange?.endDate === preset.endDate;
              
              return (
                <Button
                  key={preset.label}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  onClick={() => handlePresetClick(preset)}
                  disabled={disabled}
                  className={`text-xs h-8 ${isActive ? 'bg-green-600 text-white' : 'hover:bg-green-50'}`}
                >
                  {preset.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* 自定义日期范围 */}
        <div>
          <h3 className="font-medium text-gray-900 mb-3">自定义日期范围</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  开始日期
                </label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  disabled={disabled}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  结束日期
                </label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  disabled={disabled}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  min={customStartDate}
                />
              </div>
              <Button
                onClick={handleCustomDateRange}
                disabled={!customStartDate || !customEndDate || disabled}
                className="flex items-center gap-2"
              >
                <ArrowRight className="w-4 h-4" />
                应用
              </Button>
            </div>
          </div>
        </div>

        {/* 日期统计信息 */}
        {currentRange && currentRange.startDate && currentRange.endDate && (
          <div className="p-4 bg-gray-50 rounded-lg space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4" />
                时间范围信息
              </h4>
              {loadingStats && (
                <div className="text-sm text-gray-500">加载统计中...</div>
              )}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div className="text-center">
                <div className="font-medium text-gray-900">
                  {Math.ceil((new Date(currentRange.endDate).getTime() - new Date(currentRange.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1}
                </div>
                <div className="text-gray-600">天数</div>
              </div>
              
              {showStatistics && statistics && (
                <>
                  <div className="text-center">
                    <div className="font-medium text-blue-600">
                      {statistics.totalRecords}
                    </div>
                    <div className="text-gray-600">记录数</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-green-600">
                      ¥{statistics.totalIncome.toLocaleString()}
                    </div>
                    <div className="text-gray-600">总收入</div>
                  </div>
                  <div className="text-center">
                    <div className="font-medium text-red-600">
                      ¥{statistics.totalExpense.toLocaleString()}
                    </div>
                    <div className="text-gray-600">总支出</div>
                  </div>
                </>
              )}
            </div>
            
            {showStatistics && statistics && (
              <div className="pt-2 border-t border-gray-200">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-600">日均交易额:</span>
                  <span className="font-medium text-gray-900">
                    ¥{statistics.averagePerDay.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm mt-1">
                  <span className="text-gray-600">净余额:</span>
                  <span className={`font-medium ${
                    statistics.totalIncome - statistics.totalExpense >= 0 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }`}>
                    ¥{(statistics.totalIncome - statistics.totalExpense).toLocaleString()}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}