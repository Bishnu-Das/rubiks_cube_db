import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Difficulty } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { authenticateOptional, requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateAndAnalyzeNotation } from '../lib/notation.js';
import { getCaseStateForAlgorithm } from '../lib/cubeSimulator.js';
import { ApiError } from '../middleware/error.js';

const router = Router();

const algorithmSchema = z.object({
  notation: z.string().min(1).max(300),
  title: z.string().max(100).nullable().optional(),
  difficulty: z.nativeEnum(Difficulty).default(Difficulty.INTERMEDIATE),
  executionNotes: z.string().max(1000).nullable().optional(),
  fingerTricks: z.string().max(500).nullable().optional(),
  isRecommended: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
  source: z.string().max(255).nullable().optional(),
});

// GET /api/cases/:id/algorithms
router.get('/cases/:id/algorithms', authenticateOptional, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const caseId = String(req.params.id);
    const isAdmin = req.user?.role === 'ADMIN';
    const sort = String(req.query.sort || 'recommended');

    let orderBy: Array<Record<string, 'asc' | 'desc'>> = [
      { isRecommended: 'desc' },
      { displayOrder: 'asc' },
    ];
    if (sort === 'moves') {
      orderBy = [{ moveCount: 'asc' }, { rotationCount: 'asc' }];
    } else if (sort === 'rotations') {
      orderBy = [{ rotationCount: 'asc' }, { moveCount: 'asc' }];
    } else if (sort === 'beginner') {
      orderBy = [{ difficulty: 'asc' }, { moveCount: 'asc' }];
    } else if (sort === 'advanced') {
      orderBy = [{ difficulty: 'desc' }, { moveCount: 'asc' }];
    }

    const algorithms = await prisma.algorithm.findMany({
      where: {
        caseId,
        ...(isAdmin ? {} : { isActive: true }),
      },
      orderBy,
    });

    res.json({ data: algorithms });
  } catch (err) {
    next(err);
  }
});

// POST /api/cases/:id/algorithms (any authenticated user can add an alternative algorithm)
router.post('/cases/:id/algorithms', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const caseId = String(req.params.id);
    const body = algorithmSchema.parse(req.body);
    const isAdmin = req.user?.role === 'ADMIN';
    const allowRecommended = isAdmin ? body.isRecommended : false;

    const analysis = validateAndAnalyzeNotation(body.notation);
    if (!analysis.valid) {
      throw new ApiError(400, analysis.error || 'Invalid algorithm notation');
    }

    const existingCase = await prisma.algorithmCase.findUnique({ where: { id: caseId } });
    if (!existingCase) {
      throw new ApiError(404, 'Algorithm case not found');
    }

    const created = await prisma.$transaction(async (tx) => {
      if (allowRecommended) {
        await tx.algorithm.updateMany({
          where: { caseId, isRecommended: true },
          data: { isRecommended: false },
        });
      }

      const alg = await tx.algorithm.create({
        data: {
          caseId,
          notation: body.notation.trim(),
          moveCount: analysis.moveCount,
          rotationCount: analysis.rotationCount,
          difficulty: body.difficulty,
          title: body.title ?? null,
          executionNotes: body.executionNotes ?? null,
          fingerTricks: body.fingerTricks ?? null,
          isRecommended: allowRecommended,
          displayOrder: body.displayOrder,
          isActive: true,
          source: body.source ?? null,
        },
      });

      // If case had no cubeState yet, compute it from this algorithm
      if (!existingCase.cubeState) {
        await tx.algorithmCase.update({
          where: { id: caseId },
          data: { cubeState: JSON.stringify(getCaseStateForAlgorithm(alg.notation)) },
        });
      }

      return alg;
    });

    res.status(201).json({ data: created });
  } catch (err) {
    next(err);
  }
});

// PUT /api/algorithms/:id (any authenticated user can update algorithm details; only ADMIN can toggle isRecommended)
router.put('/algorithms/:id', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    const body = algorithmSchema.partial().parse(req.body);
    const isAdmin = req.user?.role === 'ADMIN';
    if (!isAdmin) {
      delete body.isRecommended;
    }

    const existing = await prisma.algorithm.findUnique({ where: { id } });
    if (!existing) {
      throw new ApiError(404, 'Algorithm not found');
    }

    let moveCount = existing.moveCount;
    let rotationCount = existing.rotationCount;
    let preservedNotation = existing.notation;

    if (body.notation !== undefined) {
      const analysis = validateAndAnalyzeNotation(body.notation);
      if (!analysis.valid) {
        throw new ApiError(400, analysis.error || 'Invalid algorithm notation');
      }
      moveCount = analysis.moveCount;
      rotationCount = analysis.rotationCount;
      preservedNotation = body.notation.trim();
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (body.isRecommended === true) {
        await tx.algorithm.updateMany({
          where: { caseId: existing.caseId, isRecommended: true, NOT: { id } },
          data: { isRecommended: false },
        });
      }

      return tx.algorithm.update({
        where: { id },
        data: {
          ...body,
          notation: preservedNotation,
          moveCount,
          rotationCount,
        },
      });
    });

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/algorithms/:id
router.delete('/algorithms/:id', requireAuth, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = String(req.params.id);
    await prisma.algorithm.delete({ where: { id } });
    res.json({ message: 'Algorithm deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
