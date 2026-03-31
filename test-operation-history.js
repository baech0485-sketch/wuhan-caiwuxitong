// 测试操作历史记录功能
const { MongoClient } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || 'wuhancaiwu';

if (!MONGODB_URI) {
  throw new Error('请先设置环境变量 MONGODB_URI');
}

async function testOperationHistory() {
  const client = new MongoClient(MONGODB_URI);
  
  try {
    await client.connect();
    console.log('✅ 连接到MongoDB成功');
    
    const db = client.db(MONGODB_DB);
    const operationHistoriesCollection = db.collection('operationhistories');
    
    // 查询最近的操作历史记录
    console.log('\n📋 查询最近的操作历史记录...');
    const recentLogs = await operationHistoriesCollection
      .find({})
      .sort({ timestamp: -1 })
      .limit(10)
      .toArray();
    
    console.log(`找到 ${recentLogs.length} 条操作历史记录:`);
    
    recentLogs.forEach((log, index) => {
      console.log(`\n${index + 1}. 操作类型: ${log.operation}`);
      console.log(`   时间戳: ${log.timestamp}`);
      console.log(`   详细信息: ${typeof log.details === 'string' ? log.details : JSON.stringify(log.details)}`);
      
      // 尝试解析details
      if (typeof log.details === 'string') {
        try {
          const parsed = JSON.parse(log.details);
          console.log(`   解析后详情: 类型=${parsed.type}, 金额=${parsed.amount}, 内容=${parsed.content}, 登记员=${parsed.registrant}`);
        } catch (e) {
          console.log(`   详情解析失败: ${e.message}`);
        }
      }
    });
    
    // 查询今天的操作记录
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    console.log('\n📅 查询今天的操作记录...');
    const todayLogs = await operationHistoriesCollection
      .find({
        timestamp: {
          $gte: today,
          $lt: tomorrow
        }
      })
      .sort({ timestamp: -1 })
      .toArray();
    
    console.log(`今天共有 ${todayLogs.length} 条操作记录:`);
    todayLogs.forEach((log, index) => {
      console.log(`${index + 1}. ${log.operation} - ${log.timestamp.toLocaleString()}`);
    });
    
    // 检查特定的收入记录
    console.log('\n🔍 查询包含"核销"的操作记录...');
    const searchLogs = await operationHistoriesCollection
      .find({
        $or: [
          { 'details': { $regex: '核销', $options: 'i' } },
          { 'details': { $regex: '徐晓辉', $options: 'i' } },
          { 'details': { $regex: '陈钰琳', $options: 'i' } }
        ]
      })
      .sort({ timestamp: -1 })
      .toArray();
    
    console.log(`找到 ${searchLogs.length} 条相关记录:`);
    searchLogs.forEach((log, index) => {
      console.log(`${index + 1}. ${log.operation} - ${log.timestamp.toLocaleString()}`);
      console.log(`   详情: ${log.details}`);
    });
    
  } catch (error) {
    console.error('❌ 测试失败:', error);
  } finally {
    await client.close();
    console.log('\n✅ 数据库连接已关闭');
  }
}

// 运行测试
testOperationHistory().catch(console.error);
