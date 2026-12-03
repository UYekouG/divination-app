import { newId, readJSON, STORE_KEYS, writeJSON } from './localStore';
import type { CustomSpread, CustomSpreadPosition } from './spreads';

// 自定义牌阵存在本机，最新创建的排在最前面
async function readAll(): Promise<CustomSpread[]> {
  return readJSON<CustomSpread[]>(STORE_KEYS.customSpreads, []);
}

export async function fetchCustomSpreads(): Promise<CustomSpread[]> {
  const all = await readAll();
  return [...all].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function createCustomSpread(name: string, positions: CustomSpreadPosition[]): Promise<CustomSpread> {
  const spread: CustomSpread = { id: newId(), name, positions, created_at: new Date().toISOString() };
  const all = await readAll();
  await writeJSON(STORE_KEYS.customSpreads, [spread, ...all]);
  return spread;
}

export async function deleteCustomSpread(id: string): Promise<void> {
  const all = await readAll();
  await writeJSON(
    STORE_KEYS.customSpreads,
    all.filter((s) => s.id !== id)
  );
}
