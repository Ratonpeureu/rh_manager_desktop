// portofolio/src/utils/constellation.ts
import type { HubNode, RoleCategory, RoleNode } from '../types/portfolio';

export const VIEW = 1200;
const CENTER = VIEW / 2;
const HUB_ORBIT = 322;

/** Bruit déterministe : même disposition à chaque rendu. */
function noise(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 0.5) * 43758.5453;
  return value - Math.floor(value);
}

export function buildConstellation(categories: RoleCategory[]): {
  hubs: HubNode[];
  nodes: RoleNode[];
  center: {x: number; y: number;};
} {
  // ✅ Sécurité : si pas de catégories, retourner des valeurs par défaut
  if (!categories || categories.length === 0) {
    return {
      hubs: [],
      nodes: [],
      center: { x: CENTER, y: CENTER }
    };
  }

  const hubs: HubNode[] = [];
  const nodes: RoleNode[] = [];
  let globalIndex = 0;

  categories.forEach((category, categoryIndex) => {
    // ✅ Sécurité : s'assurer que category existe
    if (!category || !category.id) return;
    
    const angle = (categoryIndex / categories.length) * Math.PI * 2 - Math.PI / 2;
    const hubX = CENTER + Math.cos(angle) * HUB_ORBIT;
    const hubY = CENTER + Math.sin(angle) * HUB_ORBIT;
    
    hubs.push({ 
      categoryId: category.id, 
      x: hubX, 
      y: hubY, 
      r: 40, 
      angle 
    });

    const roles = category.roles || [];
    const count = roles.length;
    const spread = Math.min(Math.PI * 1.05, 0.7 + count * 0.2);

    roles.forEach((role, roleIndex) => {
      const t = count === 1 ? 0.5 : roleIndex / Math.max(count - 1, 1);
      const jitter = (noise(globalIndex + 3.7) - 0.5) * 0.14;
      const nodeAngle = angle + (t - 0.5) * spread + jitter;
      const distance = 96 + (roleIndex % 2) * 54 + noise(globalIndex + 11.3) * 26;
      const radius = 26 + noise(globalIndex + 5.1) * 14 + (role.optional ? -4 : 0);

      nodes.push({
        key: `${category.id}-${roleIndex}`,
        index: globalIndex,
        categoryId: category.id,
        roleIndex,
        x: hubX + Math.cos(nodeAngle) * distance,
        y: hubY + Math.sin(nodeAngle) * distance,
        r: Math.max(radius, 12) // ✅ S'assurer que le rayon est positif
      });

      globalIndex += 1;
    });
  });

  return { hubs, nodes, center: { x: CENTER, y: CENTER } };
}