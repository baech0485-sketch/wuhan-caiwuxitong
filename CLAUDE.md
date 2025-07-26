# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

这是一个财务收支记账系统，使用Next.js重构现有MongoDB数据。项目处于第一阶段开发中（8%进度），当前任务是创建基础架构和配置。

## 技术栈

- **前端**: Next.js (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **数据库**: MongoDB (现有数据：126条收支记录)
- **部署**: Vercel

## 数据库连接

- **URI**: `mongodb://root:s8lsg926@dbconn.sealosbja.site:41328/?directConnection=true`
- **数据库名**: `caiwu`
- **主要集合**: `transactions` (126条记录), `registrants`, `operationhistories`

## 核心数据结构

### transactions集合字段
- `type`: "expense" | "income" (收支类型)
- `amount`: Number (金额)
- `date`: Date (ISO格式)
- `content`: String (描述)
- `registrant`: String (登记员)
- `paymentImage`: String (base64图片，57.1%使用率)
- `chatImage`: String (base64图片，23.8%使用率)

## 开发命令

```bash
# 安装依赖
npm install

# 数据库分析（已有脚本）
node analyze-database.js

# 开发服务器
npm run dev

# 构建项目
npm run build

# 类型检查
npm run type-check

# 代码检查
npm run lint
```

## 项目架构规划

```
src/
├── app/                    # Next.js App Router
│   ├── layout.tsx         # 根布局
│   ├── page.tsx           # 首页
│   ├── dashboard/         # 仪表盘页面
│   ├── records/           # 收支记录页面
│   └── api/               # API路由
├── components/
│   ├── ui/                # shadcn/ui组件
│   ├── forms/             # 表单组件
│   └── charts/            # 图表组件
├── lib/
│   ├── mongodb.ts         # 数据库连接
│   └── types.ts           # TypeScript类型定义
└── utils/                 # 工具函数
```

## 开发阶段

**当前阶段**: 第三阶段 - 前端页面开发 (75%)
**当前任务**: 第四阶段 - 功能增强

**已完成工作**:
- ✅ 第一阶段完成：基础架构搭建 (25%进度)
- ✅ Next.js 14 + TypeScript项目配置
- ✅ Tailwind CSS + shadcn/ui组件库
- ✅ MongoDB连接库和类型定义
- ✅ 基础UI组件和页面布局
- ✅ 第二阶段完成：后端接口开发 (40%进度)
- ✅ 完整的REST API接口实现
- ✅ API测试页面和接口验证
- ✅ 第三阶段基本完成：前端页面开发 (75%进度)
- ✅ 收支明细列表页面(/records/page.tsx)
- ✅ 高级筛选和搜索功能
- ✅ 分页和数据展示组件
- ✅ 添加新记录表单组件
- ✅ 图片上传和预览功能
- ✅ 财务仪表盘页面(/dashboard/page.tsx)
- ✅ 月度收支趋势图表(recharts)
- ✅ 财务数据可视化(饼图、折线图、柱状图)
- ✅ 登记员统计分析组件

### 待完成核心功能
1. 日期筛选功能增强
2. 操作历史统计
3. 系统优化和测试
4. 部署到Vercel

## 重要注意事项

- 图片数据以base64格式存储在MongoDB中，需要优化显示性能
- 所有日期使用ISO 8601格式
- 支持中文内容和人员姓名
- paymentImage和chatImage字段为可选，需要处理空值情况
- 项目使用中文注释和文档

## 文档参考

- `项目开发进度文档.md`: 详细开发规划和进度跟踪
- `数据库结构分析报告.md`: 完整数据库结构说明