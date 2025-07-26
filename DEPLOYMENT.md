# Vercel 部署指南

## 部署准备

### 1. 环境变量配置
在 Vercel 项目设置中添加以下环境变量：

```
MONGODB_URI=mongodb://root:s8lsg926@dbconn.sealosbja.site:41328/?directConnection=true
MONGODB_DB=caiwu
NODE_ENV=production
```

### 2. MongoDB 连接配置
- 确保 MongoDB 实例允许从 Vercel 的服务器访问
- 如果使用 MongoDB Atlas，需要将 Vercel 的 IP 地址添加到白名单
- 建议为生产环境使用独立的数据库实例

## 自动部署

### 连接 Git 仓库
1. 登录 [Vercel 控制台](https://vercel.com/dashboard)
2. 点击 "New Project"
3. 选择你的 Git 仓库
4. 配置构建设置：
   - Framework Preset: Next.js
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Install Command: `npm install`

### 环境变量设置
1. 在项目设置页面点击 "Environment Variables"
2. 添加上述环境变量
3. 确保所有环境都包含这些变量（Development, Preview, Production）

## 手动部署

### 使用 Vercel CLI
```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录到 Vercel
vercel login

# 在项目根目录部署
vercel --prod
```

### 部署配置文件
项目包含 `vercel.json` 配置文件，包含以下设置：
- 构建配置
- 环境变量映射
- API 路由配置
- CORS 头部设置

## 部署后验证

### 检查清单
- [ ] 网站能正常访问
- [ ] 数据库连接正常
- [ ] API 接口响应正常
- [ ] 图片上传功能工作
- [ ] 数据导出功能正常
- [ ] 各页面路由正确

### 测试步骤
1. 访问首页，检查页面加载
2. 进入仪表盘，检查数据显示
3. 查看收支记录，测试筛选功能
4. 尝试添加新记录
5. 测试数据导出功能
6. 检查操作历史统计页面

## 性能优化

### 已实现的优化
- 图片懒加载和压缩
- API 响应缓存
- 组件代码分割
- 静态资源优化

### 监控配置
- Vercel 提供内置的分析和监控
- 可在项目控制台查看性能指标
- 建议启用 Vercel Analytics 进行用户行为分析

## 故障排除

### 常见问题
1. **数据库连接失败**
   - 检查 MONGODB_URI 环境变量
   - 确认数据库服务可访问性

2. **API 接口 500 错误**
   - 查看 Vercel Functions 日志
   - 检查环境变量配置

3. **构建失败**
   - 检查 package.json 依赖
   - 查看构建日志详情

### 调试方法
- 使用 `vercel logs` 查看实时日志
- 在 Vercel 控制台查看 Functions 日志
- 使用 `vercel dev` 本地开发调试

## 更新和维护

### 持续部署
- 推送到主分支自动触发部署
- Pull Request 会创建预览部署
- 支持回滚到之前的部署版本

### 监控和告警
- 设置 Vercel 集成通知
- 监控应用性能指标
- 定期检查数据库连接状态