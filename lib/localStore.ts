import AsyncStorage from '@react-native-async-storage/async-storage';

// 所有用户数据（今日运势、占卜记录、自定义牌阵）都只存在这台设备上，不再上传到服务器、也不需要登录。
// 网页预览里底层是 localStorage，手机上是 AsyncStorage
const PREFIX = 'divination-app/v1/';

export const STORE_KEYS = {
  dailyFortune: 'dailyFortune',
  sessions: 'divination/sessions',
  turns: 'divination/turns',
  customSpreads: 'customSpreads',
} as const;

export async function readJSON<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(PREFIX + key);
  if (raw == null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJSON(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export async function removeKey(key: string): Promise<void> {
  await AsyncStorage.removeItem(PREFIX + key);
}

// 本地记录用的 id：不需要密码学强度，只要在这台设备上不重复
export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
