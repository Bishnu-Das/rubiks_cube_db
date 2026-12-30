import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { ApiError } from '../middleware/error.js';

const router = Router();
router.use(requireAuth);

const checkSchema = z.object({
  algorithmId: z.string().min(1),
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.checkedAlgorithm.findMany({
      where: { userId: req.user!.userId },
      select: { id: true, algorithmId: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ data: items });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { algorithmId } = checkSchema.parse(req.body);
    const alg = await prisma.algorithm.findUnique({ where: { id: algorithmId } });
    if (!alg) {
      throw new ApiError(404, 'Algorithm not found');
    }

    const checked = await prisma.checkedAlgorithm.upsert({
      where: {
        userId_algorithmId: {
          userId: req.user!.userId,
          algorithmId,
        },
      },
      create: {
        userId: req.user!.userId,
        algorithmId,
      },
      update: {},
    });
    res.status(201).json({ data: checked });
  } catch (err) {
    next(err);
  }
});

router.delete('/:algorithmId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const algorithmId = String(req.params.algorithmId);
    await prisma.checkedAlgorithm.deleteMany({
      where: {
        userId: req.user!.userId,
        algorithmId,
      },
    });
    res.json({ message: 'Algorithm unchecked' });
  } catch (err) {
    next(err);
  }
});

export default router;
