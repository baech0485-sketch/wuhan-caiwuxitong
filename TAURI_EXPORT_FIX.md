# Tauri 数据导出功能修复指南

## 问题原因
财务项目在Tauri桌面应用中无法导出文件，因为使用了浏览器原生的 `link.click()` 下载方式，这在Tauri的WebView中被阻止。

## 解决方案
修改 `src/utils/export.ts` 文件，添加Tauri环境检测并使用Tauri API保存文件。

## 修改步骤

### 1. 在文件开头添加Tauri类型定义和工具类

在 `import { TransactionDisplay } from '@/lib/types';` 后面添加：

```typescript
// Tauri API类型定义
declare global {
  interface Window {
    __TAURI__?: {
      dialog: {
        save: (options?: { defaultPath?: string; filters?: Array<{ name: string; extensions: string[] }> }) => Promise<string | null>;
      };
      fs: {
        writeTextFile: (path: string, contents: string) => Promise<void>;
        writeBinaryFile: (path: string, contents: Uint8Array) => Promise<void>;
      };
    };
  }
}

// Tauri环境检测和文件保存工具
class TauriFileHelper {
  // 检测是否在Tauri环境中
  static isTauriEnvironment(): boolean {
    return typeof window !== 'undefined' && window.__TAURI__ !== undefined;
  }

  // 使用Tauri API保存文件
  static async saveFile(blob: Blob, defaultFilename: string): Promise<void> {
    if (!this.isTauriEnvironment()) {
      throw new Error('Not in Tauri environment');
    }

    try {
      const tauri = window.__TAURI__!;

      // 获取文件扩展名
      const ext = defaultFilename.split('.').pop() || 'txt';

      // 显示保存对话框
      const filePath = await tauri.dialog.save({
        defaultPath: defaultFilename,
        filters: [{
          name: this.getFileTypeLabel(ext),
          extensions: [ext]
        }]
      });

      if (!filePath) {
        // 用户取消了保存
        return;
      }

      // 读取Blob内容
      const arrayBuffer = await blob.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);

      // 使用Tauri API写入文件
      await tauri.fs.writeBinaryFile(filePath, uint8Array);

      console.log('文件已保存:', filePath);
    } catch (error) {
      console.error('Tauri保存文件失败:', error);
      throw new Error(\`保存文件失败: \${error instanceof Error ? error.message : '未知错误'}\`);
    }
  }

  // 获取文件类型标签
  static getFileTypeLabel(ext: string): string {
    const labels: Record<string, string> = {
      'csv': 'CSV文件',
      'xls': 'Excel文件',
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
    if (this.isTauriEnvironment()) {
      await this.saveFile(blob, filename);
    } else {
      this.browserDownload(blob, filename);
    }
  }
}
```

### 2. 修改CSVExporter.exportTransactions方法

将方法改为async，并替换下载代码：

```typescript
static async exportTransactions(transactions: TransactionDisplay[], filename?: string) {
  // ... 保持原有的CSV生成代码不变 ...
  
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  
  // 替换原来的link.click()代码为：
  const defaultFilename = filename || \`财务记录_\${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv\`;
  await TauriFileHelper.saveFileUniversal(blob, defaultFilename);
}
```

### 3. 修改CSVExporter.exportStatsSummary方法

同样改为async并替换下载代码：

```typescript
static async exportStatsSummary(stats: any, filename?: string) {
  // ... 保持原有代码不变 ...
  
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  
  // 替换原来的link.click()代码为：
  const defaultFilename = filename || \`财务统计_\${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.csv\`;
  await TauriFileHelper.saveFileUniversal(blob, defaultFilename);
}
```

### 4. 修改ExcelExporter.exportTransactions方法

```typescript
static async exportTransactions(transactions: TransactionDisplay[], filename?: string) {
  // ... 保持原有代码不变 ...
  
  const blob = new Blob([htmlContent], { type: 'application/vnd.ms-excel;charset=utf-8' });
  
  // 替换原来的link.click()代码为：
  const defaultFilename = filename || \`财务记录_\${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.xls\`;
  await TauriFileHelper.saveFileUniversal(blob, defaultFilename);
}
```

### 5. 修改JSONExporter.exportTransactions方法

```typescript
static async exportTransactions(transactions: TransactionDisplay[], filename?: string) {
  // ... 保持原有代码不变 ...
  
  const jsonContent = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' });
  
  // 替换原来的link.click()代码为：
  const defaultFilename = filename || \`财务记录_\${new Date().toLocaleDateString('zh-CN').replace(/\//g, '-')}.json\`;
  await TauriFileHelper.saveFileUniversal(blob, defaultFilename);
}
```

## 测试步骤

1. 重新构建Next.js项目：`npm run build`
2. 构建Tauri应用：切换到桌面应用项目运行构建
3. 打开应用并测试数据导出功能
4. 应该会弹出文件保存对话框让用户选择保存位置

## 工作原理

- **自动检测环境**：`TauriFileHelper.isTauriEnvironment()` 检查是否在Tauri中运行
- **Tauri环境**：使用 `window.__TAURI__.dialog.save()` 显示保存对话框，用户选择位置后使用 `fs.writeBinaryFile()` 保存
- **浏览器环境**：降级使用原来的 `link.click()` 方式
- **兼容性**：同一份代码在浏览器和Tauri中都能正常工作

