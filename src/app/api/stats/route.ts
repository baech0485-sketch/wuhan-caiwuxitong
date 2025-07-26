import { NextRequest, NextResponse } from 'next/server';
import { getTransactionsCollection } from '@/lib/mongodb';
import { FinanceStats, MonthlyStats, ApiResponse } from '@/lib/types';
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns';

// GET - 获取财务统计数据
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const months = parseInt(searchParams.get('months') || '12'); // 默认显示12个月的数据
    const selectedMonth = searchParams.get('selectedMonth'); // 特定月份筛选 (格式: YYYY-MM)

    // 获取其他筛选参数
    const type = searchParams.get('type'); // 'income' | 'expense' | null
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const registrant = searchParams.get('registrant');
    const content = searchParams.get('content');

    const collection = await getTransactionsCollection();

    // 构建筛选条件
    const filter: any = {};

    // 日期筛选
    if (selectedMonth) {
      const [year, month] = selectedMonth.split('-');
      const monthStart = startOfMonth(new Date(parseInt(year), parseInt(month) - 1));
      const monthEnd = endOfMonth(new Date(parseInt(year), parseInt(month) - 1));
      filter.date = { $gte: monthStart, $lte: monthEnd };
    } else if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        filter.date.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.date.$lte = new Date(endDate + 'T23:59:59.999Z');
      }
    }

    // 其他筛选条件
    if (registrant) {
      filter.registrant = registrant;
    }
    if (content) {
      filter.content = { $regex: content, $options: 'i' };
    }

    // 获取总体统计（根据筛选条件）
    const [incomeResult, expenseResult, totalCount] = await Promise.all([
      // 总收入统计
      collection.aggregate([
        { $match: { type: 'income', ...filter } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]).toArray(),

      // 总支出统计
      collection.aggregate([
        { $match: { type: 'expense', ...filter } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]).toArray(),

      // 总记录数
      collection.countDocuments(filter)
    ]);

    const totalIncome = incomeResult[0]?.total || 0;
    const totalExpense = expenseResult[0]?.total || 0;
    const incomeCount = incomeResult[0]?.count || 0;
    const expenseCount = expenseResult[0]?.count || 0;
    const balance = totalIncome - totalExpense;
    const avgTransaction = totalCount > 0 ? Math.round((totalIncome + totalExpense) / totalCount * 100) / 100 : 0;

    // 获取月度统计数据
    const monthlyStats: MonthlyStats[] = [];
    const now = new Date();

    // 如果指定了特定月份，只返回该月份的数据，否则返回多个月的趋势数据
    if (selectedMonth) {
      // 只返回选中月份的数据
      const [year, month] = selectedMonth.split('-');
      const targetMonth = new Date(parseInt(year), parseInt(month) - 1);
      const monthStart = startOfMonth(targetMonth);
      const monthEnd = endOfMonth(targetMonth);
      const monthLabel = format(targetMonth, 'yyyy-MM');

      const [monthIncomeResult, monthExpenseResult] = await Promise.all([
        collection.aggregate([
          {
            $match: {
              type: 'income',
              date: { $gte: monthStart, $lte: monthEnd }
            }
          },
          { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
        ]).toArray(),

        collection.aggregate([
          {
            $match: {
              type: 'expense',
              date: { $gte: monthStart, $lte: monthEnd }
            }
          },
          { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
        ]).toArray()
      ]);

      const monthIncome = monthIncomeResult[0]?.total || 0;
      const monthExpense = monthExpenseResult[0]?.total || 0;
      const monthIncomeCount = monthIncomeResult[0]?.count || 0;
      const monthExpenseCount = monthExpenseResult[0]?.count || 0;

      monthlyStats.push({
        month: monthLabel,
        income: monthIncome,
        expense: monthExpense,
        balance: monthIncome - monthExpense,
        count: monthIncomeCount + monthExpenseCount
      });
    } else {
      // 返回多个月的趋势数据
      for (let i = months - 1; i >= 0; i--) {
        const targetMonth = subMonths(now, i);
        const monthStart = startOfMonth(targetMonth);
        const monthEnd = endOfMonth(targetMonth);
        const monthLabel = format(targetMonth, 'yyyy-MM');

        // 获取该月的收入和支出统计
        const [monthIncomeResult, monthExpenseResult] = await Promise.all([
          collection.aggregate([
            {
              $match: {
                type: 'income',
                date: { $gte: monthStart, $lte: monthEnd }
              }
            },
            { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
          ]).toArray(),

          collection.aggregate([
            {
              $match: {
                type: 'expense',
                date: { $gte: monthStart, $lte: monthEnd }
              }
            },
            { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
          ]).toArray()
        ]);

        const monthIncome = monthIncomeResult[0]?.total || 0;
        const monthExpense = monthExpenseResult[0]?.total || 0;
        const monthIncomeCount = monthIncomeResult[0]?.count || 0;
        const monthExpenseCount = monthExpenseResult[0]?.count || 0;

        monthlyStats.push({
          month: monthLabel,
          income: monthIncome,
          expense: monthExpense,
          balance: monthIncome - monthExpense,
          count: monthIncomeCount + monthExpenseCount
        });
      }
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