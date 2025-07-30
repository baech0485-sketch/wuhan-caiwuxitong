// 测试当前时间显示
console.log('=== 当前时间测试 ===');

const now = new Date();
console.log('当前时间 (new Date()):', now.toString());
console.log('UTC时间:', now.toUTCString());
console.log('ISO字符串:', now.toISOString());
console.log('时区偏移 (分钟):', now.getTimezoneOffset());

// 格式化为datetime-local输入框格式
function formatDateForInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

const formattedTime = formatDateForInput(now);
console.log('格式化为输入框格式:', formattedTime);

// 测试从输入框格式转换回Date对象
const parsedDate = new Date(formattedTime);
console.log('从输入框格式解析回来:', parsedDate.toString());
console.log('解析后的ISO字符串:', parsedDate.toISOString());

// 验证是否一致
console.log('时间是否一致:', Math.abs(now.getTime() - parsedDate.getTime()) < 60000); // 允许1分钟误差

console.log('\n=== 北京时间测试 ===');
// 北京时间是UTC+8
const beijingOffset = -8 * 60; // 北京时间相对于UTC的偏移（分钟）
const currentOffset = now.getTimezoneOffset(); // 当前时区相对于UTC的偏移（分钟）

console.log('北京时间偏移:', beijingOffset, '分钟');
console.log('当前时区偏移:', currentOffset, '分钟');

if (currentOffset === beijingOffset) {
    console.log('✅ 当前系统时区就是北京时间');
} else {
    console.log('⚠️ 当前系统时区不是北京时间');
    const beijingTime = new Date(now.getTime() - (currentOffset - beijingOffset) * 60000);
    console.log('转换为北京时间:', beijingTime.toString());
    console.log('北京时间格式化:', formatDateForInput(beijingTime));
}
