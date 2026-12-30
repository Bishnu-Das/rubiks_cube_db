import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError } from '../middleware/error.js';

const router = Router();

const favoriteSchema = z.object({
  caseId: z.string().min(1),
  preferredAlgorithmId: z.string().nullable().optional(),
});

router.get('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const favorites = await prisma.favorite.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      include: {
        algorithmCase: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
            subcategory: { select: { id: true, name: true, slug: true } },
            algorithms: {
              where: { isActive: true },
              orderBy: [{ isRecommended: 'desc' }, { displayOrder: 'asc' }],
            },
          },
        },
        preferredAlgorithm: true,
      },
    });
    res.json({ data: favorites });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { caseId, preferredAlgorithmId } = favoriteSchema.parse(req.body);
    const userId = req.user!.userId;

    const existingCase = await prisma.algorithmCase.findUnique({ where: { id: caseId } });
    if (!existingCase) {
      throw new ApiError(404, 'Case not found');
    }

    const favorite = await prisma.favorite.upsert({
      where: {
        userId_caseId: { userId, caseId },
      },
      create: {
        userId,
        caseId,
        preferredAlgorithmId: preferredAlgorithmId ?? null,
      },
      update: {
        ...(preferredAlgorithmId !== undefined ? { preferredAlgorithmId } : {}),
      },
      include: {
        preferredAlgorithm: true,
      },
    });

    res.status(201).json({ data: favorite });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idOrCaseId = String(req.params.id);
    const userId = req.user!.userId;

    const byId = await prisma.favorite.findFirst({
      where: { id: idOrCaseId, userId },
    });

    if (byId) {
      await prisma.favorite.delete({ where: { id: byId.id } });
      res.json({ message: 'Favorite removed' });
      return;
    }

    const byCase = await prisma.favorite.findUnique({
      where: { userId_caseId: { userId, caseId: idOrCaseId } },
    });
    if (!byCase) {
      throw new ApiError(404, 'Favorite not found');
    }

    await prisma.favorite.delete({ where: { id: byCase.id } });
    res.json({ message: 'Favorite removed' });
  } catch (err) {
    next(err);
  }
});

export default router;
