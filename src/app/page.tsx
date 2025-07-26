import { redirect } from 'next/navigation';

export default function HomePage() {
  // 直接重定向到仪表盘页面
  redirect('/dashboard');
}