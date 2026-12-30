export type Difficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  createdAt?: string;
}

export interface Subcategory {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  _count?: { cases: number };
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  subcategories: Subcategory[];
  _count?: { cases: number };
}

export interface Algorithm {
  id: string;
  caseId: string;
  notation: string;
  moveCount: number;
  rotationCount: number;
  difficulty: Difficulty;
  title: string | null;
  executionNotes: string | null;
  fingerTricks: string | null;
  isRecommended: boolean;
  displayOrder: number;
  isActive: boolean;
  source: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AlgorithmCase {
  id: string;
  categoryId: string;
  subcategoryId: string;
  caseNumber: string;
  caseName: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  cubeState: string | null;
  difficulty: Difficulty;
  tags: string[];
  displayOrder: number;
  isActive: boolean;
  isVerified: boolean;
  popularity: number;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; slug: string };
  subcategory: { id: string; name: string; slug: string };
  algorithms: Algorithm[];
}

export interface FavoriteItem {
  id: string;
  userId: string;
  caseId: string;
  preferredAlgorithmId: string | null;
  createdAt: string;
  algorithmCase: AlgorithmCase;
  preferredAlgorithm: Algorithm | null;
}

export interface StatisticsData {
  totalCases: number;
  totalAlgorithms: number;
  f2lCases: number;
  ollCases: number;
  pllCases: number;
  categories: Category[];
  recentlyAdded: AlgorithmCase[];
  popularCases: AlgorithmCase[];
  recentlyUpdatedAlgs: Array<
    Algorithm & {
      algorithmCase: {
        id: string;
        caseNumber: string;
        caseName: string;
        slug: string;
        category: { slug: string; name: string };
      };
    }
  >;
}
