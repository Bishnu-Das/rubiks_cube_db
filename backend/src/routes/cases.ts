import { Router, Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { Difficulty, Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { authenticateOptional, requireAuth, requireAdmin } from '../middleware/auth.js';
import { uploadCaseImage } from '../middleware/upload.js';
import { ApiError } from '../middleware/error.js';
import { getCaseStateForAlgorithm } from '../lib/cubeSimulator.js';

const router = Router();

const caseSchema = z.object({
  categoryId: z.string().min(1),
  subcategoryId: z.string().min(1),
  caseNumber: z.string().min(1).max(32),
  caseName: z.string().min(1).max(120),
  slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/),
  description: z.string().max(1000).default(''),
  imageUrl: z.string().nullable().optional(),
  cubeState: z.string().nullable().optional(),
  difficulty: z.nativeEnum(Difficulty).default(Difficulty.INTERMEDIATE),
  tags: z.array(z.string()).default([]),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  isVerified: z.boolean().default(true),
});

router.get('/', authenticateOptional, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {
      category,
      subcategory,
      difficulty,
      tag,
      maxMoves,
      maxRotations,
      includeInactive,
      sort = 'order',
      page = '1',
      limit = '100',
    } = req.query;

    const isAdmin = req.user?.role === 'ADMIN';
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 100));

    const where: Prisma.AlgorithmCaseWhereInput = {};
    if (!(isAdmin && includeInactive === 'true')) {
      where.isActive = true;
    }

    if (typeof category === 'string' && category) {
      where.category = { slug: category };
    }
    if (typeof subcategory === 'string' && subcategory) {
      where.subcategory = { slug: subcategory };
    }
    if (typeof difficulty === 'string' && Object.values(Difficulty).includes(difficulty as Difficulty)) {
      where.difficulty = difficulty as Difficulty;
    }
    if (typeof tag === 'string' && tag) {
      where.tags = { has: tag };
    }

    const algFilter: Prisma.AlgorithmWhereInput = {};
    if (!(isAdmin && includeInactive === 'true')) {
      algFilter.isActive = true;
    }
    if (maxMoves && !Number.isNaN(Number(maxMoves))) {
      algFilter.moveCount = { lte: Number(maxMoves) };
    }
    if (maxRotations !== undefined && maxRotations !== '' && !Number.isNaN(Number(maxRotations))) {
      algFilter.rotationCount = { lte: Number(maxRotations) };
    }
    if (Object.keys(algFilter).length > 0) {
      where.algorithms = { some: algFilter };
    }

    let orderBy: Prisma.AlgorithmCaseOrderByWithRelationInput[] = [
      { displayOrder: 'asc' },
      { caseNumber: 'asc' },
    ];
    if (sort === 'popular') {
      orderBy = [{ popularity: 'desc' }, { displayOrder: 'asc' }];
    } else if (sort === 'recent') {
      orderBy = [{ createdAt: 'desc' }];
    }

    const [total, cases] = await Promise.all([
      prisma.algorithmCase.count({ where }),
      prisma.algorithmCase.findMany({
        where,
        orderBy,
        skip: (pageNum - 1) * limitNum,
        take: limitNum,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subcategory: { select: { id: true, name: true, slug: true } },
          algorithms: {
            where: isAdmin && includeInactive === 'true' ? {} : { isActive: true },
            orderBy: [{ isRecommended: 'desc' }, { displayOrder: 'asc' }, { moveCount: 'asc' }],
          },
        },
      }),
    ]);

    res.json({
      data: cases,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/slug/:slug', authenticateOptional, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = String(req.params.slug);
    const isAdmin = req.user?.role === 'ADMIN';

    const item = await prisma.algorithmCase.findUnique({
      where: { slug },
      include: {
        category: true,
        subcategory: true,
        algorithms: {
          where: isAdmin ? {} : { isActive: true },
          orderBy: [{ isRecommended: 'desc' }, { displayOrder: 'asc' }, { moveCount: 'asc' }],
        },
      },
    });

    if (!item || (!item.isActive && !isAdmin)) {
      throw new ApiError(404, 'Algorithm case not found');
    }

    res.json({ data: item });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', authenticateOptional, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const isAdmin = req.user?.role === 'ADMIN';

    const item = await prisma.algorithmCase.findUnique({
      where: { id },
      include: {
        category: true,
        subcategory: true,
        algorithms: {
          where: isAdmin ? {} : { isActive: true },
          orderBy: [{ isRecommended: 'desc' }, { displayOrder: 'asc' }, { moveCount: 'asc' }],
        },
      },
    });

    if (!item || (!item.isActive && !isAdmin)) {
      throw new ApiError(404, 'Algorithm case not found');
    }

    res.json({ data: item });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = caseSchema.parse(req.body);
    const created = await prisma.algorithmCase.create({
      data,
      include: { category: true, subcategory: true, algorithms: true },
    });
    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const data = caseSchema.partial().parse(req.body);
    const updated = await prisma.algorithmCase.update({
      where: { id },
      data,
      include: { category: true, subcategory: true, algorithms: true },
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    await prisma.algorithmCase.delete({ where: { id } });
    res.json({ message: 'Case deleted' });
  } catch (err) {
    next(err);
  }
});

function removeUploadedFileIfLocal(imageUrl: string | null | undefined): void {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const filename = path.basename(imageUrl);
  const fullPath = path.join(env.uploadDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}

// Upload or update custom case image
router.post(
  '/:id/image',
  requireAuth,
  uploadCaseImage.single('image'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id);
      if (!req.file) {
        throw new ApiError(400, 'Image file is required');
      }
      const existing = await prisma.algorithmCase.findUnique({ where: { id }, select: { imageUrl: true } });
      if (!existing) {
        removeUploadedFileIfLocal(`/uploads/${req.file.filename}`);
        throw new ApiError(404, 'Algorithm case not found');
      }
      removeUploadedFileIfLocal(existing.imageUrl);

      const imageUrl = `/uploads/${req.file.filename}`;
      const updated = await prisma.algorithmCase.update({
        where: { id },
        data: { imageUrl },
      });
      res.json({ data: updated, imageUrl });
    } catch (err) {
      next(err);
    }
  }
);

// Delete custom case image (reverts to programmatic cube diagram)
router.delete('/:id/image', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const existing = await prisma.algorithmCase.findUnique({ where: { id }, select: { imageUrl: true } });
    if (!existing) {
      throw new ApiError(404, 'Algorithm case not found');
    }
    removeUploadedFileIfLocal(existing.imageUrl);

    const updated = await prisma.algorithmCase.update({
      where: { id },
      data: { imageUrl: null },
    });
    res.json({ data: updated, message: 'Case image deleted' });
  } catch (err) {
    next(err);
  }
});

// Recompute cubeState from a selected algorithm
router.post('/:id/sync-state', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const { notation } = z.object({ notation: z.string().min(1) }).parse(req.body);
    const state = getCaseStateForAlgorithm(notation);
    const updated = await prisma.algorithmCase.update({
      where: { id },
      data: { cubeState: JSON.stringify(state) },
    });
    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
