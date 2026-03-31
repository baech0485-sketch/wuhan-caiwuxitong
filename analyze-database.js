const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error('请先设置环境变量 MONGODB_URI');
}

async function analyzeCollections(db, collections) {
  console.log('\n📋 数据库中的集合:');
  collections.forEach(collection => {
    console.log(`- ${collection.name}`);
  });
  
  // 分析每个集合的数据结构
  for (const collection of collections) {
    const collectionName = collection.name;
    console.log(`\n🔍 分析集合: ${collectionName}`);
    
    const coll = db.collection(collectionName);
    const count = await coll.countDocuments();
    console.log(`   总记录数: ${count}`);
    
    if (count > 0) {
      // 获取样本数据
      const samples = await coll.find({}).limit(3).toArray();
      console.log('   样本数据结构:');
      
      if (samples.length > 0) {
        const firstSample = samples[0];
        console.log('   字段列表:');
        Object.keys(firstSample).forEach(key => {
          const value = firstSample[key];
          const type = typeof value;
          console.log(`   - ${key}: ${type} ${Array.isArray(value) ? '(数组)' : ''}`);
        });
        
        // 检查图片字段使用情况
        if (firstSample.paymentImage !== undefined || firstSample.chatImage !== undefined) {
          console.log('\n   📸 图片字段使用情况:');
          
          // 统计 paymentImage 使用情况
          const paymentImageCount = await coll.countDocuments({ paymentImage: { $exists: true, $ne: null, $ne: "" } });
          const paymentImagePercent = ((paymentImageCount / count) * 100).toFixed(1);
          console.log(`   - paymentImage: ${paymentImageCount}/${count} (${paymentImagePercent}%)`);
          
          // 统计 chatImage 使用情况
          const chatImageCount = await coll.countDocuments({ chatImage: { $exists: true, $ne: null, $ne: "" } });
          const chatImagePercent = ((chatImageCount / count) * 100).toFixed(1);
          console.log(`   - chatImage: ${chatImageCount}/${count} (${chatImagePercent}%)`);
        }
        
        console.log('\n   示例记录:');
        console.log(JSON.stringify(firstSample, null, 2));
      }
    }
  }
}

async function analyzeDatabase() {
  const client = new MongoClient(uri);
  
  try {
    await client.connect();
    console.log('✅ 成功连接到MongoDB数据库');
    
    // 获取所有数据库
    const admin = client.db().admin();
    const databases = await admin.listDatabases();
    console.log('\n🗄️ 服务器上的数据库:');
    databases.databases.forEach(db => {
      console.log(`- ${db.name} (大小: ${(db.sizeOnDisk / 1024 / 1024).toFixed(2)}MB)`);
    });
    
    // 尝试连接到可能的数据库名称
    const possibleDbNames = ['wuhancaiwu', 'finance', 'financial', 'accounting', 'admin', 'test'];
    
    for (const dbName of possibleDbNames) {
      console.log(`\n🔍 尝试连接数据库: ${dbName}`);
      const db = client.db(dbName);
      
      try {
        const collections = await db.listCollections().toArray();
        if (collections.length > 0) {
          console.log(`✅ 找到数据库 ${dbName}，包含 ${collections.length} 个集合`);
          await analyzeCollections(db, collections);
          return; // 找到有数据的数据库就退出
        }
      } catch (error) {
        console.log(`   ❌ 无法访问数据库 ${dbName}`);
      }
    }
    
    // 如果没有找到，尝试默认数据库
    console.log('\n🔍 尝试默认数据库');
    const db = client.db();
    const collections = await db.listCollections().toArray();
    if (collections.length > 0) {
      await analyzeCollections(db, collections);
    } else {
      console.log('❌ 未找到任何数据集合');
    }
    
  } catch (error) {
    console.error('❌ 数据库连接或分析失败:', error);
  } finally {
    await client.close();
    console.log('\n🔚 数据库连接已关闭');
  }
}

analyzeDatabase();
