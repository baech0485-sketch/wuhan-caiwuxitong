'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { TransactionDisplay } from '@/lib/types';
import { ExportManager } from '@/utils/export';
import { Download, FileSpreadsheet, FileText, Braces, FileX, Loader2, CheckCircle, AlertCircle, Filter, BarChart3 } from 'lucide-react';

interface ExportControlsProps {
  currentPageData: TransactionDisplay[];
  currentFilters?: any;
  totalCount?: number;
  disabled?: boolean;
}

export default function ExportControls({ 
  currentPageData, 
  currentFilters,
  totalCount, 
  disabled = false 
}: ExportControlsProps) {
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [exportMessage, setExportMessage] = useState('');
  const [exportType, setExportType] = useState<'current' | 'filtered' | 'all' | 'stats'>('current');

  // 导出当前页面数据
  const handleExportCurrentPage = async (format: 'csv' | 'excel' | 'json' | 'pdf') => {
    if (currentPageData.length === 0) {
      setExportStatus('error');
      setExportMessage('当前页面没有数据可以导出');
      setTimeout(() => setExportStatus('idle'), 3000);
      return;
    }

    setIsExporting(true);
    setExportStatus('idle');

    try {
      await ExportManager.exportCurrentPageData(currentPageData, format);
      setExportStatus('success');
      setExportMessage(`成功导出 ${currentPageData.length} 条记录`);
      setTimeout(() => setExportStatus('idle'), 3000);
    } catch (error) {
      setExportStatus('error');
      setExportMessage(error instanceof Error ? error.message : '导出失败');
      setTimeout(() => setExportStatus('idle'), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  // 导出筛选数据
  const handleExportFiltered = async (format: 'csv' | 'excel' | 'json' | 'pdf') => {
    setIsExporting(true);
    setExportStatus('idle');

    try {
      const exportedCount = await ExportManager.exportFilteredData(currentFilters || {}, format);
      setExportStatus('success');
      setExportMessage(`成功导出筛选结果 ${exportedCount} 条记录`);
      setTimeout(() => setExportStatus('idle'), 3000);
    } catch (error) {
      setExportStatus('error');
      setExportMessage(error instanceof Error ? error.message : '导出失败');
      setTimeout(() => setExportStatus('idle'), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  // 导出全部数据
  const handleExportAllData = async (format: 'csv' | 'excel' | 'json' | 'pdf') => {
    setIsExporting(true);
    setExportStatus('idle');

    try {
      const exportedCount = await ExportManager.exportAllData('/api/transactions', format);
      setExportStatus('success');
      setExportMessage(`成功导出全部 ${exportedCount} 条记录`);
      setTimeout(() => setExportStatus('idle'), 3000);
    } catch (error) {
      setExportStatus('error');
      setExportMessage(error instanceof Error ? error.message : '导出失败');
      setTimeout(() => setExportStatus('idle'), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  // 导出统计数据
  const handleExportStatistics = async () => {
    setIsExporting(true);
    setExportStatus('idle');

    try {
      await ExportManager.exportStatistics(undefined, 'csv');
      setExportStatus('success');
      setExportMessage('成功导出统计数据');
      setTimeout(() => setExportStatus('idle'), 3000);
    } catch (error) {
      setExportStatus('error');
      setExportMessage(error instanceof Error ? error.message : '导出失败');
      setTimeout(() => setExportStatus('idle'), 3000);
    } finally {
      setIsExporting(false);
    }
  };

  const getFormatIcon = (format: string) => {
    switch (format) {
      case 'csv':
        return <FileText className="w-4 h-4" />;
      case 'excel':
        return <FileSpreadsheet className="w-4 h-4" />;
      case 'json':
        return <Braces className="w-4 h-4" />;
      case 'pdf':
        return <FileX className="w-4 h-4" />;
      case 'stats':
        return <BarChart3 className="w-4 h-4" />;
      default:
        return <Download className="w-4 h-4" />;
    }
  };

  const getFormatDescription = (format: string) => {
    switch (format) {
      case 'csv':
        return '适合在Excel中打开，体积小';
      case 'excel':
        return '完整的Excel格式，包含样式';
      case 'json':
        return '程序化数据格式，便于处理';
      case 'pdf':
        return '打印友好的报表格式';
      default:
        return '';
    }
  };

  // 根据导出类型获取处理函数
  const getExportHandler = (format: 'csv' | 'excel' | 'json' | 'pdf') => {
    switch (exportType) {
      case 'current':
        return () => handleExportCurrentPage(format);
      case 'filtered':
        return () => handleExportFiltered(format);
      case 'all':
        return () => handleExportAllData(format);
      case 'stats':
        return handleExportStatistics;
      default:
        return () => handleExportCurrentPage(format);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="w-5 h-5" />
          数据导出
        </CardTitle>
        <CardDescription>
          将财务记录导出为不同格式的文件
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 导出类型选择 */}
        <div>
          <h3 className="font-medium text-gray-900 mb-3">导出类型</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <Button
              variant={exportType === 'current' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setExportType('current')}
              disabled={isExporting}
              className="flex items-center gap-2"
            >
              <Download className="w-3 h-3" />
              当前页面
            </Button>
            <Button
              variant={exportType === 'filtered' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setExportType('filtered')}
              disabled={isExporting}
              className="flex items-center gap-2"
            >
              <Filter className="w-3 h-3" />
              筛选结果
            </Button>
            <Button
              variant={exportType === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setExportType('all')}
              disabled={isExporting}
              className="flex items-center gap-2"
            >
              <FileSpreadsheet className="w-3 h-3" />
              全部数据
            </Button>
            <Button
              variant={exportType === 'stats' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setExportType('stats')}
              disabled={isExporting}
              className="flex items-center gap-2"
            >
              <BarChart3 className="w-3 h-3" />
              统计报表
            </Button>
          </div>
        </div>
        {/* 导出状态提示 */}
        {exportStatus !== 'idle' && (
          <div className={`p-3 rounded-lg flex items-center gap-2 ${
            exportStatus === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 
            'bg-red-50 text-red-800 border border-red-200'
          }`}>
            {exportStatus === 'success' ? (
              <CheckCircle className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            <span className="text-sm">{exportMessage}</span>
          </div>
        )}

        {/* 导出格式选择 */}
        <div>
          <h3 className="font-medium text-gray-900 mb-3">
            {exportType === 'current' && `导出当前页面 (${currentPageData.length} 条)`}
            {exportType === 'filtered' && '导出筛选结果'}
            {exportType === 'all' && `导出全部数据 (${totalCount || '所有'} 条)`}
            {exportType === 'stats' && '导出统计报表'}
          </h3>
          
          {exportType === 'stats' ? (
            // 统计报表导出
            <div className="grid grid-cols-1 gap-3">
              <Button
                variant="default"
                className="w-full h-auto p-4 flex items-center justify-center gap-2"
                onClick={handleExportStatistics}
                disabled={disabled || isExporting}
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <BarChart3 className="w-4 h-4" />
                )}
                <span className="font-medium">导出统计报表 (CSV)</span>
              </Button>
              <p className="text-xs text-gray-600 text-center">
                包含收支汇总、月度统计等关键指标
              </p>
            </div>
          ) : (
            // 常规数据导出
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {['csv', 'excel', 'json', 'pdf'].map((format) => (
                <div key={format} className="space-y-2">
                  <Button
                    variant={exportType === 'current' ? 'outline' : 'default'}
                    className="w-full h-auto p-4 flex flex-col items-center gap-2"
                    onClick={getExportHandler(format as 'csv' | 'excel' | 'json' | 'pdf')}
                    disabled={disabled || isExporting || (exportType === 'current' && currentPageData.length === 0)}
                  >
                    {isExporting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      getFormatIcon(format)
                    )}
                    <span className="font-medium">{format.toUpperCase()}</span>
                  </Button>
                  <p className="text-xs text-gray-600 text-center">
                    {getFormatDescription(format)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 使用说明 */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">使用说明</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• <strong>CSV格式</strong>：兼容性最好，可在Excel、Numbers等软件中打开</li>
            <li>• <strong>Excel格式</strong>：包含格式化样式，在Excel中显示效果最佳</li>
            <li>• <strong>JSON格式</strong>：适合程序员使用，便于数据处理和分析</li>
            <li>• <strong>PDF格式</strong>：打印友好的报表格式，适合存档和分享</li>
            <li>• <strong>筛选结果</strong>：导出当前筛选条件下的所有数据</li>
            <li>• <strong>统计报表</strong>：导出财务汇总统计和月度对比数据</li>
            <li>• 导出文件不包含图片数据，以控制文件大小</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}