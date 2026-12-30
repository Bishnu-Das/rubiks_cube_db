import bcrypt from 'bcryptjs';
import { prisma } from '../src/lib/prisma.js';
import { env } from '../src/config/env.js';
import { validateAndAnalyzeNotation } from '../src/lib/notation.js';
import { getCaseStateForAlgorithm } from '../src/lib/cubeSimulator.js';
import { CATEGORIES_SEED } from '../src/data/categories.js';
import { F2L_CASES } from '../src/data/f2l.js';
import { OLL_CASES } from '../src/data/oll.js';
import { PLL_CASES, type CaseSeed } from '../src/data/pll.js';

async function main() {
  console.log('Starting idempotent database seed...');

  // 1. Seed default Admin user if not exists (never overwrite existing admin password/edits)
  const existingAdmin = await prisma.user.findUnique({
    where: { email: env.adminSeedEmail },
  });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(env.adminSeedPassword, 10);
    await prisma.user.create({
      data: {
        username: env.adminSeedUsername,
        email: env.adminSeedEmail,
        passwordHash,
        role: 'ADMIN',
      },
    });
    console.log(`Created admin user: ${env.adminSeedEmail}`);
  }

  // 2. Upsert categories and subcategories without overwriting existing admin edits
  const catIdBySlug = new Map<string, string>();
  const subIdBySlug = new Map<string, string>();

  for (const cat of CATEGORIES_SEED) {
    const dbCat = await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        displayOrder: cat.displayOrder,
      },
      update: {}, // Preserve admin edits on re-seed
    });
    catIdBySlug.set(cat.slug, dbCat.id);

    for (const sub of cat.subcategories) {
      const dbSub = await prisma.subcategory.upsert({
        where: { slug: sub.slug },
        create: {
          categoryId: dbCat.id,
          name: sub.name,
          slug: sub.slug,
          description: sub.description,
          displayOrder: sub.displayOrder,
        },
        update: {}, // Preserve admin edits on re-seed
      });
      subIdBySlug.set(sub.slug, dbSub.id);
    }
  }

  // 3. Seed all cases and algorithms idempotently
  const allCases: CaseSeed[] = [...F2L_CASES, ...OLL_CASES, ...PLL_CASES];
  let createdCases = 0;
  let createdAlgorithms = 0;

  for (const c of allCases) {
    const categoryId = catIdBySlug.get(c.categorySlug);
    const subcategoryId = subIdBySlug.get(c.subcategorySlug);
    if (!categoryId || !subcategoryId) {
      throw new Error(`Missing category/subcategory for ${c.slug}`);
    }

    const primaryAlg = c.algorithms.find((a) => a.isRecommended) || c.algorithms[0];
    const computedState = JSON.stringify(getCaseStateForAlgorithm(primaryAlg.notation));

    let dbCase = await prisma.algorithmCase.findUnique({ where: { slug: c.slug } });
    if (!dbCase) {
      dbCase = await prisma.algorithmCase.create({
        data: {
          categoryId,
          subcategoryId,
          caseNumber: c.caseNumber,
          caseName: c.caseName,
          slug: c.slug,
          description: c.description,
          cubeState: computedState,
          difficulty: c.difficulty,
          tags: c.tags,
          displayOrder: c.displayOrder,
          popularity: c.popularity ?? 50,
          isActive: true,
          isVerified: true,
        },
      });
      createdCases++;
    }

    for (let idx = 0; idx < c.algorithms.length; idx++) {
      const alg = c.algorithms[idx];
      const analysis = validateAndAnalyzeNotation(alg.notation);
      if (!analysis.valid) {
        throw new Error(`Invalid notation in seed for ${c.slug}: ${alg.notation} (${analysis.error})`);
      }

      const existingAlg = await prisma.algorithm.findFirst({
        where: {
          caseId: dbCase.id,
          notation: alg.notation.trim(),
        },
      });

      if (!existingAlg) {
        await prisma.algorithm.create({
          data: {
            caseId: dbCase.id,
            notation: alg.notation.trim(),
            moveCount: analysis.moveCount,
            rotationCount: analysis.rotationCount,
            difficulty: alg.difficulty,
            title: alg.title ?? null,
            executionNotes: alg.executionNotes ?? null,
            fingerTricks: alg.fingerTricks ?? null,
            isRecommended: alg.isRecommended,
            displayOrder: idx,
            isActive: true,
            source: alg.source,
          },
        });
        createdAlgorithms++;
      }
    }
  }

  console.log(
    `Seed complete. Created ${createdCases} new cases and ${createdAlgorithms} new algorithms (total dataset: ${allCases.length} cases).`
  );
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
