'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { X, History, ChevronLeft, ChevronRight, Loader2, Filter } from 'lucide-react';
import { formatDate } from '@/utils/format';

interface OperationLog {
  _id: string;
  type: string;
  date: string;
  details: string;
  parsedDetails?: any;
  __v: number;
}

interface OperationHistoryResponse {
  logs: OperationLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  availableTypes: string[];
}

interface OperationHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function OperationHistoryModal({ isOpen, onClose }: OperationHistoryModalProps) {
  const [data, setData] = useState<OperationHistoryResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedType, setSelectedType] = useState('all');

  const fetchOperationLogs = async (page: number = 1, type: string = 'all') => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '20',
        ...(type !== 'all' && { type })
      });

      const response = await fetch(`/api/operation-logs?${params}`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
      } else {
        console.error('获取操作日志失败:', result.message);
      }
    } catch (error) {
      console.error('获取操作日志失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchOperationLogs(currentPage, selectedType);
    }
  }, [isOpen, currentPage, selectedType]);

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleTypeChange = (type: string) => {
    setSelectedType(type);
    setCurrentPage(1);
  };

  const getOperationTypeName = (type: string) => {
    const typeNames: Record<string, string> = {
      // 中文类型（新格式）
      '新增交易': '新增交易',
      '删除交易': '删除交易',
      '更新交易': '更新交易',
      '新增登记员': '新增登记员',
      '删除登记员': '删除登记员',
      '系统备份': '系统备份',
      '数据导出': '数据导出',
      '用户登录': '用户登录',
      '用户登出': '用户登出',
      // 英文类型（旧格式）
      'new_registrant': '新增登记员',
      'new_transaction': '新增交易',
      'update_transaction': '更新交易',
      'delete_transaction': '删除交易',
      'delete_registrant': '删除登记员',
      'clean_registrants': '清理登记员',
      'system_backup': '系统备份',
      'data_export': '数据导出',
      'user_login': '用户登录',
      'user_logout': '用户登出'
    };
    return typeNames[type] || type;
  };

  const formatOperationDetails = (log: OperationLog) => {
    if (log.parsedDetails && typeof log.parsedDetails === 'object') {
      // 处理新格式的详细信息（JSON格式）
      const details = log.parsedDetails;
      const parts: string[] = [];

      if (details.type) parts.push(`类型: ${details.type}`);
      if (details.amount) parts.push(`金额: ¥${details.amount}`);
      if (details.content) parts.push(`内容: ${details.content}`);
      if (details.registrant) parts.push(`登记员: ${details.registrant}`);
      if (details.date) parts.push(`日期: ${details.date}`);
      if (details.transactionId) parts.push(`交易ID: ${details.transactionId.slice(-8)}`);

      return parts.join(', ');
    }

    // 处理旧格式的详细信息（字符串格式）
    const details = log.details;
    if (details.includes('[object Object]')) {
      return '详细信息格式异常';
    }

    // 尝试解析字符串中的信息并格式化
    if (details.includes('type:') && details.includes('amount:')) {
      // 替换英文字段为中文
      return details
        .replace(/type:\s*expense/g, '类型: 支出')
        .replace(/type:\s*income/g, '类型: 收入')
        .replace(/type:\s*支出/g, '类型: 支出')
        .replace(/type:\s*收入/g, '类型: 收入')
        .replace(/amount:/g, '金额: ¥')
        .replace(/description:/g, '内容:')
        .replace(/content:/g, '内容:')
        .replace(/registrant:/g, '登记员:')
        .replace(/date:/g, '日期:')
        .replace(/transactionId:/g, '交易ID:');
    }

    return details;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-blue-600" />
            <div>
              <CardTitle>操作历史记录</CardTitle>
              <CardDescription>
                查看系统中所有的操作记录和变更历史
              </CardDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* 筛选器 */}
          {data?.availableTypes && (
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">筛选类型:</span>
              <Button
                variant={selectedType === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleTypeChange('all')}
              >
                全部
              </Button>
              {data.availableTypes.map(type => (
                <Button
                  key={type}
                  variant={selectedType === type ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => handleTypeChange(type)}
                >
                  {getOperationTypeName(type)}
                </Button>
              ))}
            </div>
          )}

          {/* 操作日志列表 */}
          <div className="max-h-96 overflow-y-auto space-y-2">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                <span className="ml-2 text-gray-600">加载中...</span>
              </div>
            ) : data?.logs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                暂无操作记录
              </div>
            ) : (
              data?.logs.map(log => (
                <div
                  key={log._id}
                  className="border rounded-lg p-3 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {getOperationTypeName(log.type)}
                        </span>
                        <span className="text-sm text-gray-500">
                          {formatDate(log.date)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-700">
                        {formatOperationDetails(log)}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 分页控制 */}
          {data?.pagination && data.pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t">
              <div className="text-sm text-gray-600">
                第 {data.pagination.page} 页，共 {data.pagination.totalPages} 页
                （总计 {data.pagination.total} 条记录）
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage - 1)}
                  disabled={!data.pagination.hasPrev || loading}
                >
                  <ChevronLeft className="h-4 w-4" />
                  上一页
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(currentPage + 1)}
                  disabled={!data.pagination.hasNext || loading}
                >
                  下一页
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
