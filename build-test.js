// Build test script to check for common issues
const fs = require('fs');
const path = require('path');

console.log('🔍 Checking build configuration...');

// Check if required files exist
const requiredFiles = [
  'package.json',
  'next.config.js',
  'tsconfig.json',
  'tailwind.config.js',
  'postcss.config.js',
  'src/app/layout.tsx',
  'src/app/page.tsx',
  'src/app/globals.css'
];

let allFilesExist = true;

requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file} exists`);
  } else {
    console.log(`❌ ${file} missing`);
    allFilesExist = false;
  }
});

// Check package.json
try {
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  console.log(`✅ package.json is valid JSON`);
  console.log(`📦 Next.js version: ${pkg.dependencies?.next || 'not found'}`);
  console.log(`📦 React version: ${pkg.dependencies?.react || 'not found'}`);
} catch (error) {
  console.log(`❌ package.json has syntax error: ${error.message}`);
  allFilesExist = false;
}

// Check tsconfig.json
try {
  const tsconfig = JSON.parse(fs.readFileSync('tsconfig.json', 'utf8'));
  console.log(`✅ tsconfig.json is valid JSON`);
} catch (error) {
  console.log(`❌ tsconfig.json has syntax error: ${error.message}`);
  allFilesExist = false;
}

if (allFilesExist) {
  console.log('🎉 All required files exist and are valid!');
} else {
  console.log('⚠️  Some files are missing or invalid');
  process.exit(1);
}
