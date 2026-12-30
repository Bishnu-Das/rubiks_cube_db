import { Router, Request, Response, NextFunction } from 'express';
import { Difficulty } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = String(req.query.q || '').trim();
    const category = String(req.query.category || '').trim();
    const difficulty = String(req.query.difficulty || '').trim();
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 40));

    const where: Record<string, unknown> = {
      isActive: true,
    };

    if (category) {
      where.category = { slug: category };
    }
    if (difficulty && Object.values(Difficulty).includes(difficulty as Difficulty)) {
      where.difficulty = difficulty;
    }

    if (q) {
      where.OR = [
        { caseName: { contains: q, mode: 'insensitive' } },
        { caseNumber: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { tags: { has: q.toLowerCase() } },
        {
          algorithms: {
            some: {
              isActive: true,
              notation: { contains: q, mode: 'insensitive' },
            },
          },
        },
      ];
    }

    const results = await prisma.algorithmCase.findMany({
      where,
      take: limit,
      orderBy: [{ displayOrder: 'asc' }, { caseNumber: 'asc' }],
      include: {
        category: { select: { id: true, name: true, slug: true } },
        subcategory: { select: { id: true, name: true, slug: true } },
        algorithms: {
          where: { isActive: true },
          orderBy: [{ isRecommended: 'desc' }, { displayOrder: 'asc' }],
        },
      },
    });

    res.json({ data: results, total: results.length });
  } catch (err) {
    next(err);
  }
});

export default router;
