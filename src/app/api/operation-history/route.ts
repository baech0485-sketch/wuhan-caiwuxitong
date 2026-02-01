import { NextRequest, NextResponse } from 'next/server';
import { getTransactionsCollection, connectToDatabase } from '@/lib/mongodb';
import { ApiResponse } from '@/lib/types';
import { requireAuth } from '@/lib/server/auth';

// 操作历史统计接口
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

// GET - 获取操作历史统计
export async function GET(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get('period') || 'daily'; // daily, weekly, monthly
    const days = parseInt(searchParams.get('days') || '30');

    const collection = await getTransactionsCollection();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // 获取指定时间范围内的所有交易
    const transactions = await collection.find({
      date: { $gte: startDate }
    }).sort({ date: 1 }).toArray();

    // 按日期分组统计
    const dailyStats = new Map<string, OperationHistory>();

    transactions.forEach(transaction => {
      const dateKey = transaction.date.toISOString().split('T')[0];
      
      if (!dailyStats.has(dateKey)) {
        dailyStats.set(dateKey, {
          date: dateKey,
          totalTransactions: 0,
          totalAmount: 0,
          incomeCount: 0,
          expenseCount: 0,
          incomeAmount: 0,
          expenseAmount: 0,
          uniqueRegistrants: 0,
          avgTransactionAmount: 0
        });
      }

      const dayStats = dailyStats.get(dateKey)!;
      dayStats.totalTransactions++;
      dayStats.totalAmount += transaction.amount;
      
      if (transaction.type === 'income') {
        dayStats.incomeCount++;
        dayStats.incomeAmount += transaction.amount;
      } else {
        dayStats.expenseCount++;
        dayStats.expenseAmount += transaction.amount;
      }
    });

    // 计算每日平均金额和独特登记员数量
    const registrantsByDay = new Map<string, Set<string>>();
    transactions.forEach(transaction => {
      const dateKey = transaction.date.toISOString().split('T')[0];
      if (!registrantsByDay.has(dateKey)) {
        registrantsByDay.set(dateKey, new Set());
      }
      registrantsByDay.get(dateKey)!.add(transaction.registrant);
    });

    dailyStats.forEach((stats, date) => {
      stats.avgTransactionAmount = stats.totalTransactions > 0 ? stats.totalAmount / stats.totalTransactions : 0;
      stats.uniqueRegistrants = registrantsByDay.get(date)?.size || 0;
    });

    const dailyHistory = Array.from(dailyStats.values());

    // 生成周统计
    const weeklyHistory: OperationHistory[] = [];
    for (let i = 0; i < Math.ceil(dailyHistory.length / 7); i++) {
      const weekData = dailyHistory.slice(i * 7, (i + 1) * 7);
      if (weekData.length > 0) {
        const weekStats: OperationHistory = {
          date: `第${i + 1}周 (${weekData[0].date} - ${weekData[weekData.length - 1].date})`,
          totalTransactions: weekData.reduce((sum, day) => sum + day.totalTransactions, 0),
          totalAmount: weekData.reduce((sum, day) => sum + day.totalAmount, 0),
          incomeCount: weekData.reduce((sum, day) => sum + day.incomeCount, 0),
          expenseCount: weekData.reduce((sum, day) => sum + day.expenseCount, 0),
          incomeAmount: weekData.reduce((sum, day) => sum + day.incomeAmount, 0),
          expenseAmount: weekData.reduce((sum, day) => sum + day.expenseAmount, 0),
          uniqueRegistrants: weekData.reduce((sum, day) => sum + day.uniqueRegistrants, 0),
          avgTransactionAmount: 0
        };
        weekStats.avgTransactionAmount = weekStats.totalTransactions > 0 ? weekStats.totalAmount / weekStats.totalTransactions : 0;
        weeklyHistory.push(weekStats);
      }
    }

    // 生成月统计
    const monthlyHistory: OperationHistory[] = [];
    const monthlyStats = new Map<string, OperationHistory>();
    
    dailyHistory.forEach(day => {
      const monthKey = day.date.substring(0, 7); // YYYY-MM
      
      if (!monthlyStats.has(monthKey)) {
        monthlyStats.set(monthKey, {
          date: monthKey,
          totalTransactions: 0,
          totalAmount: 0,
          incomeCount: 0,
          expenseCount: 0,
          incomeAmount: 0,
          expenseAmount: 0,
          uniqueRegistrants: 0,
          avgTransactionAmount: 0
        });
      }

      const monthStats = monthlyStats.get(monthKey)!;
      monthStats.totalTransactions += day.totalTransactions;
      monthStats.totalAmount += day.totalAmount;
      monthStats.incomeCount += day.incomeCount;
      monthStats.expenseCount += day.expenseCount;
      monthStats.incomeAmount += day.incomeAmount;
      monthStats.expenseAmount += day.expenseAmount;
      monthStats.uniqueRegistrants += day.uniqueRegistrants;
    });

    monthlyStats.forEach((stats) => {
      stats.avgTransactionAmount = stats.totalTransactions > 0 ? stats.totalAmount / stats.totalTransactions : 0;
      monthlyHistory.push(stats);
    });

    // 生成汇总统计
    const mostActiveDay = dailyHistory.reduce((max, current) => 
      current.totalTransactions > max.totalTransactions ? current : max, 
      dailyHistory[0] || { date: '', totalTransactions: 0 }
    );

    // 获取最活跃登记员
    const registrantCounts = new Map<string, number>();
    transactions.forEach(transaction => {
      registrantCounts.set(transaction.registrant, (registrantCounts.get(transaction.registrant) || 0) + 1);
    });
    
    const mostActiveRegistrant = Array.from(registrantCounts.entries()).reduce((max, current) => 
      current[1] > max[1] ? current : max, ['', 0]
    )[0];

    const summary = {
      totalDays: dailyHistory.length,
      totalTransactions: dailyHistory.reduce((sum, day) => sum + day.totalTransactions, 0),
      totalAmount: dailyHistory.reduce((sum, day) => sum + day.totalAmount, 0),
      avgDailyTransactions: dailyHistory.length > 0 ? dailyHistory.reduce((sum, day) => sum + day.totalTransactions, 0) / dailyHistory.length : 0,
      avgDailyAmount: dailyHistory.length > 0 ? dailyHistory.reduce((sum, day) => sum + day.totalAmount, 0) / dailyHistory.length : 0,
      mostActiveDay: mostActiveDay.date,
      mostActiveRegistrant
    };

    const result: OperationStats = {
      dailyHistory,
      weeklyHistory,
      monthlyHistory,
      summary
    };

    return NextResponse.json({
      success: true,
      data: result,
      message: `成功获取 ${days} 天的操作历史统计`
    } as ApiResponse<OperationStats>);

  } catch (error) {
    console.error('获取操作历史统计失败:', error);
    return NextResponse.json({
      success: false,
      error: '获取操作历史统计失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}
