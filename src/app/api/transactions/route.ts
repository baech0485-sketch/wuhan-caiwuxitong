import { NextRequest, NextResponse } from 'next/server';
import { getTransactionsCollection, getOperationHistoriesCollection, getRegistrantsCollection } from '@/lib/mongodb';
import { TransactionDisplay, PaginatedResponse, ApiResponse, CreateTransactionInput, Transaction } from '@/lib/types';
import { ObjectId } from 'mongodb';
import { requireAuth } from '@/lib/server/auth';

// GET - 获取交易记录列表
export async function GET(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const searchParams = request.nextUrl.searchParams;
    
    // 解析查询参数
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const type = searchParams.get('type'); // 'income' | 'expense' | null
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const registrant = searchParams.get('registrant');
    const content = searchParams.get('content');
    const sortBy = searchParams.get('sortBy') || 'date';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const includeImages = searchParams.get('includeImages') === '1' || searchParams.get('includeImages') === 'true';

    const collection = await getTransactionsCollection();

    // 构建查询条件
    const filter: any = {};
    
    if (type && (type === 'income' || type === 'expense')) {
      filter.type = type;
    }
    
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) {
        filter.date.$gte = new Date(startDate + 'T00:00:00');
      }
      if (endDate) {
        filter.date.$lte = new Date(endDate + 'T23:59:59.999');
      }
    }
    
    if (registrant) {
      filter.registrant = { $regex: registrant, $options: 'i' };
    }
    
    if (content) {
      filter.content = { $regex: content, $options: 'i' };
    }

    // 构建排序条件
    const sort: any = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // 计算跳过的记录数
    const skip = (page - 1) * limit;

    // 不包含图片时，默认仅返回“是否包含图片”的标记，避免base64大字段导致接口响应过大
    if (!includeImages) {
      const pipeline = [
        { $match: filter },
        { $sort: sort },
        {
          $facet: {
            data: [
              { $skip: skip },
              { $limit: limit },
              {
                $project: {
                  _id: 1,
                  id: 1,
                  type: 1,
                  amount: 1,
                  date: 1,
                  content: 1,
                  registrant: 1,
                  timestamp: 1,
                  __v: 1,
                  hasPaymentImage: {
                    $and: [
                      { $ne: ['$paymentImage', null] },
                      { $ne: ['$paymentImage', ''] }
                    ]
                  },
                  hasChatImage: {
                    $and: [
                      { $ne: ['$chatImage', null] },
                      { $ne: ['$chatImage', ''] }
                    ]
                  }
                }
              }
            ],
            total: [{ $count: 'count' }]
          }
        },
        {
          $project: {
            data: 1,
            total: { $ifNull: [{ $arrayElemAt: ['$total.count', 0] }, 0] }
          }
        }
      ];

      const [result] = await collection.aggregate(pipeline).toArray();
      const transactions = (result?.data || []) as Transaction[];
      const total = (result?.total || 0) as number;

      const transactionDisplays: TransactionDisplay[] = transactions.map(transaction => ({
        ...transaction,
        _id: (transaction._id as unknown as ObjectId).toString()
      }));

      const totalPages = Math.ceil(total / limit);
      const paginatedResponse: PaginatedResponse<TransactionDisplay> = {
        data: transactionDisplays,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      };

      return NextResponse.json({
        success: true,
        data: paginatedResponse,
        message: `成功获取 ${transactionDisplays.length} 条交易记录`
      } as ApiResponse<PaginatedResponse<TransactionDisplay>>);
    }

    // 包含图片：保持原有行为（会返回base64字段，数据量可能较大）
    const [transactions, total] = await Promise.all([
      collection
        .find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .toArray(),
      collection.countDocuments(filter)
    ]);

    // 转换数据格式，将ObjectId转换为string
    const transactionDisplays: TransactionDisplay[] = transactions.map(transaction => ({
      ...transaction,
      _id: transaction._id.toString()
    }));

    // 构建分页响应
    const totalPages = Math.ceil(total / limit);
    const paginatedResponse: PaginatedResponse<TransactionDisplay> = {
      data: transactionDisplays,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    };

    return NextResponse.json({
      success: true,
      data: paginatedResponse,
      message: `成功获取 ${transactionDisplays.length} 条交易记录`
    } as ApiResponse<PaginatedResponse<TransactionDisplay>>);

  } catch (error) {
    console.error('获取交易记录失败:', error);
    return NextResponse.json({
      success: false,
      error: '获取交易记录失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}

// POST - 创建新的交易记录
export async function POST(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const body: CreateTransactionInput = await request.json();

    // 验证必填字段
    if (!body.type || !body.amount || !body.date || !body.content || !body.registrant) {
      return NextResponse.json({
        success: false,
        error: '缺少必填字段',
        message: '请填写完整的交易信息（类型、金额、日期、内容、登记员）'
      } as ApiResponse<null>, { status: 400 });
    }

    // 验证交易类型
    if (body.type !== 'income' && body.type !== 'expense') {
      return NextResponse.json({
        success: false,
        error: '无效的交易类型',
        message: '交易类型必须是 income 或 expense'
      } as ApiResponse<null>, { status: 400 });
    }

    // 验证金额
    if (typeof body.amount !== 'number' || body.amount <= 0) {
      return NextResponse.json({
        success: false,
        error: '无效的金额',
        message: '金额必须是大于0的数字'
      } as ApiResponse<null>, { status: 400 });
    }

    const collection = await getTransactionsCollection();

    // 生成新的数字ID（基于当前时间戳）
    const numericId = Date.now();

    // 构建新的交易记录
    const newTransaction: Omit<Transaction, '_id'> = {
      id: numericId,
      type: body.type,
      amount: body.amount,
      date: new Date(body.date),
      content: body.content.trim(),
      registrant: body.registrant.trim(),
      paymentImage: body.paymentImage || undefined,
      chatImage: body.chatImage || undefined,
      timestamp: new Date(),
      __v: 0
    };

    // 插入数据库
    const result = await collection.insertOne(newTransaction as Transaction);

    if (!result.insertedId) {
      throw new Error('插入数据库失败');
    }

    const registrantsCollection = await getRegistrantsCollection();
    await registrantsCollection.updateOne(
      { name: body.registrant.trim() },
      { $setOnInsert: { name: body.registrant.trim(), createdAt: new Date(), __v: 0 } },
      { upsert: true }
    );

    // 记录操作历史
    try {
      const operationHistoryCollection = await getOperationHistoriesCollection();

      await operationHistoryCollection.insertOne({
        operation: '新增交易',
        timestamp: new Date(),
        details: JSON.stringify({
          transactionId: result.insertedId.toString(),
          type: body.type === 'income' ? '收入' : '支出',
          amount: body.amount,
          content: body.content,
          registrant: body.registrant,
          date: new Date(body.date).toISOString().split('T')[0]
        }),
        __v: 0
      });
    } catch (historyError) {
      console.error('记录操作历史失败:', historyError);
      // 不影响主要操作，继续执行
    }

    // 返回创建的记录
    const createdTransaction: TransactionDisplay = {
      ...newTransaction,
      paymentImage: undefined,
      chatImage: undefined,
      hasPaymentImage: Boolean(newTransaction.paymentImage),
      hasChatImage: Boolean(newTransaction.chatImage),
      _id: result.insertedId.toString()
    };

    return NextResponse.json({
      success: true,
      data: createdTransaction,
      message: `成功创建${body.type === 'income' ? '收入' : '支出'}记录`
    } as ApiResponse<TransactionDisplay>, { status: 201 });

  } catch (error) {
    console.error('创建交易记录失败:', error);
    return NextResponse.json({
      success: false,
      error: '创建交易记录失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}

// DELETE - 删除交易记录
export async function DELETE(request: NextRequest) {
  const authResponse = await requireAuth(request);
  if (authResponse) return authResponse;

  try {
    const searchParams = request.nextUrl.searchParams;
    const id = searchParams.get('id'); // 数字ID
    const _id = searchParams.get('_id'); // MongoDB ObjectId

    // 验证参数
    if (!id && !_id) {
      return NextResponse.json({
        success: false,
        error: '缺少必要参数',
        message: '请提供要删除的记录ID（id或_id）'
      } as ApiResponse<null>, { status: 400 });
    }

    const collection = await getTransactionsCollection();

    // 构建查询条件
    const filter: any = {};
    if (_id) {
      // 使用MongoDB ObjectId查询
      try {
        filter._id = new ObjectId(_id);
      } catch (error) {
        return NextResponse.json({
          success: false,
          error: '无效的ObjectId',
          message: '提供的_id格式不正确'
        } as ApiResponse<null>, { status: 400 });
      }
    } else if (id) {
      // 使用数字ID查询
      const numericId = parseInt(id);
      if (isNaN(numericId)) {
        return NextResponse.json({
          success: false,
          error: '无效的ID',
          message: '提供的id必须是数字'
        } as ApiResponse<null>, { status: 400 });
      }
      filter.id = numericId;
    }

    // 先查询记录是否存在
    const existingRecord = await collection.findOne(filter);
    if (!existingRecord) {
      return NextResponse.json({
        success: false,
        error: '记录不存在',
        message: '未找到要删除的交易记录'
      } as ApiResponse<null>, { status: 404 });
    }

    // 执行删除操作
    const result = await collection.deleteOne(filter);

    if (result.deletedCount === 0) {
      return NextResponse.json({
        success: false,
        error: '删除失败',
        message: '未能删除指定的交易记录'
      } as ApiResponse<null>, { status: 500 });
    }

    // 记录操作历史
    try {
      const operationHistoryCollection = await getOperationHistoriesCollection();

      await operationHistoryCollection.insertOne({
        operation: '删除交易',
        timestamp: new Date(),
        details: JSON.stringify({
          transactionId: existingRecord._id.toString(),
          type: existingRecord.type === 'income' ? '收入' : '支出',
          amount: existingRecord.amount,
          content: existingRecord.content,
          registrant: existingRecord.registrant,
          date: existingRecord.date.toISOString().split('T')[0]
        }),
        __v: 0
      });
    } catch (historyError) {
      console.error('记录操作历史失败:', historyError);
      // 不影响主要操作，继续执行
    }

    return NextResponse.json({
      success: true,
      data: {
        deletedId: existingRecord._id.toString(),
        deletedRecord: {
          id: existingRecord.id,
          type: existingRecord.type,
          amount: existingRecord.amount,
          date: existingRecord.date,
          content: existingRecord.content,
          registrant: existingRecord.registrant,
          timestamp: existingRecord.timestamp,
          _id: existingRecord._id.toString()
        }
      },
      message: `成功删除${existingRecord.type === 'income' ? '收入' : '支出'}记录：${existingRecord.content}`
    } as ApiResponse<any>);

  } catch (error) {
    console.error('删除交易记录失败:', error);
    return NextResponse.json({
      success: false,
      error: '删除交易记录失败',
      message: error instanceof Error ? error.message : '未知错误'
    } as ApiResponse<null>, { status: 500 });
  }
}
