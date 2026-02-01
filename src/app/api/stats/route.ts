import { NextRequest, NextResponse } from 'next/server';
import { getTransactionsCollection } from '@/lib/mongodb';
import { FinanceStats, MonthlyStats, ApiResponse } from '@/lib/types';
import { format, startOfMonth, endOfMonth, subMonths, addMonths } from 'date-fns';
import { requireAuth } from '@/lib/server/auth';

function isTruthyParam(value: string | null): boolean {
  return value === '1' || value === 'true';
}

function buildMonthKeys(rangeStart: Date, rangeEnd: Date): string[] {
  const keys: string[] = [];
  let cursor = startOfMonth(rangeStart);
  const endCursor = startOfMonth(rangeEnd);

  while (cursor <= endCursor) {
    keys.push(format(cursor, 'yyyy-MM'));
    cursor = addMonths(cursor, 1);
  }

  return keys;
}

// GET - 获取财务统计数据
export async function GET(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const searchParams = request.nextUrl.searchParams;
    const months = parseInt(searchParams.get('months') || '12'); // 默认显示12个月的数据
    const selectedMonth = searchParams.get('selectedMonth'); // 特定月份筛选 (格式: YYYY-MM)
    const summary = isTruthyParam(searchParams.get('summary'));

    // 获取其他筛选参数
    const type = searchParams.get('type'); // 'income' | 'expense' | null
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const registrant = searchParams.get('registrant');
    const content = searchParams.get('content');

    const collection = await getTransactionsCollection();

    // 构建筛选条件
    const filter: any = {};

    // 类型筛选
    if (type && (type === 'income' || type === 'expense')) {
      filter.type = type;
    }

    // 日期筛选
    if (selectedMonth) {
      const [year, month] = selectedMonth.split('-');
      const monthStart = startOfMonth(new Date(parseInt(year), parseInt(month) - 1));
      const monthEnd = endOfMonth(new Date(parseInt(year), parseInt(month) - 1));
      filter.date = { $gte: monthStart, $lte: monthEnd };
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        filter.date.$gte = new Date(startDate + 'T00:00:00');
      }
      if (endDate) {
        filter.date.$lte = new Date(endDate + 'T23:59:59.999');
      }
    }

    // 其他筛选条件
    if (registrant) {
      filter.registrant = registrant;
    }
    if (content) {
      filter.content = { $regex: content, $options: 'i' };
    }

    // 获取总体统计（根据筛选条件）- 仅1次聚合，避免多次往返
    const totalsByType = await collection.aggregate([
      { $match: filter },
      { $group: { _id: '$type', total: { $sum: '$amount' }, count: { $sum: 1 } } }
    ]).toArray();

    const incomeRow = totalsByType.find(r => r._id === 'income');
    const expenseRow = totalsByType.find(r => r._id === 'expense');

    const totalIncome = incomeRow?.total || 0;
    const totalExpense = expenseRow?.total || 0;
    const incomeCount = incomeRow?.count || 0;
    const expenseCount = expenseRow?.count || 0;
    const totalCount = incomeCount + expenseCount;
    const balance = totalIncome - totalExpense;
    const avgTransaction = totalCount > 0 ? Math.round((totalIncome + totalExpense) / totalCount * 100) / 100 : 0;

    // 获取月度统计数据
    const monthlyStats: MonthlyStats[] = [];
    const now = new Date();

    // 摘要模式：仅返回总计，不计算月度趋势（Records页/筛选统计会更快）
    if (summary) {
      const financeStats: FinanceStats = {
        totalIncome,
        totalExpense,
        balance,
        transactionCount: totalCount,
        avgTransaction,
        monthlyStats
      };

      return NextResponse.json({
        success: true,
        data: financeStats,
        message: '成功获取财务统计数据'
      } as ApiResponse<FinanceStats>);
    }

    // 如果指定了特定月份，只返回该月份的数据，否则返回多个月的趋势数据
    if (selectedMonth) {
      const [year, month] = selectedMonth.split('-');
      const targetMonth = new Date(parseInt(year), parseInt(month) - 1);
      const rangeStart = startOfMonth(targetMonth);
      const rangeEnd = endOfMonth(targetMonth);
      const monthKeys = buildMonthKeys(rangeStart, rangeEnd);

      const monthlyAgg = await collection.aggregate([
        { $match: { ...filter, date: { $gte: rangeStart, $lte: rangeEnd } } },
        {
          $addFields: {
            month: {
              $dateToString: { format: '%Y-%m', date: '$date' }
            }
          }
        },
        {
          $group: {
            _id: { month: '$month', type: '$type' },
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: '$_id.month',
            income: { $sum: { $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0] } },
            expense: { $sum: { $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0] } },
            incomeCount: { $sum: { $cond: [{ $eq: ['$_id.type', 'income'] }, '$count', 0] } },
            expenseCount: { $sum: { $cond: [{ $eq: ['$_id.type', 'expense'] }, '$count', 0] } }
          }
        },
        {
          $project: {
            _id: 0,
            month: '$_id',
            income: 1,
            expense: 1,
            balance: { $subtract: ['$income', '$expense'] },
            count: { $add: ['$incomeCount', '$expenseCount'] }
          }
        },
        { $sort: { month: 1 } }
      ]).toArray();

      const byMonth = new Map(monthlyAgg.map(m => [m.month as string, m]));
      monthKeys.forEach(monthKey => {
        const row = byMonth.get(monthKey);
        monthlyStats.push({
          month: monthKey,
          income: row?.income || 0,
          expense: row?.expense || 0,
          balance: row?.balance || 0,
          count: row?.count || 0
        });
      });
    } else {
      // 当用户传入 startDate/endDate 时，月度趋势应基于该日期范围（而不是默认最近N个月）
      const hasStartDate = Boolean(startDate);
      const hasEndDate = Boolean(endDate);

      let axisRangeStart = startOfMonth(subMonths(now, Math.max(months - 1, 0)));
      let axisRangeEnd = endOfMonth(now);

      let matchStart: Date | undefined;
      let matchEnd: Date | undefined;

      if (hasStartDate) {
        matchStart = new Date(startDate!);
        axisRangeStart = startOfMonth(matchStart);
      }

      if (hasEndDate) {
        matchEnd = new Date(endDate! + 'T23:59:59.999');
        axisRangeEnd = endOfMonth(matchEnd);
      }

      // 只给了结束日期：用 months 窗口倒推开始月份，避免全量扫描历史数据
      if (!hasStartDate && hasEndDate) {
        axisRangeStart = startOfMonth(subMonths(axisRangeEnd, Math.max(months - 1, 0)));
        matchStart = axisRangeStart;
      }

      // 只给了开始日期：默认统计到当前月
      if (hasStartDate && !hasEndDate) {
        matchEnd = axisRangeEnd;
      }

      // 无日期：默认统计最近N个月
      if (!hasStartDate && !hasEndDate) {
        matchStart = axisRangeStart;
        matchEnd = axisRangeEnd;
      }

      const monthKeys = hasStartDate || hasEndDate
        ? buildMonthKeys(axisRangeStart, axisRangeEnd)
        : buildMonthKeys(axisRangeStart, axisRangeEnd).slice(-months);

      const monthlyMatch: any = { ...filter };
      if (matchStart || matchEnd) {
        monthlyMatch.date = { ...(filter.date || {}) };
        if (matchStart) monthlyMatch.date.$gte = matchStart;
        if (matchEnd) monthlyMatch.date.$lte = matchEnd;
      }

      const monthlyAgg = await collection.aggregate([
        { $match: monthlyMatch },
        {
          $addFields: {
            month: {
              $dateToString: { format: '%Y-%m', date: '$date' }
            }
          }
        },
        {
          $group: {
            _id: { month: '$month', type: '$type' },
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: '$_id.month',
            income: { $sum: { $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0] } },
            expense: { $sum: { $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0] } },
            incomeCount: { $sum: { $cond: [{ $eq: ['$_id.type', 'income'] }, '$count', 0] } },
            expenseCount: { $sum: { $cond: [{ $eq: ['$_id.type', 'expense'] }, '$count', 0] } }
          }
        },
        {
          $project: {
            _id: 0,
            month: '$_id',
            income: 1,
            expense: 1,
            balance: { $subtract: ['$income', '$expense'] },
            count: { $add: ['$incomeCount', '$expenseCount'] }
          }
        },
        { $sort: { month: 1 } }
      ]).toArray();

      const byMonth = new Map(monthlyAgg.map(m => [m.month as string, m]));
      monthKeys.forEach(monthKey => {
        const row = byMonth.get(monthKey);
        monthlyStats.push({
          month: monthKey,
          income: row?.income || 0,
          expense: row?.expense || 0,
          balance: row?.balance || 0,
          count: row?.count || 0
        });
      });
    }

    // 构建最终统计数据
    const financeStats: FinanceStats = {
      totalIncome,
      totalExpense,
      balance,
      transactionCount: totalCount,
      avgTransaction,
      monthlyStats
    };

    return NextResponse.json({
      success: true,
      data: financeStats,
      message: '成功获取财务统计数据'
    } as ApiResponse<FinanceStats>);

  } catch (error) {
    console.error('获取统计数据失败:', error);
    return NextResponse.json({
      success: false,
      error: '获取统计数据失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}
