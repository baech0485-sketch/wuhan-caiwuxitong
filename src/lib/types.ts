import { ObjectId } from 'mongodb';

// 收支类型枚举
export type TransactionType = 'income' | 'expense';

// 基础交易记录接口
export interface Transaction {
  _id: ObjectId;
  id: number;
  type: TransactionType;
  amount: number;
  date: Date;
  content: string;
  registrant: string;
  paymentImage?: string; // base64图片，可选
  chatImage?: string; // base64图片，可选
  timestamp: Date;
  __v: number;
}

// 前端使用的交易记录接口（转换_id为string）
export interface TransactionDisplay extends Omit<Transaction, '_id'> {
  _id: string;
  hasPaymentImage?: boolean;
  hasChatImage?: boolean;
}

// 创建新交易记录的接口
export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  date: Date;
  content: string;
  registrant: string;
  paymentImage?: string;
  chatImage?: string;
}

// 更新交易记录的接口
export interface UpdateTransactionInput extends Partial<CreateTransactionInput> {
  id: number;
}

// 登记员接口
export interface Registrant {
  _id: ObjectId;
  name: string;
  createdAt: Date;
  __v: number;
}

export interface CreateRegistrantInput {
  name: string;
}

export interface RegistrantStatsItem {
  name: string;
  count: number;
  totalAmount: number;
  avgAmount: number;
  incomeCount: number;
  expenseCount: number;
  lastTransaction?: Date | null;
}

export interface RegistrantListData {
  registrants: string[];
  stats: RegistrantStatsItem[];
}

// 操作历史接口
export interface OperationHistory {
  _id?: ObjectId;
  operation: string;
  timestamp: Date;
  userId?: string;
  details?: string | Record<string, any>; // 支持字符串和对象类型
  __v: number;
}

// 统计数据接口
export interface FinanceStats {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  transactionCount: number;
  avgTransaction: number;
  monthlyStats: MonthlyStats[];
}

// 月度统计接口
export interface MonthlyStats {
  month: string;
  income: number;
  expense: number;
  balance: number;
  count: number;
}

// 图表数据接口
export interface ChartData {
  name: string;
  income: number;
  expense: number;
  balance: number;
}

// 日期筛选接口
export interface DateFilter {
  startDate?: Date;
  endDate?: Date;
}

// API响应接口
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// 分页接口
export interface PaginationOptions {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// 认证相关类型
export interface AuthState {
  isAuthenticated: boolean;
  loading: boolean;
}

export interface AuthContextType extends AuthState {
  login: (accessCode: string) => Promise<boolean>;
  logout: () => Promise<void>;
}
