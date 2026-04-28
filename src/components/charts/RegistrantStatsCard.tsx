'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ApiResponse } from '@/lib/types';
import { Users, TrendingUp, Activity } from 'lucide-react';

interface RegistrantStats {
  registrants: string[];
  stats: Array<{
    name: string;
    count: number;
    totalAmount: number;
    avgAmount: number;
    incomeCount: number;
    expenseCount: number;
  }>;
}

export default function RegistrantStatsCard() {
  const [stats, setStats] = useState<RegistrantStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRegistrantStats = async () => {
      try {
        const response = await fetch('/api/registrants', {
          cache: 'no-store'
        });
        if (response.ok) {
          const data: ApiResponse<RegistrantStats> = await response.json();
          if (data.success && data.data) {
            setStats(data.data);
          }
        }
      } catch (error) {
        console.error('获取登记员统计失败:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRegistrantStats();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            登记员统计
          </CardTitle>
          <CardDescription>各登记员的操作统计</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="text-gray-500">加载中...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!stats || stats.registrants.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            登记员统计
          </CardTitle>
          <CardDescription>各登记员的操作统计</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <div>暂无登记员数据</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // 找出最活跃的登记员
  const topRegistrant = stats.stats.reduce((max, current) => 
    current.count > max.count ? current : max, stats.stats[0]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5" />
          登记员统计
        </CardTitle>
        <CardDescription>
          共 {stats.registrants.length} 位登记员
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 概览统计 */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
          <div className="text-center">
            <div className="text-lg font-bold text-blue-600">
              {stats.registrants.length}
            </div>
            <div className="text-xs text-gray-600">登记员总数</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-green-600">
              {topRegistrant.count}
            </div>
            <div className="text-xs text-gray-600">最高记录数</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold text-purple-600">
              {Math.round(stats.stats.reduce((sum, s) => sum + s.count, 0) / stats.stats.length)}
            </div>
            <div className="text-xs text-gray-600">平均记录数</div>
          </div>
        </div>

        {/* 最活跃登记员 */}
        <div className="p-4 border-l-4 border-blue-500 bg-blue-50">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <span className="font-medium text-blue-900">最活跃登记员</span>
          </div>
          <div className="text-lg font-bold text-blue-800">{topRegistrant.name}</div>
          <div className="text-sm text-blue-700">
            记录了 {topRegistrant.count} 笔交易，其中收入 {topRegistrant.incomeCount} 笔，支出 {topRegistrant.expenseCount} 笔
          </div>
        </div>

        {/* 登记员列表 */}
        <div className="space-y-2">
          <div className="font-medium text-sm text-gray-700 mb-3">详细统计</div>
          {stats.stats
            .sort((a, b) => b.count - a.count)
            .map((registrant, index) => (
              <div key={registrant.name} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg transition-colors">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full text-sm font-medium">
                    {index + 1}
                  </div>
                  <div>
                    <div className="font-medium">{registrant.name}</div>
                    <div className="text-xs text-gray-500">
                      收入 {registrant.incomeCount} 笔 | 支出 {registrant.expenseCount} 笔
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-gray-900">
                    {registrant.count} 笔
                  </div>
                  <div className="text-xs text-gray-500">
                    ¥{(registrant.avgAmount).toFixed(0)}/笔
                  </div>
                </div>
              </div>
            ))}
        </div>
      </CardContent>
    </Card>
  );
}
