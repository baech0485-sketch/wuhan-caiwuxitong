import { format } from 'date-fns';
import { TransactionType } from '@/lib/types';

// 格式化金额显示
export function formatAmount(amount: number): string {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    minimumFractionDigits: 2
  }).format(amount);
}

// 格式化日期显示
export function formatDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, 'yyyy-MM-dd HH:mm');
}

// 格式化简短日期
export function formatShortDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, 'MM-dd');
}

// 获取交易类型中文名称
export function getTransactionTypeName(type: TransactionType): string {
  return type === 'income' ? '收入' : '支出';
}

// 获取交易类型样式类名
export function getTransactionTypeClass(type: TransactionType): string {
  return type === 'income' ? 'income-text' : 'expense-text';
}

// 获取交易类型背景样式类名
export function getTransactionTypeBgClass(type: TransactionType): string {
  return type === 'income' ? 'income-bg' : 'expense-bg';
}

// 截取长文本
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

// 检查是否为base64图片
export function isValidBase64Image(str?: string): boolean {
  if (!str) return false;
  return str.startsWith('data:image/') && str.includes('base64,');
}

// 格式化文件大小
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}