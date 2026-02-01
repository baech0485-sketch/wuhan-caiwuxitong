import { NextRequest, NextResponse } from 'next/server';
import { getTransactionsCollection } from '@/lib/mongodb';
import { ApiResponse } from '@/lib/types';
import { requireAuth } from '@/lib/server/auth';

// GET - 获取所有登记员列表
export async function GET(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const collection = await getTransactionsCollection();

    // 从交易记录中提取登记员统计
    const registrantStats = await collection.aggregate([
      {
        $group: {
          _id: '$registrant',
          count: { $sum: 1 },
          totalAmount: { $sum: '$amount' },
          incomeCount: {
            $sum: { $cond: [{ $eq: ['$type', 'income'] }, 1, 0] }
          },
          expenseCount: {
            $sum: { $cond: [{ $eq: ['$type', 'expense'] }, 1, 0] }
          },
          lastTransaction: { $max: '$date' }
        }
      },
      {
        $project: {
          _id: 0,
          name: '$_id',
          count: '$count',
          totalAmount: '$totalAmount',
          avgAmount: { $divide: ['$totalAmount', '$count'] },
          incomeCount: '$incomeCount',
          expenseCount: '$expenseCount',
          lastTransaction: '$lastTransaction'
        }
      },
      {
        $sort: { count: -1 }
      }
    ]).toArray();

    // 过滤掉空的登记员名称
    const validStats = registrantStats.filter(r => r.name && r.name.trim() !== '');
    const registrantNames = validStats.map(r => r.name);

    const result = {
      registrants: registrantNames,
      stats: validStats
    };

    return NextResponse.json({
      success: true,
      data: result,
      message: `成功获取 ${registrantNames.length} 个登记员统计`
    } as ApiResponse<typeof result>);

  } catch (error) {
    console.error('获取登记员列表失败:', error);
    return NextResponse.json({
      success: false,
      error: '获取登记员列表失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}
