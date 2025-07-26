'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Calendar, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { format, subMonths, addMonths } from 'date-fns';

interface MonthSelectorProps {
  selectedMonth: string | null;
  onMonthChange: (month: string | null) => void;
  availableMonths?: string[];
}

export default function MonthSelector({ 
  selectedMonth, 
  onMonthChange, 
  availableMonths = [] 
}: MonthSelectorProps) {
  const [currentViewMonth, setCurrentViewMonth] = useState(new Date());

  // 生成可选择的月份列表（最近24个月）
  const generateMonthOptions = () => {
    const months = [];
    const now = new Date();
    
    for (let i = 23; i >= 0; i--) {
      const month = subMonths(now, i);
      const monthKey = format(month, 'yyyy-MM');
      const monthLabel = format(month, 'yyyy年MM月');
      months.push({ key: monthKey, label: monthLabel, date: month });
    }
    
    return months;
  };

  const monthOptions = generateMonthOptions();

  // 获取当前视图月份的选项
  const getCurrentMonthOptions = () => {
    const viewYear = currentViewMonth.getFullYear();
    const viewMonth = currentViewMonth.getMonth();
    
    return monthOptions.filter(option => {
      const optionDate = option.date;
      return optionDate.getFullYear() === viewYear;
    });
  };

  const currentMonthOptions = getCurrentMonthOptions();

  // 导航到上一年
  const goToPreviousYear = () => {
    setCurrentViewMonth(prev => subMonths(prev, 12));
  };

  // 导航到下一年
  const goToNextYear = () => {
    setCurrentViewMonth(prev => addMonths(prev, 12));
  };

  // 重置到当前月份
  const resetToCurrentMonth = () => {
    setCurrentViewMonth(new Date());
    onMonthChange(null);
  };

  // 选择月份
  const selectMonth = (monthKey: string) => {
    onMonthChange(monthKey === selectedMonth ? null : monthKey);
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            <CardTitle className="text-lg">月份筛选</CardTitle>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={resetToCurrentMonth}
            className="flex items-center gap-1"
          >
            <RotateCcw className="w-4 h-4" />
            重置
          </Button>
        </div>
        <CardDescription>
          选择特定月份查看数据，或重置查看全部数据
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* 年份导航 */}
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={goToPreviousYear}
              className="flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              {currentViewMonth.getFullYear() - 1}
            </Button>
            
            <div className="text-lg font-semibold text-gray-900">
              {currentViewMonth.getFullYear()}年
            </div>
            
            <Button
              variant="outline"
              size="sm"
              onClick={goToNextYear}
              disabled={currentViewMonth.getFullYear() >= new Date().getFullYear()}
              className="flex items-center gap-1"
            >
              {currentViewMonth.getFullYear() + 1}
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* 月份选择网格 */}
          <div className="grid grid-cols-3 gap-2">
            {currentMonthOptions.map((option) => {
              const isSelected = selectedMonth === option.key;
              const hasData = availableMonths.includes(option.key);
              const isFuture = option.date > new Date();
              
              return (
                <Button
                  key={option.key}
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  onClick={() => selectMonth(option.key)}
                  disabled={isFuture}
                  className={`
                    relative h-12 text-xs
                    ${isSelected ? 'bg-blue-600 text-white' : ''}
                    ${hasData && !isSelected ? 'border-green-300 bg-green-50 hover:bg-green-100' : ''}
                    ${isFuture ? 'opacity-50 cursor-not-allowed' : ''}
                  `}
                >
                  <div className="flex flex-col items-center">
                    <span>{format(option.date, 'MM月')}</span>
                    {hasData && !isSelected && (
                      <div className="w-1 h-1 bg-green-500 rounded-full mt-1"></div>
                    )}
                  </div>
                </Button>
              );
            })}
          </div>

          {/* 当前选择状态 */}
          <div className="text-center text-sm text-gray-600 bg-gray-50 rounded-lg p-3">
            {selectedMonth ? (
              <span>
                当前筛选: <span className="font-medium text-blue-600">
                  {format(new Date(selectedMonth + '-01'), 'yyyy年MM月')}
                </span>
              </span>
            ) : (
              <span>显示全部月份数据</span>
            )}
          </div>

          {/* 说明文字 */}
          <div className="text-xs text-gray-500 space-y-1">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
              <span>有数据的月份</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
              <span>当前选中月份</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
