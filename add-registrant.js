const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'wuhancaiwu';
const registrantName = (process.argv[2] || '').trim();

if (!uri) {
  throw new Error('请先设置环境变量 MONGODB_URI');
}

if (!registrantName) {
  throw new Error('请提供登记员名称，例如：node add-registrant.js 屈维涛');
}

async function addRegistrant() {
  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const registrantsCollection = db.collection('registrants');

    const result = await registrantsCollection.updateOne(
      { name: registrantName },
      {
        $setOnInsert: {
          name: registrantName,
          createdAt: new Date(),
          __v: 0
        }
      },
      { upsert: true }
    );

    const registrant = await registrantsCollection.findOne({ name: registrantName });
    const total = await registrantsCollection.countDocuments();

    console.log('✅ 登记员保存完成');
    console.log(`数据库: ${dbName}`);
    console.log(`姓名: ${registrantName}`);
    console.log(`新增: ${result.upsertedCount > 0 ? '是' : '否（已存在）'}`);
    console.log(`创建时间: ${registrant?.createdAt?.toISOString?.() || '未知'}`);
    console.log(`当前独立登记员总数: ${total}`);
  } catch (error) {
    console.error('❌ 保存登记员失败:', error);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

addRegistrant();
