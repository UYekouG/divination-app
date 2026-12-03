import { Redirect } from 'expo-router';

// 不需要登录：打开 App 直接进入今日运势
export default function Index() {
  return <Redirect href="/(tabs)/home" />;
}
