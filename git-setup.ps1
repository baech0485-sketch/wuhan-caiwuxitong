# Git Setup Script for Finance System
Write-Host ""
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   Finance System Git Setup" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
Write-Host ""

# Check if in correct project directory
if (Test-Path "package.json") {
    Write-Host "OK - Found package.json" -ForegroundColor Green
} else {
    Write-Host "ERROR - package.json not found" -ForegroundColor Red
    Write-Host "Please run this script in project root directory" -ForegroundColor Red
    Read-Host "Press any key to exit"
    exit 1
}

Write-Host ""

# Remove existing .git directory if exists
if (Test-Path ".git") {
    Write-Host "Removing existing .git directory..." -ForegroundColor Yellow
    Remove-Item -Path ".git" -Recurse -Force
}

# Initialize Git repository
Write-Host "Initializing Git repository..." -ForegroundColor Yellow
try {
    git init
    if ($LASTEXITCODE -ne 0) { throw "Git init failed" }
} catch {
    Write-Host "ERROR - Git initialization failed" -ForegroundColor Red
    Read-Host "Press any key to exit"
    exit 1
}

# Add remote repository
Write-Host "Adding remote repository..." -ForegroundColor Yellow
try {
    git remote add origin https://github.com/XUXIKAI886/nextjs-caiwuxitong.git
    if ($LASTEXITCODE -ne 0) { throw "Add remote failed" }
} catch {
    Write-Host "ERROR - Adding remote repository failed" -ForegroundColor Red
    Read-Host "Press any key to exit"
    exit 1
}

# Add all files
Write-Host "Adding project files..." -ForegroundColor Yellow
try {
    git add .
    if ($LASTEXITCODE -ne 0) { throw "Add files failed" }
} catch {
    Write-Host "ERROR - Adding files failed" -ForegroundColor Red
    Read-Host "Press any key to exit"
    exit 1
}

# Create commit
Write-Host "Creating initial commit..." -ForegroundColor Yellow
$commitMessage = "Initial commit: Finance Management System

- Complete Next.js 14 + MongoDB finance management app
- Month filtering and data overview features
- Modern UI design and navigation bar
- Brand identity updated
- Record management, data analysis and visualization
- Delete records, image upload, operation history
- Complete filtering, pagination, sorting and export features"

try {
    git commit -m $commitMessage
    if ($LASTEXITCODE -ne 0) { throw "Commit failed" }
} catch {
    Write-Host "ERROR - Creating commit failed" -ForegroundColor Red
    Read-Host "Press any key to exit"
    exit 1
}

# Set main branch
Write-Host "Setting main branch..." -ForegroundColor Yellow
try {
    git branch -M main
    if ($LASTEXITCODE -ne 0) { throw "Branch setup failed" }
} catch {
    Write-Host "ERROR - Setting main branch failed" -ForegroundColor Red
    Read-Host "Press any key to exit"
    exit 1
}

# Push to GitHub
Write-Host "Pushing to GitHub..." -ForegroundColor Yellow
try {
    git push -u origin main
    if ($LASTEXITCODE -ne 0) { throw "Push failed" }
} catch {
    Write-Host "ERROR - Push failed, authentication may be required" -ForegroundColor Red
    Write-Host "Please check GitHub access permissions" -ForegroundColor Red
    Read-Host "Press any key to exit"
    exit 1
}

Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host "SUCCESS! Project pushed to GitHub" -ForegroundColor Green
Write-Host "Repository: https://github.com/XUXIKAI886/nextjs-caiwuxitong.git" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""
Read-Host "Press any key to exit"
