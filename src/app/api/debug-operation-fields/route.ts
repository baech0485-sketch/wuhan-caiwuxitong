import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ApiResponse } from '@/lib/types';
import { requireAuth } from '@/lib/server/auth';

// GET - 检查操作历史数据库字段结构
export async function GET(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const { db } = await connectToDatabase();
    const collection = db.collection('operationhistories');

    // 获取总记录数
    const totalRecords = await collection.countDocuments({});

    // 获取所有记录的字段统计
    const allRecords = await collection.find({}).toArray();
    
    // 分析字段结构
    const fieldStats: Record<string, any> = {};
    const fieldTypes: Record<string, Set<string>> = {};
    
    allRecords.forEach(record => {
      Object.keys(record).forEach(field => {
        if (!fieldStats[field]) {
          fieldStats[field] = 0;
          fieldTypes[field] = new Set();
        }
        fieldStats[field]++;
        fieldTypes[field].add(typeof record[field]);
      });
    });

    // 转换Set为数组
    const fieldTypesArray: Record<string, string[]> = {};
    Object.keys(fieldTypes).forEach(field => {
      fieldTypesArray[field] = Array.from(fieldTypes[field]);
    });

    // 获取样本记录（最新的10条）
    const sampleRecords = await collection
      .find({})
      .sort({ _id: -1 })
      .limit(10)
      .toArray();

    // 检查不同的字段组合
    const fieldCombinations: Record<string, number> = {};
    allRecords.forEach(record => {
      const fields = Object.keys(record).sort().join(',');
      fieldCombinations[fields] = (fieldCombinations[fields] || 0) + 1;
    });

    // 检查可能的时间字段
    const timeFields = ['timestamp', 'date', 'createdAt', 'updatedAt'];
    const timeFieldStats: Record<string, any> = {};
    
    timeFields.forEach(field => {
      const recordsWithField = allRecords.filter(record => record[field]);
      if (recordsWithField.length > 0) {
        timeFieldStats[field] = {
          count: recordsWithField.length,
          sampleValues: recordsWithField.slice(0, 3).map(r => r[field])
        };
      }
    });

    // 检查操作类型字段
    const operationFields = ['operation', 'type', 'action'];
    const operationFieldStats: Record<string, any> = {};
    
    operationFields.forEach(field => {
      const values = allRecords
        .filter(record => record[field])
        .map(record => record[field]);
      
      if (values.length > 0) {
        const uniqueValues = Array.from(new Set(values));
        operationFieldStats[field] = {
          count: values.length,
          uniqueValues: uniqueValues,
          sampleValues: values.slice(0, 5)
        };
      }
    });

    const result = {
      totalRecords,
      fieldStats,
      fieldTypes: fieldTypesArray,
      fieldCombinations,
      timeFieldStats,
      operationFieldStats,
      sampleRecords: sampleRecords.map(record => ({
        _id: record._id.toString(),
        ...Object.fromEntries(
          Object.entries(record).filter(([key]) => key !== '_id')
        )
      }))
    };

    return NextResponse.json({
      success: true,
      data: result,
      message: `成功分析 ${totalRecords} 条操作历史记录的字段结构`
    } as ApiResponse<typeof result>);

  } catch (error) {
    console.error('检查数据库字段结构失败:', error);
    return NextResponse.json({
      success: false,
      error: '检查数据库字段结构失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}
