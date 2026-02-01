import { TransactionDisplay } from '@/lib/types';

// ============================================================
// Tauri 2.x API 类型定义
// ============================================================

declare global {
  interface Window {
    __TAURI__?: {
      core: {
        invoke: (cmd: string, args?: unknown, options?: unknown) => Promise<unknown>;
      };
    };
  }
}

/** 文件过滤器 */
interface FileFilter {
  name: string;
  extensions: string[];
}

// ============================================================
// Tauri 环境检测和文件保存工具 (Tauri 2.x API)
// ============================================================

class TauriFileHelper {
  /**
   * 检测是否在 Tauri 环境中运行
   * Tauri 2.x 使用 window.__TAURI__.core.invoke 调用方式
   */
  static isTauriEnvironment(): boolean {
    return typeof window !== 'undefined' &&
           typeof (window as Window).__TAURI__ !== 'undefined' &&
           typeof (window as Window).__TAURI__?.core !== 'undefined' &&
           typeof (window as Window).__TAURI__?.core?.invoke === 'function';
  }

  /**
   * 显示保存文件对话框（Tauri 2.x API - 2参数格式）
   */
  private static async showSaveDialog(
    defaultPath: string,
    title: string,
    filters: FileFilter[]
  ): Promise<string | null> {
    const filePath = await (window as Window).__TAURI__!.core.invoke('plugin:dialog|save', {
      options: {
        defaultPath,
        title,
        filters
      }
    });
    return filePath as string | null;
  }

  /**
   * 写入文件（Tauri 2.x API - 3参数格式）
   * 重要：FS API 必须使用 3 参数格式，否则会报 "unexpected invoke body" 错误
   */
  private static async writeFile(filePath: string, bytes: Uint8Array): Promise<void> {
    await (window as Window).__TAURI__!.core.invoke(
      'plugin:fs|write_file',
      bytes,
      {
        headers: {
          path: encodeURIComponent(filePath),  // 必须编码以支持中文路径
          options: JSON.stringify({})
        }
      }
    );
  }

  /**
   * 使用 Tauri 2.x API 保存文件
   */
  static async saveFile(blob: Blob, defaultFilename: string): Promise<void> {
    if (!this.isTauriEnvironment()) {
      throw new Error('Not in Tauri environment');
    }

    try {
      console.log('[Tauri导出] 开始保存文件:', defaultFilename);
      console.log('[Tauri导出] Blob大小:', (blob.size / 1024).toFixed(2), 'KB');

      // 获取文件扩展名
      const ext = defaultFilename.split('.').pop() || 'txt';
      console.log('[Tauri导出] 文件扩展名:', ext);

      // 显示保存对话框（使用 Tauri 2.x 的 plugin:dialog|save）
      console.log('[Tauri导出] 显示保存对话框...');
      const filePath = await this.showSaveDialog(
        defaultFilename,
        '保存文件',
        [{
          name: this.getFileTypeLabel(ext),
          extensions: [ext]
        }, {
          name: '所有文件',
          extensions: ['*']
        }]
      );

      if (!filePath) {
        console.log('[Tauri导出] 用户取消了保存');
        return;
      }

      console.log('[Tauri导出] 用户选择的保存路径:', filePath);

      // 读取 Blob 内容并转换为 Uint8Array
      console.log('[Tauri导出] 正在读取文件内容...');
      const arrayBuffer = await blob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      console.log('[Tauri导出] 文件内容已转换为二进制数组，大小:', uint8Array.length, '字节');

      // 使用 Tauri 2.x API 写入文件（使用 plugin:fs|write_file）
      console.log('[Tauri导出] 正在写入文件...');
      await this.writeFile(filePath, uint8Array);

      console.log('[Tauri导出] ✅ 文件保存成功!');
      console.log('[Tauri导出] 保存路径:', filePath);

      // 成功提示
      if (typeof window !== 'undefined' && window.alert) {
        window.alert(`文件已成功保存！\n\n保存位置：${filePath}\n文件大小：${(blob.size / 1024).toFixed(2)} KB`);
      }
    } catch (error) {
      console.error('[Tauri导出] ❌ 保存失败:', error);
      console.error('[Tauri导出] 错误详情:', error instanceof Error ? error.stack : error);

      // 错误提示
      const errorMessage = error instanceof Error ? error.message : '未知错误';
      if (typeof window !== 'undefined' && window.alert) {
        window.alert(`文件保存失败！\n\n错误信息：${errorMessage}\n\n请查看控制台获取更多信息`);
      }

      throw new Error(`保存文件失败: ${errorMessage}`);
    }
  }

  // 获取文件类型标签
  static getFileTypeLabel(ext: string): string {
    const labels: Record<string, string> = {
      'csv': 'CSV文件',
      'xls': 'Excel文件',
      'xlsx': 'Excel文件',
      'json': 'JSON文件',
      'pdf': 'PDF文件',
      'txt': '文本文件'
    };
    return labels[ext.toLowerCase()] || '文件';
  }

  // 浏览器环境下载（降级方案）
  static browserDownload(blob: Blob, filename: string): void {
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // 统一的文件保存接口（自动选择Tauri或浏览器方式）
  static async saveFileUniversal(blob: Blob, filename: string): Promise<void> {
    console.log('[导出] 当前环境:', this.isTauriEnvironment() ? 'Tauri' : '浏览器');

    if (this.isTauriEnvironment()) {
      await this.saveFile(blob, filename);
    } else {
      this.browserDownload(blob, filename);
    }
  }
}


// PDF导出工具类
export class PDFExporter {
  static async exportTransactions(transactions: TransactionDisplay[], filename?: string) {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8">
          <title>财务记录报表</title>
          <style>
            body { font-family: 'SimSun', sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .header h1 { color: #2563eb; margin-bottom: 10px; }
            .summary { margin-bottom: 30px; padding: 15px; background: #f8fafc; border-radius: 8px; }
            .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
            .summary-item { text-align: center; }
            .summary-item .value { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
            .summary-item .label { font-size: 14px; color: #6b7280; }
            .income { color: #059669; }
            .expense { color: #dc2626; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #e5e7eb; padding: 8px; text-align: left; font-size: 12px; }
            th { background-color: #f9fafb; font-weight: bold; }
            .number { text-align: right; }
            .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #6b7280; }
            @media print { body { margin: 0; } .header { page-break-after: avoid; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>财务记录报表</h1>
            <p>导出时间：${new Date().toLocaleString('zh-CN')}</p>
          </div>
          <div class="summary">
            <h3>数据概览</h3>
            <div class="summary-grid">
              <div class="summary-item">
                <div class="value">${transactions.length}</div>
                <div class="label">总记录数</div>
              </div>
              <div class="summary-item">
                <div class="value income">¥${transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0).toFixed(2)}</div>
                <div class="label">总收入</div>
              </div>
              <div class="summary-item">
                <div class="value expense">¥${transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0).toFixed(2)}</div>
                <div class="label">总支出</div>
              </div>
              <div class="summary-item">
                <div class="value">${new Set(transactions.map(t => t.registrant)).size}</div>
                <div class="label">登记员数</div>
              </div>
            </div>
          </div>
          <table>
            <thead>
              <tr><th>日期</th><th>类型</th><th>金额</th><th>内容描述</th><th>登记员</th><th>凭证</th></tr>
            </thead>
            <tbody>
              ${transactions.map(transaction => `
                <tr>
                  <td>${new Date(transaction.date).toLocaleDateString('zh-CN')}</td>
                  <td class="${transaction.type === 'income' ? 'income' : 'expense'}">${transaction.type === 'income' ? '收入' : '支出'}</td>
                  <td class="number">¥${transaction.amount.toFixed(2)}</td>
                  <td>${transaction.content}</td>
                  <td>${transaction.registrant}</td>
                  <td>${transaction.paymentImage ? '✓' : ''}${transaction.chatImage ? '💬' : ''}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="footer">
            <p>此报表由财务收支记账系统自动生成</p>
            <p>报表包含 ${transactions.length} 条记录，数据截止到 ${new Date().toLocaleString('zh-CN')}</p>
          </div>
        </body>
      </html>
    `;

    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => { printWindow.print(); }, 500);
    }
  }
}

// CSV导出工具类
export class CSVExporter {
  static async exportTransactions(transactions: TransactionDisplay[], filename?: string) {
    const headers = ['ID', '类型', '金额', '日期', '内容描述', '登记员', '时间戳', '包含支付凭证', '包含聊天记录'];

    const csvContent = [
      headers.join(','),
      ...transactions.map(transaction => [
        transaction.id,
        transaction.type === 'income' ? '收入' : '支出',
        transaction.amount,
        new Date(transaction.date).toLocaleString('zh-CN'),
        `"${transaction.content.replace(/"/g, '""')}"`,
        `"${transaction.registrant.replace(/"/g, '""')}"`,
        new Date(transaction.timestamp).toLocaleString('zh-CN'),
        transaction.paymentImage || transaction.hasPaymentImage ? '是' : '否',
        transaction.chatImage || transaction.hasChatImage ? '是' : '否'
      ].join(','))
    ].join('\n');

    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const defaultFilename = filename || `财务记录_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv`;
    await TauriFileHelper.saveFileUniversal(blob, defaultFilename);
  }

  static async exportStatsSummary(stats: any, filename?: string) {
    const headers = ['指标', '数值', '说明'];
    const rows = [
      ['总收入', `¥${stats.totalIncome.toFixed(2)}`, '所有收入记录的总和'],
      ['总支出', `¥${stats.totalExpense.toFixed(2)}`, '所有支出记录的总和'],
      ['净余额', `¥${stats.balance.toFixed(2)}`, '收入减去支出的净值'],
      ['交易记录数', stats.transactionCount, '总的交易记录条数'],
      ['平均交易金额', `¥${stats.avgTransaction.toFixed(2)}`, '平均每笔交易的金额'],
      ['', '按月统计', ''],
      ...stats.monthlyStats.map((month: any) => [
        month.month,
        `收入: ¥${month.income.toFixed(2)}, 支出: ¥${month.expense.toFixed(2)}`,
        `净收支: ¥${month.balance.toFixed(2)}, 交易数: ${month.count}笔`
      ])
    ];

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map((cell: string | number) => `"${cell}"`).join(','))
    ].join('\n');

    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const defaultFilename = filename || `财务统计_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv`;
    await TauriFileHelper.saveFileUniversal(blob, defaultFilename);
  }
}

// Excel导出工具类
export class ExcelExporter {
  static async exportTransactions(transactions: TransactionDisplay[], filename?: string) {
    const headers = ['ID', '类型', '金额', '日期', '内容描述', '登记员', '时间戳', '包含支付凭证', '包含聊天记录'];
    const rows = transactions.map(transaction => [
      transaction.id,
      transaction.type === 'income' ? '收入' : '支出',
      transaction.amount,
      new Date(transaction.date).toLocaleString('zh-CN'),
      transaction.content,
      transaction.registrant,
      new Date(transaction.timestamp).toLocaleString('zh-CN'),
      transaction.paymentImage || transaction.hasPaymentImage ? '是' : '否',
      transaction.chatImage || transaction.hasChatImage ? '是' : '否'
    ]);

    const htmlContent = `
      <html><head><meta charset="UTF-8">
        <style>
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; font-weight: bold; }
          .number { text-align: right; }
          .income { color: #059669; }
          .expense { color: #dc2626; }
        </style>
      </head><body>
        <h2>财务记录导出 - ${new Date().toLocaleDateString('zh-CN')}</h2>
        <table>
          <thead><tr>${headers.map(header => `<th>${header}</th>`).join('')}</tr></thead>
          <tbody>
            ${rows.map(row => `<tr>
              <td>${row[0]}</td>
              <td class="${row[1] === '收入' ? 'income' : 'expense'}">${row[1]}</td>
              <td class="number">¥${Number(row[2]).toFixed(2)}</td>
              <td>${row[3]}</td><td>${row[4]}</td><td>${row[5]}</td>
              <td>${row[6]}</td><td>${row[7]}</td><td>${row[8]}</td>
            </tr>`).join('')}
          </tbody>
        </table>
        <p>导出时间: ${new Date().toLocaleString('zh-CN')}</p>
        <p>总记录数: ${transactions.length} 条</p>
      </body></html>
    `;

    const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const defaultFilename = filename || `财务记录_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.xls`;
    await TauriFileHelper.saveFileUniversal(blob, defaultFilename);
  }
}

// JSON导出工具类
export class JSONExporter {
  static async exportTransactions(transactions: TransactionDisplay[], filename?: string) {
    const exportData = {
      exportTime: new Date().toISOString(),
      totalCount: transactions.length,
      data: transactions.map(transaction => ({
        id: transaction.id,
        type: transaction.type,
        typeName: transaction.type === 'income' ? '收入' : '支出',
        amount: transaction.amount,
        date: transaction.date,
        content: transaction.content,
        registrant: transaction.registrant,
        timestamp: transaction.timestamp,
        hasPaymentImage: !!transaction.paymentImage,
        hasChatImage: !!transaction.chatImage,
      }))
    };

    const jsonContent = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
    const defaultFilename = filename || `财务记录_${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.json`;
    await TauriFileHelper.saveFileUniversal(blob, defaultFilename);
  }
}

// 通用导出管理器
export class ExportManager {
  static async exportCurrentPageData(
    transactions: TransactionDisplay[],
    format: 'csv' | 'excel' | 'json' | 'pdf',
    filename?: string
  ) {
    if (transactions.length === 0) {
      throw new Error('没有数据可以导出');
    }

    switch (format) {
      case 'csv':
        CSVExporter.exportTransactions(transactions, filename);
        break;
      case 'excel':
        ExcelExporter.exportTransactions(transactions, filename);
        break;
      case 'json':
        JSONExporter.exportTransactions(transactions, filename);
        break;
      case 'pdf':
        await PDFExporter.exportTransactions(transactions, filename);
        break;
      default:
        throw new Error('不支持的导出格式');
    }
  }

  static async exportAllData(
    apiEndpoint: string,
    format: 'csv' | 'excel' | 'json' | 'pdf',
    filename?: string
  ) {
    try {
      let allTransactions: TransactionDisplay[] = [];
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const response = await fetch(`${apiEndpoint}?page=${page}&limit=100`);
        const data = await response.json();
        if (data.success && data.data) {
          allTransactions = [...allTransactions, ...data.data.data];
          hasMore = data.data.pagination.hasNext;
          page++;
        } else {
          break;
        }
      }

      if (allTransactions.length === 0) {
        throw new Error('没有数据可以导出');
      }

      await this.exportCurrentPageData(allTransactions, format, filename);
      return allTransactions.length;
    } catch (error) {
      throw new Error(`导出失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  static async exportFilteredData(
    filters: any,
    format: 'csv' | 'excel' | 'json' | 'pdf',
    filename?: string
  ) {
    try {
      const searchParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== 'all' && value !== '') {
          searchParams.append(key, value as string);
        }
      });
      searchParams.append('limit', '10000');

      const response = await fetch(`/api/transactions?${searchParams}`);
      const data = await response.json();

      if (data.success && data.data) {
        await this.exportCurrentPageData(data.data.data, format, filename);
        return data.data.data.length;
      } else {
        throw new Error('获取筛选数据失败');
      }
    } catch (error) {
      throw new Error(`导出筛选数据失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }

  static async exportStatistics(
    dateRange?: { startDate: string; endDate: string },
    format: 'csv' | 'excel' | 'json' = 'csv',
    filename?: string
  ) {
    try {
      const searchParams = new URLSearchParams();
      if (dateRange?.startDate) searchParams.append('startDate', dateRange.startDate);
      if (dateRange?.endDate) searchParams.append('endDate', dateRange.endDate);

      const response = await fetch(`/api/stats?${searchParams}`);
      const data = await response.json();

      if (data.success && data.data) {
        const stats = data.data;
        CSVExporter.exportStatsSummary(stats, filename || `财务统计_${new Date().toLocaleDateString('zh-CN')}.csv`);
        return true;
      } else {
        throw new Error('获取统计数据失败');
      }
    } catch (error) {
      throw new Error(`导出统计数据失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }
}
