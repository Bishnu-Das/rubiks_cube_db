import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();

const categorySchema = z.object({
  name: z.string().min(1).max(64),
  slug: z.string().min(1).max(64).regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).default(''),
  displayOrder: z.number().int().min(0).default(0),
});

const subcategorySchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(1).max(80),
  slug: z.string().min(1).max(80).regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).default(''),
  displayOrder: z.number().int().min(0).default(0),
});

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { displayOrder: 'asc' },
      include: {
        subcategories: {
          orderBy: { displayOrder: 'asc' },
          include: {
            _count: { select: { cases: { where: { isActive: true } } } },
          },
        },
        _count: { select: { cases: { where: { isActive: true } } } },
      },
    });
    res.json({ data: categories });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = categorySchema.parse(req.body);
    const category = await prisma.category.create({ data });
    res.status(201).json({ data: category });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const data = categorySchema.partial().parse(req.body);
    const category = await prisma.category.update({
      where: { id },
      data,
    });
    res.json({ data: category });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    await prisma.category.delete({ where: { id } });
    res.json({ message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
});

// Subcategory endpoints
router.post('/subcategories', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = subcategorySchema.parse(req.body);
    const sub = await prisma.subcategory.create({ data });
    res.status(201).json({ data: sub });
  } catch (err) {
    next(err);
  }
});

router.put('/subcategories/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const data = subcategorySchema.partial().parse(req.body);
    const sub = await prisma.subcategory.update({
      where: { id },
      data,
    });
    res.json({ data: sub });
  } catch (err) {
    next(err);
  }
});

router.delete('/subcategories/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    await prisma.subcategory.delete({ where: { id } });
    res.json({ message: 'Subcategory deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
