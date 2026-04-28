const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'wuhancaiwu';

if (!uri) {
  throw new Error('请先设置环境变量 MONGODB_URI');
}

function buildEmptyStats(name) {
  return {
    name,
    count: 0,
    totalAmount: 0,
    incomeCount: 0,
    expenseCount: 0,
    lastTransaction: null
  };
}

async function queryRegistrants() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const registrantsCollection = db.collection('registrants');
    const transactionsCollection = db.collection('transactions');

    const [registrants, transactionStats] = await Promise.all([
      registrantsCollection.find({}, { projection: { name: 1, createdAt: 1 } }).toArray(),
      transactionsCollection.aggregate([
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
            count: 1,
            totalAmount: 1,
            incomeCount: 1,
            expenseCount: 1,
            lastTransaction: 1
          }
        }
      ]).toArray()
    ]);

    const registeredNames = registrants
      .map(item => (item.name || '').trim())
      .filter(Boolean);
    const transactionMap = new Map(
      transactionStats
        .filter(item => item.name && item.name.trim())
        .map(item => [item.name.trim(), item])
    );

    const allNames = Array.from(new Set([
      ...registeredNames,
      ...Array.from(transactionMap.keys())
    ]));

    const rows = allNames
      .map(name => {
        const stats = transactionMap.get(name);
        return stats ? stats : buildEmptyStats(name);
      })
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));

    console.log(`📊 独立登记员统计 (${dbName})\n`);
    rows.forEach((row, index) => {
      console.log(`${index + 1}. ${row.name}`);
      console.log(`   交易记录: ${row.count} 条`);
      console.log(`   总金额: ¥${Number(row.totalAmount || 0).toFixed(2)}`);
      console.log(`   收入记录: ${row.incomeCount || 0} 条`);
      console.log(`   支出记录: ${row.expenseCount || 0} 条`);
      console.log(`   最后一笔: ${row.lastTransaction ? new Date(row.lastTransaction).toISOString().split('T')[0] : '暂无'}`);
      console.log('───────────────────────────────────────────────────────────────────────');
    });
  } catch (error) {
    console.error('❌ 查询失败:', error);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

queryRegistrants();
