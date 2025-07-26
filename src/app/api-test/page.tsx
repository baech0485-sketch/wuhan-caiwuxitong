'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function ApiTestPage() {
  const [testResults, setTestResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const addResult = (testName: string, result: any) => {
    setTestResults(prev => [...prev, { 
      testName, 
      result, 
      timestamp: new Date().toLocaleTimeString(),
      success: result.success !== false
    }]);
  };

  const testGetTransactions = async () => {
    try {
      const response = await fetch('/api/transactions?page=1&limit=5');
      const data = await response.json();
      addResult('获取交易记录 (GET /api/transactions)', data);
    } catch (error) {
      addResult('获取交易记录 (GET /api/transactions)', { error: error instanceof Error ? error.message : '未知错误' });
    }
  };

  const testCreateTransaction = async () => {
    try {
      const testData = {
        type: 'expense',
        amount: 88.88,
        date: new Date().toISOString(),
        content: 'API测试支出记录',
        registrant: 'API测试员',
        paymentImage: 'data:image/png;base64,test123'
      };

      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(testData)
      });
      const data = await response.json();
      addResult('创建交易记录 (POST /api/transactions)', data);
    } catch (error) {
      addResult('创建交易记录 (POST /api/transactions)', { error: error instanceof Error ? error.message : '未知错误' });
    }
  };

  const testGetStats = async () => {
    try {
      const response = await fetch('/api/stats?months=6');
      const data = await response.json();
      addResult('获取统计数据 (GET /api/stats)', data);
    } catch (error) {
      addResult('获取统计数据 (GET /api/stats)', { error: error instanceof Error ? error.message : '未知错误' });
    }
  };

  const testGetRegistrants = async () => {
    try {
      const response = await fetch('/api/registrants');
      const data = await response.json();
      addResult('获取登记员列表 (GET /api/registrants)', data);
    } catch (error) {
      addResult('获取登记员列表 (GET /api/registrants)', { error: error instanceof Error ? error.message : '未知错误' });
    }
  };

  const runAllTests = async () => {
    setLoading(true);
    setTestResults([]);
    
    await testGetTransactions();
    await new Promise(resolve => setTimeout(resolve, 500));
    
    await testCreateTransaction();
    await new Promise(resolve => setTimeout(resolve, 500));
    
    await testGetStats();
    await new Promise(resolve => setTimeout(resolve, 500));
    
    await testGetRegistrants();
    
    setLoading(false);
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">API接口测试</h1>
        <p className="text-gray-600 mt-2">测试后端API接口的功能和响应</p>
      </div>

      {/* 测试控制面板 */}
      <Card>
        <CardHeader>
          <CardTitle>测试控制面板</CardTitle>
          <CardDescription>点击按钮测试不同的API接口</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            <Button onClick={testGetTransactions} disabled={loading}>
              测试获取交易记录
            </Button>
            <Button onClick={testCreateTransaction} disabled={loading}>
              测试创建交易记录
            </Button>
            <Button onClick={testGetStats} disabled={loading}>
              测试获取统计数据
            </Button>
            <Button onClick={testGetRegistrants} disabled={loading}>
              测试获取登记员
            </Button>
            <Button onClick={runAllTests} disabled={loading} variant="outline">
              {loading ? '运行中...' : '运行所有测试'}
            </Button>
            <Button onClick={clearResults} variant="destructive">
              清空结果
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 测试结果显示 */}
      {testResults.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">测试结果</h2>
          {testResults.map((result, index) => (
            <Card key={index} className={result.success ? 'border-green-200' : 'border-red-200'}>
              <CardHeader>
                <CardTitle className={`text-lg ${result.success ? 'text-green-700' : 'text-red-700'}`}>
                  {result.success ? '✅' : '❌'} {result.testName}
                </CardTitle>
                <CardDescription>
                  测试时间: {result.timestamp}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <pre className="bg-gray-100 p-4 rounded-md overflow-auto text-sm">
                  {JSON.stringify(result.result, null, 2)}
                </pre>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {testResults.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-gray-500">点击上方按钮开始测试API接口</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}