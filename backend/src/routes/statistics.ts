import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      totalCases,
      totalAlgorithms,
      categories,
      recentlyAdded,
      popularCases,
      recentlyUpdatedAlgs,
    ] = await Promise.all([
      prisma.algorithmCase.count({ where: { isActive: true } }),
      prisma.algorithm.count({ where: { isActive: true } }),
      prisma.category.findMany({
        orderBy: { displayOrder: 'asc' },
        include: {
          _count: { select: { cases: { where: { isActive: true } } } },
        },
      }),
      prisma.algorithmCase.findMany({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
        take: 6,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true, slug: true } },
          algorithms: {
            where: { isActive: true },
            orderBy: [{ isRecommended: 'desc' }, { displayOrder: 'asc' }],
          },
        },
      }),
      prisma.algorithmCase.findMany({
        where: { isActive: true },
        orderBy: [{ popularity: 'desc' }, { displayOrder: 'asc' }],
        take: 6,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true, slug: true } },
          algorithms: {
            where: { isActive: true },
            orderBy: [{ isRecommended: 'desc' }, { displayOrder: 'asc' }],
          },
        },
      }),
      prisma.algorithm.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 8,
        include: {
          algorithmCase: {
            select: {
              id: true,
              caseNumber: true,
              caseName: true,
              slug: true,
              category: { select: { slug: true, name: true } },
            },
          },
        },
      }),
    ]);

    const countsByCategory: Record<string, number> = {};
    for (const cat of categories) {
      countsByCategory[cat.slug] = cat._count.cases;
    }

    res.json({
      data: {
        totalCases,
        totalAlgorithms,
        f2lCases: countsByCategory['f2l'] || 0,
        ollCases: countsByCategory['oll'] || 0,
        pllCases: countsByCategory['pll'] || 0,
        categories,
        recentlyAdded,
        popularCases,
        recentlyUpdatedAlgs,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
