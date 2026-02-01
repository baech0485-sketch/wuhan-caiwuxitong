import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ApiResponse } from '@/lib/types';
import { requireAuth } from '@/lib/server/auth';

// 操作日志接口
interface OperationLog {
  _id: string;
  type: string;
  date: Date;
  details: string;
  __v: number;
}

interface OperationLogDisplay extends Omit<OperationLog, '_id' | 'date'> {
  _id: string;
  date: string;
  parsedDetails?: any;
}

// GET - 获取操作历史日志
export async function GET(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const type = searchParams.get('type'); // 筛选类型
    
    const skip = (page - 1) * limit;

    const { db } = await connectToDatabase();
    const collection = db.collection('operationhistories');

    // 构建查询条件 - 支持多种字段名称
    const filter: any = {};
    if (type && type !== 'all') {
      // 支持多种可能的操作类型字段
      filter.$or = [
        { operation: type },
        { type: type },
        { action: type }
      ];
    }

    // 获取总数
    const total = await collection.countDocuments(filter);

    // 获取分页数据 - 支持多种时间字段排序
    const logs = await collection
      .find(filter)
      .sort({
        timestamp: -1,  // 优先按timestamp排序
        date: -1,       // 其次按date排序
        _id: -1         // 最后按_id排序
      })
      .skip(skip)
      .limit(limit)
      .toArray();

    // 转换数据格式 - 支持多种字段组合
    const displayLogs: OperationLogDisplay[] = logs.map(log => {
      let parsedDetails = null;

      // 尝试解析details字段
      if (log.details) {
        try {
          if (typeof log.details === 'string') {
            parsedDetails = JSON.parse(log.details);
          } else {
            parsedDetails = log.details;
          }
        } catch (error) {
          parsedDetails = log.details;
        }
      }

      // 确定操作类型 - 支持多种字段名称
      const operationType = log.operation || log.type || log.action || '未知操作';

      // 确定时间 - 支持多种时间字段
      let dateValue = new Date().toISOString();
      if (log.timestamp) {
        dateValue = log.timestamp.toISOString();
      } else if (log.date) {
        dateValue = log.date.toISOString();
      } else if (log.createdAt) {
        dateValue = log.createdAt.toISOString();
      }

      return {
        _id: log._id.toString(),
        type: operationType,
        date: dateValue,
        details: typeof log.details === 'object' ? JSON.stringify(log.details) : (log.details || ''),
        parsedDetails,
        __v: log.__v || 0
      };
    });

    // 获取所有操作类型用于筛选 - 支持多种字段
    const operationTypes = await collection.distinct('operation');
    const typeTypes = await collection.distinct('type');
    const actionTypes = await collection.distinct('action');

    // 合并所有可能的操作类型
    const combinedTypes = operationTypes.concat(typeTypes).concat(actionTypes);
    const allTypes = Array.from(new Set(combinedTypes)).filter(Boolean);
    const types = allTypes;

    const response = {
      logs: displayLogs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      },
      availableTypes: types
    };

    return NextResponse.json({
      success: true,
      data: response,
      message: `成功获取第 ${page} 页操作日志，共 ${total} 条记录`
    } as ApiResponse<typeof response>);

  } catch (error) {
    console.error('获取操作日志失败:', error);
    return NextResponse.json({
      success: false,
      error: '获取操作日志失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}
