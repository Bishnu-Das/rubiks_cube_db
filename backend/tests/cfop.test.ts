import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAndAnalyzeNotation } from '../src/lib/notation.js';
import {
  applyAlgorithm,
  createSolvedCube,
  getCaseStateForAlgorithm,
  isF2LSolved,
  isSolved,
  isUOriented,
} from '../src/lib/cubeSimulator.js';
import { F2L_CASES } from '../src/data/f2l.js';
import { OLL_CASES } from '../src/data/oll.js';
import { PLL_CASES } from '../src/data/pll.js';

test('notation validator accepts standard moves, wide, slices, rotations, and parens', () => {
  const res = validateAndAnalyzeNotation("(R U R' U') Rw2 M' x y2");
  assert.equal(res.valid, true);
  assert.equal(res.moveCount, 6);
  assert.equal(res.rotationCount, 2);
});

test('notation validator rejects invalid tokens and unmatched parens', () => {
  assert.equal(validateAndAnalyzeNotation('').valid, false);
  assert.equal(validateAndAnalyzeNotation('R U Q').valid, false);
  assert.equal(validateAndAnalyzeNotation("(R U R'").valid, false);
});

test('cube simulator preserves group identities', () => {
  let state = createSolvedCube();
  for (let i = 0; i < 6; i++) {
    state = applyAlgorithm(state, "R U R' U'");
  }
  assert.equal(isSolved(state), true);

  let hState = createSolvedCube();
  hState = applyAlgorithm(hState, 'M2 U M2 U2 M2 U M2');
  assert.equal(isSolved(hState), false);
  hState = applyAlgorithm(hState, 'M2 U M2 U2 M2 U M2');
  assert.equal(isSolved(hState), true);
});

test('dataset has exact CFOP coverage and no duplicate slugs or case numbers', () => {
  assert.equal(F2L_CASES.length, 41);
  assert.equal(OLL_CASES.length, 57);
  assert.equal(PLL_CASES.length, 21);

  const all = [...F2L_CASES, ...OLL_CASES, ...PLL_CASES];
  const slugs = new Set<string>();
  const keys = new Set<string>();

  for (const c of all) {
    assert.equal(slugs.has(c.slug), false, `Duplicate slug: ${c.slug}`);
    slugs.add(c.slug);
    const key = `${c.categorySlug}:${c.caseNumber}`;
    assert.equal(keys.has(key), false, `Duplicate caseNumber: ${key}`);
    keys.add(key);
    assert.ok(c.algorithms.length >= 1, `Case ${c.slug} must have at least 1 algorithm`);
  }
});

test('all 57 OLL algorithms orient U layer and preserve F2L', () => {
  for (const c of OLL_CASES) {
    for (const alg of c.algorithms) {
      assert.equal(validateAndAnalyzeNotation(alg.notation).valid, true, `Invalid OLL notation: ${alg.notation}`);
      const setup = getCaseStateForAlgorithm(alg.notation);
      const after = applyAlgorithm(setup, alg.notation);
      assert.equal(isUOriented(after), true, `${c.caseNumber} (${alg.notation}) failed to orient U`);
      assert.equal(isF2LSolved(after), true, `${c.caseNumber} (${alg.notation}) broke F2L`);
    }
  }
});

test('all 21 PLL algorithms solve the cube from their inverse state', () => {
  for (const c of PLL_CASES) {
    for (const alg of c.algorithms) {
      assert.equal(validateAndAnalyzeNotation(alg.notation).valid, true, `Invalid PLL notation: ${alg.notation}`);
      const setup = getCaseStateForAlgorithm(alg.notation);
      const after = applyAlgorithm(setup, alg.notation);
      assert.equal(isSolved(after), true, `${c.caseNumber} (${alg.notation}) did not solve cube`);
    }
  }
});

test('all 41 F2L algorithms solve F2L from their inverse state', () => {
  for (const c of F2L_CASES) {
    for (const alg of c.algorithms) {
      assert.equal(validateAndAnalyzeNotation(alg.notation).valid, true, `Invalid F2L notation: ${alg.notation}`);
      const setup = getCaseStateForAlgorithm(alg.notation);
      const after = applyAlgorithm(setup, alg.notation);
      assert.equal(isF2LSolved(after), true, `${c.caseNumber} (${alg.notation}) did not solve F2L`);
    }
  }
});
