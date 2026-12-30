export interface CategorySeed {
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  subcategories: Array<{
    name: string;
    slug: string;
    description: string;
    displayOrder: number;
  }>;
}

export const CATEGORIES_SEED: CategorySeed[] = [
  {
    name: 'F2L',
    slug: 'f2l',
    description: 'First Two Layers — pairing and inserting corner-edge pairs into their slots.',
    displayOrder: 1,
    subcategories: [
      {
        name: 'F2L Basic',
        slug: 'f2l-basic',
        description: 'Fundamental corner-edge pairing and insertion cases.',
        displayOrder: 1,
      },
      {
        name: 'F2L Advanced',
        slug: 'f2l-advanced',
        description: 'Efficient slot-trapped, flipped, and rotationless F2L solutions.',
        displayOrder: 2,
      },
    ],
  },
  {
    name: 'OLL',
    slug: 'oll',
    description: 'Orientation of the Last Layer — orienting all yellow stickers on the U face.',
    displayOrder: 2,
    subcategories: [
      {
        name: 'OLL Two-Look Edge',
        slug: 'oll-two-look-edge',
        description: 'Step 1 of Two-Look OLL: orienting the four U-layer edges to form the yellow cross.',
        displayOrder: 1,
      },
      {
        name: 'OLL Two-Look Corner',
        slug: 'oll-two-look-corner',
        description: 'Step 2 of Two-Look OLL: orienting the four U-layer corners (OCLL).',
        displayOrder: 2,
      },
      {
        name: 'OLL Full',
        slug: 'oll-full',
        description: 'Complete 57-case Orientation of the Last Layer set.',
        displayOrder: 3,
      },
    ],
  },
  {
    name: 'PLL',
    slug: 'pll',
    description: 'Permutation of the Last Layer — permuting all U-layer pieces to solve the cube.',
    displayOrder: 3,
    subcategories: [
      {
        name: 'PLL Two-Look Corner',
        slug: 'pll-two-look-corner',
        description: 'Step 1 of Two-Look PLL: permuting corners (adjacent or diagonal swap).',
        displayOrder: 1,
      },
      {
        name: 'PLL Two-Look Edge',
        slug: 'pll-two-look-edge',
        description: 'Step 2 of Two-Look PLL: permuting edges (Ua, Ub, H, Z).',
        displayOrder: 2,
      },
      {
        name: 'PLL Full',
        slug: 'pll-full',
        description: 'Complete 21-case Permutation of the Last Layer set.',
        displayOrder: 3,
      },
    ],
  },
];
