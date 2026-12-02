import type { CardMaterial } from '../strata-card';
import { obsidianMaterial } from './obsidian';
import { blackGoldMaterial } from './blackGold';
import { blueprintMaterial } from './blueprint';

export { obsidianMaterial } from './obsidian';
export { blackGoldMaterial } from './blackGold';
export { blueprintMaterial } from './blueprint';

export const MATERIALS: readonly CardMaterial[] = [
  obsidianMaterial,
  blackGoldMaterial,
  blueprintMaterial,
] as const;

export type MaterialId = (typeof MATERIALS)[number]['id'];

export function getMaterialById(id: string): CardMaterial {
  return MATERIALS.find((m) => m.id === id) ?? obsidianMaterial;
}
