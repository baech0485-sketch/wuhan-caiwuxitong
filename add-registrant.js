const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = 'wuhancaiwu';

if (!uri) {
  throw new Error('请先设置环境变量 MONGODB_URI');
}

async function addRegistrant() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log('✅ 成功连接到MongoDB数据库\n');

    const db = client.db(dbName);

    // 检查 registrants 集合是否存在
    const collections = await db.listCollections().toArray();
    const hasRegistrantsCollection = collections.some(c => c.name === 'registrants');

    console.log(`📋 检查集合状态:`);
    console.log(`   registrants集合存在: ${hasRegistrantsCollection ? '是' : '否'}\n`);

    // 如果 registrants 集合存在，添加到该集合
    if (hasRegistrantsCollection) {
      const registrantsCollection = db.collection('registrants');

      // 检查是否已存在
      const existing = await registrantsCollection.findOne({ name: '胡姐' });

      if (existing) {
        console.log('⚠️  登记员"胡姐"已存在于 registrants 集合中');
        console.log(`   创建时间: ${existing.createdAt}`);
      } else {
        // 插入新登记员
        const result = await registrantsCollection.insertOne({
          name: '胡姐',
          createdAt: new Date(),
          __v: 0
        });

        console.log('✅ 成功添加登记员到 registrants 集合');
        console.log(`   ID: ${result.insertedId}`);
        console.log(`   姓名: 胡姐`);
        console.log(`   创建时间: ${new Date().toISOString()}`);
      }
    }

    // 同时创建一条初始化交易记录，确保在系统中可见
    const transactionsCollection = db.collection('transactions');

    // 检查是否已有胡姐的记录
    const existingTransaction = await transactionsCollection.findOne({ registrant: '胡姐' });

    if (existingTransaction) {
      console.log('\n📊 登记员"胡姐"在交易记录中已存在');
      const count = await transactionsCollection.countDocuments({ registrant: '胡姐' });
      console.log(`   当前记录数: ${count} 条`);
    } else {
      // 创建一条初始化记录
      const numericId = Date.now();
      const initTransaction = {
        id: numericId,
        type: 'expense',
        amount: 0.01,
        date: new Date(),
        content: '系统初始化记录 - 登记员账户创建',
        registrant: '胡姐',
        timestamp: new Date(),
        __v: 0
      };

      const result = await transactionsCollection.insertOne(initTransaction);

      console.log('\n✅ 成功创建初始化交易记录');
      console.log(`   交易ID: ${result.insertedId}`);
      console.log(`   登记员: 胡姐`);
      console.log(`   类型: 系统初始化`);
      console.log(`   金额: ¥0.01 (可后续删除)`);
    }

    // 验证添加结果
    console.log('\n🔍 验证添加结果...\n');
    const registrantStats = await transactionsCollection.aggregate([
      {
        $group: {
          _id: '$registrant',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]).toArray();

    console.log('📋 当前所有登记员:');
    registrantStats.forEach((stat, index) => {
      const isNew = stat._id === '胡姐' ? ' ⭐ (新增)' : '';
      console.log(`   ${index + 1}. ${stat._id} - ${stat.count}条记录${isNew}`);
    });

  } catch (error) {
    console.error('❌ 操作失败:', error);
  } finally {
    await client.close();
    console.log('\n✅ 操作完成');
  }
}

addRegistrant();
