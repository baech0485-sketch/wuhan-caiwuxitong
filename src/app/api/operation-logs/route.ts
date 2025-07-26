import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ApiResponse } from '@/lib/types';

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
  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const type = searchParams.get('type'); // 筛选类型
    
    const skip = (page - 1) * limit;

    const { db } = await connectToDatabase();
    const collection = db.collection('operationhistories');

    // 构建查询条件
    const filter: any = {};
    if (type && type !== 'all') {
      filter.type = type;
    }

    // 获取总数
    const total = await collection.countDocuments(filter);

    // 获取分页数据
    const logs = await collection
      .find(filter)
      .sort({ date: -1 }) // 按日期倒序
      .skip(skip)
      .limit(limit)
      .toArray();

    // 转换数据格式
    const displayLogs: OperationLogDisplay[] = logs.map(log => {
      let parsedDetails = null;
      try {
        // 尝试解析details字段
        parsedDetails = JSON.parse(log.details);
      } catch (error) {
        // 如果解析失败，保持原始字符串
        parsedDetails = log.details;
      }

      return {
        _id: log._id.toString(),
        type: log.type,
        date: log.date.toISOString(),
        details: log.details,
        parsedDetails,
        __v: log.__v
      };
    });

    // 获取所有操作类型用于筛选
    const types = await collection.distinct('type');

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
