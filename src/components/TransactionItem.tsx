'use client';

import { useState } from 'react';
import { TransactionDisplay } from '@/lib/types';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatAmount, formatDate, getTransactionTypeName, getTransactionTypeClass, getTransactionTypeBgClass, truncateText, isValidBase64Image } from '@/utils/format';
import OptimizedImage from '@/components/OptimizedImage';
import { Trash2, AlertTriangle } from 'lucide-react';

interface TransactionItemProps {
  transaction: TransactionDisplay;
  showImages?: boolean;
  onDelete?: (transaction: TransactionDisplay) => void;
}

export default function TransactionItem({ transaction, showImages = true, onDelete }: TransactionItemProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const hasPaymentImage = isValidBase64Image(transaction.paymentImage) || transaction.hasPaymentImage === true;
  const hasChatImage = isValidBase64Image(transaction.chatImage) || transaction.hasChatImage === true;

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!onDelete) return;

    setIsDeleting(true);
    try {
      await onDelete(transaction);
      setShowDeleteConfirm(false);
    } catch (error) {
      console.error('删除失败:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
  };

  return (
    <Card className={`transition-all hover:shadow-md ${getTransactionTypeBgClass(transaction.type)}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          {/* 左侧信息 */}
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <span className={`text-lg font-bold ${getTransactionTypeClass(transaction.type)}`}>
                {transaction.type === 'income' ? '+' : '-'}{formatAmount(transaction.amount)}
              </span>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getTransactionTypeBgClass(transaction.type)} ${getTransactionTypeClass(transaction.type)}`}>
                {getTransactionTypeName(transaction.type)}
              </span>
            </div>
            
            <div className="space-y-1 text-sm text-gray-600">
              <div className="font-medium text-gray-900">
                {truncateText(transaction.content, 50)}
              </div>
              <div className="flex items-center gap-4">
                <span>登记员: {transaction.registrant}</span>
                <span>日期: {formatDate(transaction.date)}</span>
              </div>
            </div>

            {/* 图片展示区域 */}
            {showImages && (hasPaymentImage || hasChatImage) && (
              <div className="flex items-start gap-4 mt-3">
                {hasPaymentImage && (
                  <OptimizedImage
                    src={transaction.paymentImage}
                    alt={`${transaction.content} - 支付凭证`}
                    type="payment"
                  />
                )}
                {hasChatImage && (
                  <OptimizedImage
                    src={transaction.chatImage}
                    alt={`${transaction.content} - 聊天记录`}
                    type="chat"
                  />
                )}
              </div>
            )}
          </div>

          {/* 右侧操作区域 */}
          <div className="flex flex-col items-end gap-2 ml-4">
            <div className="text-xs text-gray-400">
              ID: {transaction.id}
            </div>

            {/* 删除按钮 */}
            {onDelete && (
              <div className="flex gap-1">
                {!showDeleteConfirm ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDeleteClick}
                    className="h-7 px-2 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                    disabled={isDeleting}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                ) : (
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDeleteConfirm}
                      disabled={isDeleting}
                      className="h-7 px-2 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200"
                    >
                      {isDeleting ? (
                        <div className="h-3 w-3 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
                      ) : (
                        <AlertTriangle className="h-3 w-3" />
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleDeleteCancel}
                      disabled={isDeleting}
                      className="h-7 px-2 text-gray-600 hover:text-gray-700 hover:bg-gray-50"
                    >
                      ✕
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
