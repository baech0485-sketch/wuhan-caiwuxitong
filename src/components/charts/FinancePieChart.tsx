'use client';

import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';
import { formatAmount } from '@/utils/format';

interface FinancePieChartProps {
  totalIncome: number;
  totalExpense: number;
  height?: number;
}

export default function FinancePieChart({ totalIncome, totalExpense, height = 320 }: FinancePieChartProps) {
  const data = [
    { name: '收入', value: totalIncome, color: '#10b981' },
    { name: '支出', value: totalExpense, color: '#ef4444' }
  ];

  const COLORS = ['#10b981', '#ef4444'];

  // 自定义工具提示
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const total = totalIncome + totalExpense;
      const percentage = total > 0 ? ((data.value / total) * 100).toFixed(1) : 0;
      
      return (
        <div className="bg-white p-4 border border-gray-200 rounded-lg shadow-md">
          <p className="font-medium">{data.name}</p>
          <p className="text-sm text-gray-600">
            金额: {formatAmount(data.value)}
          </p>
          <p className="text-sm text-gray-600">
            占比: {percentage}%
          </p>
        </div>
      );
    }
    return null;
  };

  // 自定义标签
  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, value, name }: any) => {
    const total = totalIncome + totalExpense;
    if (total === 0) return null;
    
    const percentage = ((value / total) * 100).toFixed(1);
    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text 
        x={x} 
        y={y} 
        fill="white" 
        textAnchor={x > cx ? 'start' : 'end'} 
        dominantBaseline="central"
        fontSize={14}
        fontWeight="bold"
      >
        {`${percentage}%`}
      </text>
    );
  };

  if (totalIncome === 0 && totalExpense === 0) {
    return (
      <div className="flex items-center justify-center h-80">
        <div className="text-center text-gray-500">
          <div className="text-lg font-medium mb-2">暂无数据</div>
          <div className="text-sm">没有收支记录可以显示</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            labelLine={false}
            label={renderCustomLabel}
            outerRadius={120}
            fill="#8884d8"
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip content={<CustomTooltip />} />
          <Legend 
            verticalAlign="bottom" 
            height={36}
            formatter={(value, entry: any) => (
              <span style={{ color: entry.color }}>
                {value}: {formatAmount(entry.payload.value)}
              </span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
      
      {/* 详细统计信息 */}
      <div className="grid grid-cols-2 gap-4 pt-4 border-t">
        <div className="text-center">
          <div className="text-2xl font-bold text-green-600">
            {formatAmount(totalIncome)}
          </div>
          <div className="text-sm text-gray-600">总收入</div>
          <div className="text-xs text-gray-500">
            {totalIncome + totalExpense > 0 ? 
              `占比 ${((totalIncome / (totalIncome + totalExpense)) * 100).toFixed(1)}%` 
              : '0%'
            }
          </div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-red-600">
            {formatAmount(totalExpense)}
          </div>
          <div className="text-sm text-gray-600">总支出</div>
          <div className="text-xs text-gray-500">
            {totalIncome + totalExpense > 0 ? 
              `占比 ${((totalExpense / (totalIncome + totalExpense)) * 100).toFixed(1)}%` 
              : '0%'
            }
          </div>
        </div>
      </div>
    </div>
  );
}