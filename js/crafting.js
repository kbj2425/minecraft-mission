// ── CRAFTING SYSTEM ──
const RECIPES = [
  // Basic wood
  { result: 'wood_plank', count: 4, pattern: [['wood_log']], shapeless: true },
  { result: 'stick', count: 4, pattern: [['wood_plank'], ['wood_plank']] },
  { result: 'crafting_table', count: 1, pattern: [['wood_plank','wood_plank'],['wood_plank','wood_plank']] },

  // Tools
  { result: 'wooden_pickaxe', count: 1, pattern: [['wood_plank','wood_plank','wood_plank'],['','stick',''],['','stick','']] },
  { result: 'wooden_sword', count: 1, pattern: [['wood_plank'],['wood_plank'],['stick']] },
  { result: 'wooden_axe', count: 1, pattern: [['wood_plank','wood_plank'],['wood_plank','stick'],['','stick']] },
  { result: 'wooden_shovel', count: 1, pattern: [['wood_plank'],['stick'],['stick']] },
  { result: 'stone_pickaxe', count: 1, pattern: [['cobblestone','cobblestone','cobblestone'],['','stick',''],['','stick','']] },
  { result: 'stone_sword', count: 1, pattern: [['cobblestone'],['cobblestone'],['stick']] },
  { result: 'iron_pickaxe', count: 1, pattern: [['iron_ingot','iron_ingot','iron_ingot'],['','stick',''],['','stick','']] },
  { result: 'iron_sword', count: 1, pattern: [['iron_ingot'],['iron_ingot'],['stick']] },
  { result: 'iron_axe', count: 1, pattern: [['iron_ingot','iron_ingot'],['iron_ingot','stick'],['','stick']] },
  { result: 'iron_shovel', count: 1, pattern: [['iron_ingot'],['stick'],['stick']] },
  { result: 'iron_chestplate', count: 1, pattern: [['iron_ingot','','iron_ingot'],['iron_ingot','iron_ingot','iron_ingot'],['iron_ingot','iron_ingot','iron_ingot']] },
  { result: 'iron_helmet', count: 1, pattern: [['iron_ingot','iron_ingot','iron_ingot'],['iron_ingot','','iron_ingot']] },
  { result: 'iron_leggings', count: 1, pattern: [['iron_ingot','iron_ingot','iron_ingot'],['iron_ingot','','iron_ingot'],['iron_ingot','','iron_ingot']] },
  { result: 'iron_boots', count: 1, pattern: [['iron_ingot','','iron_ingot'],['iron_ingot','','iron_ingot']] },
  { result: 'gold_sword', count: 1, pattern: [['gold_ingot'],['gold_ingot'],['stick']] },
  { result: 'gold_pickaxe', count: 1, pattern: [['gold_ingot','gold_ingot','gold_ingot'],['','stick',''],['','stick','']] },
  { result: 'gold_helmet', count: 1, pattern: [['gold_ingot','gold_ingot','gold_ingot'],['gold_ingot','','gold_ingot']] },
  { result: 'gold_chestplate', count: 1, pattern: [['gold_ingot','','gold_ingot'],['gold_ingot','gold_ingot','gold_ingot'],['gold_ingot','gold_ingot','gold_ingot']] },
  { result: 'gold_leggings', count: 1, pattern: [['gold_ingot','gold_ingot','gold_ingot'],['gold_ingot','','gold_ingot'],['gold_ingot','','gold_ingot']] },
  { result: 'gold_boots', count: 1, pattern: [['gold_ingot','','gold_ingot'],['gold_ingot','','gold_ingot']] },
  { result: 'diamond_sword', count: 1, pattern: [['diamond'],['diamond'],['stick']] },
  { result: 'diamond_pickaxe', count: 1, pattern: [['diamond','diamond','diamond'],['','stick',''],['','stick','']] },
  { result: 'hoe', count: 1, pattern: [['wood_plank','wood_plank'],['','stick'],['','stick']] },
  { result: 'shears', count: 1, pattern: [['','iron_ingot'],['iron_ingot','']] },
  { result: 'flint_steel', count: 1, pattern: [['iron_ingot',''],['','flint']] },
  { result: 'bow', count: 1, pattern: [['','stick','string'],['stick','','string'],['','stick','string']] },

  // Blocks
  { result: 'chest', count: 1, pattern: [['wood_plank','wood_plank','wood_plank'],['wood_plank','','wood_plank'],['wood_plank','wood_plank','wood_plank']] },
  { result: 'crafting_table', count: 1, pattern: [['wood_plank','wood_plank'],['wood_plank','wood_plank']] },
  { result: 'tnt', count: 1, pattern: [['','gunpowder',''],['gunpowder','sand','gunpowder'],['','gunpowder','']] },
  { result: 'bed', count: 1, pattern: [['wool_white','wool_white','wool_white'],['wood_plank','wood_plank','wood_plank']] },

  // Redstone
  { result: 'redstone_dust', count: 1, pattern: [['gold_ingot']], shapeless: true }, // simplified
  { result: 'repeater', count: 1, pattern: [['redstone_dust','redstone_dust'],['cobblestone','cobblestone']], shapeless: false },
  { result: 'lever', count: 1, pattern: [['stick'],['cobblestone']] },
  { result: 'button_oak', count: 1, pattern: [['wood_plank']] },
  { result: 'button_stone', count: 1, pattern: [['stone']] },
  { result: 'pressure_plate', count: 1, pattern: [['wood_plank','wood_plank']] },

  // Misc
  { result: 'stick', count: 4, pattern: [['wood_plank'],['wood_plank']] },
  { result: 'bowl', count: 4, pattern: [['wood_plank','','wood_plank'],['','wood_plank','']] },
  { result: 'boat', count: 1, pattern: [['wood_plank','','wood_plank'],['wood_plank','wood_plank','wood_plank']] },
  { result: 'slab_oak', count: 6, pattern: [['wood_plank','wood_plank','wood_plank']] },
  { result: 'door_oak', count: 3, pattern: [['wood_plank','wood_plank'],['wood_plank','wood_plank'],['wood_plank','wood_plank']] },
  { result: 'door_iron', count: 3, pattern: [['iron_ingot','iron_ingot'],['iron_ingot','iron_ingot'],['iron_ingot','iron_ingot']] },
  { result: 'glass_bottle', count: 3, pattern: [['sand','','sand'],['','sand','']] },
  { result: 'gold_block', count: 1, pattern: [['gold_ingot','gold_ingot','gold_ingot'],['gold_ingot','gold_ingot','gold_ingot'],['gold_ingot','gold_ingot','gold_ingot']] },
  { result: 'gold_ingot', count: 9, pattern: [['gold_block']], shapeless: true },
  { result: 'iron_block', count: 1, pattern: [['iron_ingot','iron_ingot','iron_ingot'],['iron_ingot','iron_ingot','iron_ingot'],['iron_ingot','iron_ingot','iron_ingot']] },
  { result: 'eye_of_ender', count: 1, pattern: [['ender_pearl','blaze_powder']], shapeless: true },
  { result: 'lead', count: 2, pattern: [['string','string',''],['string','slimeball',''],['','','string']] },
  { result: 'jukebox', count: 1, pattern: [['wood_plank','wood_plank','wood_plank'],['wood_plank','diamond','wood_plank'],['wood_plank','wood_plank','wood_plank']] },
  { result: 'copper_block', count: 1, pattern: [['copper_ingot','copper_ingot','copper_ingot'],['copper_ingot','copper_ingot','copper_ingot'],['copper_ingot','copper_ingot','copper_ingot']] },
  { result: 'item_frame', count: 1, pattern: [['stick','stick','stick'],['stick','leather','stick'],['stick','stick','stick']] },
  { result: 'hopper', count: 1, pattern: [['iron_ingot','','iron_ingot'],['iron_ingot','chest','iron_ingot'],['','iron_ingot','']] },
];

function tryGetCraftResult(ingredients) {
  // ingredients: flat array of item IDs (or '')
  for (const recipe of RECIPES) {
    if (recipe.shapeless) {
      const need = recipe.pattern.flat().filter(x => x);
      const have = ingredients.filter(x => x);
      if (need.length !== have.length) continue;
      const needCopy = [...need];
      let ok = true;
      for (const item of have) {
        const idx = needCopy.indexOf(item);
        if (idx === -1) { ok = false; break; }
        needCopy.splice(idx, 1);
      }
      if (ok) return { id: recipe.result, count: recipe.count };
    } else {
      // Shape match — simplified: compare flattened
      const recipeFlat = recipe.pattern.flat();
      const ingFlat = ingredients.slice(0, recipeFlat.length);
      if (recipeFlat.join(',') === ingFlat.join(',')) {
        return { id: recipe.result, count: recipe.count };
      }
    }
  }
  return null;
}
