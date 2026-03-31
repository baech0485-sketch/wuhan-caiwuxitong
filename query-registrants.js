const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = 'wuhancaiwu';

if (!uri) {
  throw new Error('请先设置环境变量 MONGODB_URI');
}

async function queryRegistrants() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log('✅ 成功连接到MongoDB数据库\n');

    const db = client.db(dbName);
    const collection = db.collection('transactions');

    // 统计登记员信息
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
        $sort: { count: -1 }
      }
    ]).toArray();

    console.log('📊 登记员统计信息:\n');
    console.log('═══════════════════════════════════════════════════════════════════════');
    console.log(`共有 ${registrantStats.length} 位登记员\n`);

    registrantStats.forEach((stat, index) => {
      console.log(`${index + 1}. 登记员: ${stat._id}`);
      console.log(`   总记录数: ${stat.count} 条`);
      console.log(`   总金额: ¥${stat.totalAmount.toFixed(2)}`);
      console.log(`   收入记录: ${stat.incomeCount} 条`);
      console.log(`   支出记录: ${stat.expenseCount} 条`);
      console.log(`   最后一笔: ${stat.lastTransaction.toISOString().split('T')[0]}`);
      console.log('───────────────────────────────────────────────────────────────────────');
    });

    // 只显示登记员名单
    console.log('\n📋 登记员名单:');
    const registrantNames = registrantStats.map(stat => stat._id);
    registrantNames.forEach((name, index) => {
      console.log(`   ${index + 1}. ${name}`);
    });

  } catch (error) {
    console.error('❌ 查询失败:', error);
  } finally {
    await client.close();
    console.log('\n✅ 查询完成');
  }
}

queryRegistrants();
