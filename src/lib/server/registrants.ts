import 'server-only';

import { getRegistrantsCollection, getTransactionsCollection } from '@/lib/mongodb';
import {
  CreateRegistrantInput,
  Registrant,
  RegistrantListData,
  RegistrantStatsItem
} from '@/lib/types';

function normalizeRegistrantName(name: string | undefined): string {
  return (name || '').trim();
}

function buildEmptyStats(name: string): RegistrantStatsItem {
  return {
    name,
    count: 0,
    totalAmount: 0,
    avgAmount: 0,
    incomeCount: 0,
    expenseCount: 0,
    lastTransaction: null
  };
}

async function getTransactionStats(): Promise<RegistrantStatsItem[]> {
  const collection = await getTransactionsCollection();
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
      $project: {
        _id: 0,
        name: '$_id',
        count: '$count',
        totalAmount: '$totalAmount',
        avgAmount: { $divide: ['$totalAmount', '$count'] },
        incomeCount: '$incomeCount',
        expenseCount: '$expenseCount',
        lastTransaction: '$lastTransaction'
      }
    }
  ]).toArray();

  return registrantStats
    .filter(item => normalizeRegistrantName(item.name))
    .map(item => ({
      name: normalizeRegistrantName(item.name),
      count: item.count || 0,
      totalAmount: item.totalAmount || 0,
      avgAmount: item.avgAmount || 0,
      incomeCount: item.incomeCount || 0,
      expenseCount: item.expenseCount || 0,
      lastTransaction: item.lastTransaction || null
    }));
}

async function getRegisteredNames(): Promise<string[]> {
  const collection = await getRegistrantsCollection();
  const registrants = await collection
    .find({}, { projection: { name: 1 } })
    .sort({ createdAt: 1, _id: 1 })
    .toArray();

  return registrants
    .map(item => normalizeRegistrantName(item.name))
    .filter(Boolean);
}

export async function getRegistrantListData(): Promise<RegistrantListData> {
  const [registeredNames, transactionStats] = await Promise.all([
    getRegisteredNames(),
    getTransactionStats()
  ]);

  const statsByName = new Map(transactionStats.map(item => [item.name, item]));
  const allNames = Array.from(
    new Set([...registeredNames, ...transactionStats.map(item => item.name)])
  ).filter(Boolean);

  const stats = allNames
    .map(name => statsByName.get(name) || buildEmptyStats(name))
    .sort((left, right) => {
      if (right.count !== left.count) {
        return right.count - left.count;
      }
      return left.name.localeCompare(right.name, 'zh-CN');
    });

  return {
    registrants: stats.map(item => item.name),
    stats
  };
}

export async function createRegistrant(input: CreateRegistrantInput): Promise<Registrant> {
  const name = normalizeRegistrantName(input.name);
  if (!name) {
    throw new Error('登记员名称不能为空');
  }

  const collection = await getRegistrantsCollection();
  await collection.updateOne(
    { name },
    {
      $setOnInsert: {
        name,
        createdAt: new Date(),
        __v: 0
      }
    },
    { upsert: true }
  );

  const registrant = await collection.findOne({ name });
  if (!registrant) {
    throw new Error('登记员保存失败');
  }

  return registrant;
}
