import { MongoClient, Db, Collection } from 'mongodb';
import { Transaction, Registrant, OperationHistory } from './types';

// MongoDB连接配置
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB = process.env.MONGODB_DB || 'wuhancaiwu';

if (!MONGODB_URI) {
  throw new Error('请在环境变量中设置 MONGODB_URI');
}

// 通过初始化阶段校验后，将类型收窄为string，避免后续出现string | undefined
const MONGODB_URI_SAFE: string = MONGODB_URI;

// 全局变量，用于缓存数据库连接
let cachedClient: MongoClient | null = null;
let cachedDb: Db | null = null;

// 连接到MongoDB数据库
export async function connectToDatabase(): Promise<{ client: MongoClient; db: Db }> {
  // 如果已有缓存连接，直接返回
  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }

  try {
    // 创建新的MongoDB客户端连接
    const client = new MongoClient(MONGODB_URI_SAFE, {
      maxPoolSize: 10, // 连接池大小
      serverSelectionTimeoutMS: 5000, // 服务器选择超时
      socketTimeoutMS: 45000, // Socket超时
    });

    // 连接到数据库
    await client.connect();
    const db = client.db(MONGODB_DB);

    // 缓存连接
    cachedClient = client;
    cachedDb = db;

    console.log('✅ 成功连接到MongoDB数据库:', MONGODB_DB);
    return { client, db };
  } catch (error) {
    console.error('❌ MongoDB连接失败:', error);
    throw new Error('数据库连接失败');
  }
}

// 获取交易记录集合
export async function getTransactionsCollection(): Promise<Collection<Transaction>> {
  const { db } = await connectToDatabase();
  return db.collection<Transaction>('transactions');
}

// 获取登记员集合
export async function getRegistrantsCollection(): Promise<Collection<Registrant>> {
  const { db } = await connectToDatabase();
  return db.collection<Registrant>('registrants');
}

// 获取操作历史集合
export async function getOperationHistoriesCollection(): Promise<Collection<OperationHistory>> {
  const { db } = await connectToDatabase();
  return db.collection<OperationHistory>('operationhistories');
}

// 关闭数据库连接
export async function closeDatabaseConnection(): Promise<void> {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
    cachedDb = null;
    console.log('🔚 数据库连接已关闭');
  }
}

// 测试数据库连接
export async function testConnection(): Promise<boolean> {
  try {
    const { db } = await connectToDatabase();
    await db.admin().ping();
    console.log('✅ 数据库连接测试成功');
    return true;
  } catch (error) {
    console.error('❌ 数据库连接测试失败:', error);
    return false;
  }
}

// 获取数据库统计信息
export async function getDatabaseStats() {
  try {
    const { db } = await connectToDatabase();
    const collections = await db.listCollections().toArray();
    
    const stats = {
      databaseName: MONGODB_DB,
      collections: [] as Array<{ name: string; count: number }>,
      totalSize: 0
    };

    for (const collection of collections) {
      const coll = db.collection(collection.name);
      const count = await coll.countDocuments();
      stats.collections.push({
        name: collection.name,
        count
      });
    }

    return stats;
  } catch (error) {
    console.error('❌ 获取数据库统计信息失败:', error);
    throw error;
  }
}
