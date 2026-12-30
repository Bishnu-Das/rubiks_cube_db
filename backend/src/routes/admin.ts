import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { Difficulty } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateAndAnalyzeNotation } from '../lib/notation.js';
import { getCaseStateForAlgorithm } from '../lib/cubeSimulator.js';
import { ApiError } from '../middleware/error.js';

const router = Router();
router.use(requireAuth, requireAdmin);

const importItemSchema = z.object({
  categorySlug: z.string().min(1),
  subcategorySlug: z.string().min(1),
  caseNumber: z.string().min(1),
  caseName: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  description: z.string().optional().default(''),
  difficulty: z.nativeEnum(Difficulty).optional().default(Difficulty.INTERMEDIATE),
  tags: z.array(z.string()).optional().default([]),
  notation: z.string().min(1),
  title: z.string().optional(),
  executionNotes: z.string().optional(),
  fingerTricks: z.string().optional(),
  isRecommended: z.boolean().optional().default(false),
  source: z.string().optional(),
});

type ImportItem = z.infer<typeof importItemSchema>;

function parseCsv(csvText: string): Array<Record<string, string>> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    out.push(current.trim());
    return out;
  };

  const headers = splitLine(lines[0]);
  const rows: Array<Record<string, string>> = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitLine(lines[i]);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? '';
    });
    rows.push(row);
  }
  return rows;
}

function normalizeRawRows(format: 'json' | 'csv', payload: string): unknown[] {
  if (format === 'json') {
    const parsed = JSON.parse(payload);
    if (!Array.isArray(parsed)) {
      throw new ApiError(400, 'JSON import payload must be an array of items.');
    }
    return parsed;
  }

  return parseCsv(payload).map((r) => ({
    categorySlug: r.categorySlug,
    subcategorySlug: r.subcategorySlug,
    caseNumber: r.caseNumber,
    caseName: r.caseName,
    slug: r.slug,
    description: r.description || '',
    difficulty: (r.difficulty || 'INTERMEDIATE').toUpperCase(),
    tags: r.tags ? r.tags.split('|').map((t) => t.trim()).filter(Boolean) : [],
    notation: r.notation,
    title: r.title || undefined,
    executionNotes: r.executionNotes || undefined,
    fingerTricks: r.fingerTricks || undefined,
    isRecommended: r.isRecommended === 'true' || r.isRecommended === '1',
    source: r.source || undefined,
  }));
}

interface PreviewRowResult {
  rowIndex: number;
  valid: boolean;
  isDuplicateCase: boolean;
  isDuplicateAlgorithm: boolean;
  errors: string[];
  item?: ImportItem & { moveCount: number; rotationCount: number };
}

async function validateImportRows(rawItems: unknown[]): Promise<PreviewRowResult[]> {
  const categories = await prisma.category.findMany({ include: { subcategories: true } });
  const existingCases = await prisma.algorithmCase.findMany({
    select: { id: true, slug: true, algorithms: { select: { notation: true } } },
  });

  const catMap = new Map(categories.map((c) => [c.slug, c]));
  const caseBySlug = new Map(existingCases.map((c) => [c.slug, c]));

  const results: PreviewRowResult[] = [];

  rawItems.forEach((raw, idx) => {
    const errors: string[] = [];
    const parsed = importItemSchema.safeParse(raw);
    if (!parsed.success) {
      results.push({
        rowIndex: idx + 1,
        valid: false,
        isDuplicateCase: false,
        isDuplicateAlgorithm: false,
        errors: parsed.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`),
      });
      return;
    }

    const item = parsed.data;
    const cat = catMap.get(item.categorySlug);
    if (!cat) {
      errors.push(`Unknown categorySlug "${item.categorySlug}"`);
    } else {
      const sub = cat.subcategories.find((s) => s.slug === item.subcategorySlug);
      if (!sub) {
        errors.push(`Unknown subcategorySlug "${item.subcategorySlug}" in category "${item.categorySlug}"`);
      }
    }

    const notationCheck = validateAndAnalyzeNotation(item.notation);
    if (!notationCheck.valid) {
      errors.push(notationCheck.error || 'Invalid notation');
    }

    const existingCase = caseBySlug.get(item.slug);
    const isDuplicateCase = Boolean(existingCase);
    const isDuplicateAlgorithm = Boolean(
      existingCase?.algorithms.some((a) => a.notation.trim() === item.notation.trim())
    );

    results.push({
      rowIndex: idx + 1,
      valid: errors.length === 0,
      isDuplicateCase,
      isDuplicateAlgorithm,
      errors,
      item: {
        ...item,
        moveCount: notationCheck.moveCount,
        rotationCount: notationCheck.rotationCount,
      },
    });
  });

  return results;
}

const importRequestSchema = z.object({
  format: z.enum(['json', 'csv']),
  payload: z.string().min(1),
});

router.post('/import/preview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { format, payload } = importRequestSchema.parse(req.body);
    const rawItems = normalizeRawRows(format, payload);
    const preview = await validateImportRows(rawItems);
    res.json({
      data: {
        totalRows: preview.length,
        validRows: preview.filter((r) => r.valid).length,
        errorRows: preview.filter((r) => !r.valid).length,
        duplicateCases: preview.filter((r) => r.isDuplicateCase).length,
        duplicateAlgorithms: preview.filter((r) => r.isDuplicateAlgorithm).length,
        rows: preview,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/import/commit', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { format, payload } = importRequestSchema.parse(req.body);
    const rawItems = normalizeRawRows(format, payload);
    const preview = await validateImportRows(rawItems);

    const invalid = preview.filter((r) => !r.valid);
    if (invalid.length > 0) {
      throw new ApiError(400, `Import contains ${invalid.length} invalid row(s). Fix errors before committing.`, invalid);
    }

    const categories = await prisma.category.findMany({ include: { subcategories: true } });
    const catMap = new Map(categories.map((c) => [c.slug, c]));

    let createdCases = 0;
    let createdAlgorithms = 0;
    let skippedAlgorithms = 0;

    await prisma.$transaction(async (tx) => {
      for (const row of preview) {
        const item = row.item!;
        const cat = catMap.get(item.categorySlug)!;
        const sub = cat.subcategories.find((s) => s.slug === item.subcategorySlug)!;

        let targetCase = await tx.algorithmCase.findUnique({ where: { slug: item.slug } });
        if (!targetCase) {
          targetCase = await tx.algorithmCase.create({
            data: {
              categoryId: cat.id,
              subcategoryId: sub.id,
              caseNumber: item.caseNumber,
              caseName: item.caseName,
              slug: item.slug,
              description: item.description,
              difficulty: item.difficulty,
              tags: item.tags,
              cubeState: JSON.stringify(getCaseStateForAlgorithm(item.notation)),
              isActive: true,
              isVerified: true,
            },
          });
          createdCases++;
        }

        const existingAlg = await tx.algorithm.findFirst({
          where: { caseId: targetCase.id, notation: item.notation.trim() },
        });
        if (existingAlg) {
          skippedAlgorithms++;
          continue;
        }

        if (item.isRecommended) {
          await tx.algorithm.updateMany({
            where: { caseId: targetCase.id, isRecommended: true },
            data: { isRecommended: false },
          });
        }

        await tx.algorithm.create({
          data: {
            caseId: targetCase.id,
            notation: item.notation.trim(),
            moveCount: item.moveCount,
            rotationCount: item.rotationCount,
            difficulty: item.difficulty,
            title: item.title ?? null,
            executionNotes: item.executionNotes ?? null,
            fingerTricks: item.fingerTricks ?? null,
            isRecommended: item.isRecommended,
            source: item.source ?? null,
            isActive: true,
          },
        });
        createdAlgorithms++;
      }
    });

    res.status(201).json({
      data: {
        createdCases,
        createdAlgorithms,
        skippedAlgorithms,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
