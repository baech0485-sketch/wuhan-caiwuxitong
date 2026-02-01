'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreateTransactionInput, ApiResponse, TransactionDisplay } from '@/lib/types';
import { X, Upload, Loader2, CheckCircle } from 'lucide-react';

interface AddTransactionFormProps {
  onClose: () => void;
  onSuccess: (transaction: TransactionDisplay) => void;
  registrants: string[];
}

export default function AddTransactionForm({ onClose, onSuccess, registrants }: AddTransactionFormProps) {
  // 格式化日期为datetime-local输入框所需的格式
  const formatDateForInput = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const [formData, setFormData] = useState<CreateTransactionInput>({
    type: 'expense',
    amount: 0,
    date: new Date(), // 使用当前本地时间
    content: '',
    registrant: '',
    paymentImage: undefined,
    chatImage: undefined
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleInputChange = (field: keyof CreateTransactionInput, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
  };

  // 将图片压缩为 base64（减少上传体积，提升录入与加载速度）
  const compressImageToDataUrl = async (
    file: File,
    options?: { maxSize?: number; quality?: number }
  ): Promise<string> => {
    const maxSize = options?.maxSize ?? 1600; // 最长边像素
    const quality = options?.quality ?? 0.85; // JPEG质量（0-1）

    // 先读取为 DataURL
    const originalDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('文件读取失败'));
      reader.readAsDataURL(file);
    });

    // 加载图片
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('图片解析失败'));
      image.src = originalDataUrl;
    });

    const ratio = Math.min(1, maxSize / img.width, maxSize / img.height);
    const targetWidth = Math.max(1, Math.round(img.width * ratio));
    const targetHeight = Math.max(1, Math.round(img.height * ratio));

    // 不需要压缩就直接返回原图（避免无意义的重编码）
    if (ratio >= 1 && file.type === 'image/jpeg' && file.size <= 800 * 1024) {
      return originalDataUrl;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return originalDataUrl;
    }

    // JPEG不支持透明背景，先铺白底避免黑底
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    return canvas.toDataURL('image/jpeg', quality);
  };

  const handleFileUpload = async (file: File, type: 'paymentImage' | 'chatImage') => {
    return new Promise<string>(async (resolve, reject) => {
      if (file.size > 5 * 1024 * 1024) { // 5MB限制
        reject(new Error('图片大小不能超过5MB'));
        return;
      }

      if (!file.type.startsWith('image/')) {
        reject(new Error('只能上传图片文件'));
        return;
      }

      try {
        // 支付凭证通常需要更清晰一点
        const compressed = await compressImageToDataUrl(file, type === 'paymentImage'
          ? { maxSize: 1800, quality: 0.88 }
          : { maxSize: 1600, quality: 0.85 }
        );
        resolve(compressed);
      } catch (error) {
        reject(error instanceof Error ? error : new Error('图片处理失败'));
      }
    });
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>, type: 'paymentImage' | 'chatImage') => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const base64String = await handleFileUpload(file, type);
      handleInputChange(type, base64String);
    } catch (error) {
      setError(error instanceof Error ? error.message : '图片上传失败');
    }
  };

  const removeImage = (type: 'paymentImage' | 'chatImage') => {
    handleInputChange(type, undefined);
  };

  const validateForm = (): string | null => {
    if (!formData.content.trim()) {
      return '请填写交易内容';
    }
    if (!formData.registrant.trim()) {
      return '请填写登记员';
    }
    if (formData.amount <= 0) {
      return '金额必须大于0';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data: ApiResponse<TransactionDisplay> = await response.json();

      if (data.success && data.data) {
        setSuccess(true);
        setTimeout(() => {
          onSuccess(data.data!);
          onClose();
        }, 1000);
      } else {
        throw new Error(data.error || '创建记录失败');
      }
    } catch (error) {
      console.error('创建交易记录失败:', error);
      setError(error instanceof Error ? error.message : '未知错误');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="p-6 text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-green-700 mb-2">创建成功!</h3>
            <p className="text-gray-600">交易记录已成功添加</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 overflow-y-auto">
      <div className="w-full max-w-2xl mx-4 my-8">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>添加新记录</CardTitle>
                <CardDescription>
                  创建一条新的收支记录
                </CardDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={onClose}
                disabled={loading}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <div className="text-red-800 font-medium">错误</div>
                  <div className="text-red-600 text-sm mt-1">{error}</div>
                </div>
              )}

              {/* 基本信息 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 交易类型 */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    交易类型 <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => handleInputChange('type', e.target.value as 'income' | 'expense')}
                    className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={loading}
                  >
                    <option value="expense">支出</option>
                    <option value="income">收入</option>
                  </select>
                </div>

                {/* 金额 */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    金额 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={formData.amount || ''}
                    onChange={(e) => handleInputChange('amount', parseFloat(e.target.value) || 0)}
                    placeholder="请输入金额"
                    step="0.01"
                    min="0"
                    className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={loading}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 日期 */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    日期 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={formatDateForInput(
                      formData.date instanceof Date ? formData.date : new Date(formData.date)
                    )}
                    onChange={(e) => {
                      // 直接使用用户输入的本地时间
                      const localTime = new Date(e.target.value);
                      handleInputChange('date', localTime);
                    }}
                    className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    disabled={loading}
                    required
                  />
                </div>

                {/* 登记员 */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    登记员 <span className="text-red-500">*</span>
                  </label>
                  {registrants.length > 0 ? (
                    <select
                      value={formData.registrant}
                      onChange={(e) => handleInputChange('registrant', e.target.value)}
                      className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      disabled={loading}
                      required
                    >
                      <option value="">请选择登记员</option>
                      {registrants.map(registrant => (
                        <option key={registrant} value={registrant}>
                          {registrant}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={formData.registrant}
                      onChange={(e) => handleInputChange('registrant', e.target.value)}
                      placeholder="请输入登记员姓名"
                      className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      disabled={loading}
                      required
                    />
                  )}
                </div>
              </div>

              {/* 交易内容 */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  交易内容 <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => handleInputChange('content', e.target.value)}
                  placeholder="请详细描述这笔交易的内容..."
                  rows={3}
                  className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-vertical"
                  disabled={loading}
                  required
                />
              </div>

              {/* 图片上传 */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium">图片上传 (可选)</h3>
                
                {/* 支付凭证 */}
                <div>
                  <label className="block text-sm font-medium mb-2">支付凭证</label>
                  {formData.paymentImage ? (
                    <div className="relative">
                      <img
                        src={formData.paymentImage}
                        alt="支付凭证预览"
                        className="w-32 h-32 object-cover rounded-md border border-gray-300"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => removeImage('paymentImage')}
                        className="absolute -top-2 -right-2"
                        disabled={loading}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-300 rounded-md p-4">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, 'paymentImage')}
                        className="hidden"
                        id="paymentImage"
                        disabled={loading}
                      />
                      <label
                        htmlFor="paymentImage"
                        className="flex flex-col items-center cursor-pointer hover:text-blue-600"
                      >
                        <Upload className="w-8 h-8 mb-2" />
                        <span className="text-sm">点击上传支付凭证</span>
                        <span className="text-xs text-gray-500 mt-1">支持 JPG, PNG, 最大 5MB</span>
                      </label>
                    </div>
                  )}
                </div>

                {/* 聊天记录 */}
                <div>
                  <label className="block text-sm font-medium mb-2">聊天记录</label>
                  {formData.chatImage ? (
                    <div className="relative">
                      <img
                        src={formData.chatImage}
                        alt="聊天记录预览"
                        className="w-32 h-32 object-cover rounded-md border border-gray-300"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => removeImage('chatImage')}
                        className="absolute -top-2 -right-2"
                        disabled={loading}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="border-2 border-dashed border-gray-300 rounded-md p-4">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageUpload(e, 'chatImage')}
                        className="hidden"
                        id="chatImage"
                        disabled={loading}
                      />
                      <label
                        htmlFor="chatImage"
                        className="flex flex-col items-center cursor-pointer hover:text-blue-600"
                      >
                        <Upload className="w-8 h-8 mb-2" />
                        <span className="text-sm">点击上传聊天记录</span>
                        <span className="text-xs text-gray-500 mt-1">支持 JPG, PNG, 最大 5MB</span>
                      </label>
                    </div>
                  )}
                </div>
              </div>

              {/* 提交按钮 */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  disabled={loading}
                >
                  取消
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-2"
                >
                  {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {loading ? '创建中...' : '创建记录'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
