@echo off
chcp 65001 >nul
echo.
echo ==========================================
echo    呈尚策划财务收支记账系统 Git 设置
echo ==========================================
echo.

REM 检查是否在正确的项目目录
if not exist "package.json" (
    echo ❌ 错误：未找到 package.json 文件
    echo    请确保在项目根目录中运行此脚本
    pause
    exit /b 1
)

echo ✓ 确认在项目目录中
echo.

REM 删除现有的 .git 目录（如果存在）
if exist ".git" (
    echo 🗑️  删除现有的 .git 目录...
    rmdir /s /q ".git"
)

REM 初始化 Git 仓库
echo 📦 初始化 Git 仓库...
git init
if errorlevel 1 (
    echo ❌ Git 初始化失败
    pause
    exit /b 1
)

REM 添加远程仓库
echo 🔗 添加远程仓库...
git remote add origin https://github.com/XUXIKAI886/nextjs-caiwuxitong.git
if errorlevel 1 (
    echo ❌ 添加远程仓库失败
    pause
    exit /b 1
)

REM 添加所有文件
echo 📁 添加项目文件...
git add .
if errorlevel 1 (
    echo ❌ 添加文件失败
    pause
    exit /b 1
)

REM 创建提交
echo 💾 创建初始提交...
git commit -m "初始提交: 呈尚策划财务收支记账系统

- 完整的Next.js 14 + MongoDB财务管理应用
- 月份筛选功能和数据概览优化
- 现代化界面设计和导航栏美化
- 品牌标识更新为'呈尚策划 财务收支记账系统'
- 支持收支记录管理、数据分析和可视化报表
- 实现了记录删除、图片上传、操作历史等功能
- 完善的筛选、分页、排序和导出功能"

if errorlevel 1 (
    echo ❌ 创建提交失败
    pause
    exit /b 1
)

REM 设置主分支
echo 🌿 设置主分支...
git branch -M main
if errorlevel 1 (
    echo ❌ 设置主分支失败
    pause
    exit /b 1
)

REM 推送到 GitHub
echo 🚀 推送到 GitHub...
git push -u origin main
if errorlevel 1 (
    echo ❌ 推送失败，可能需要身份验证
    echo    请检查 GitHub 访问权限
    pause
    exit /b 1
)

echo.
echo ==========================================
echo ✅ 成功！项目已推送到 GitHub
echo 🔗 仓库地址: https://github.com/XUXIKAI886/nextjs-caiwuxitong.git
echo ==========================================
echo.
pause
