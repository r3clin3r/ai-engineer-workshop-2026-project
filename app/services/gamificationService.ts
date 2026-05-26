import { eq } from "drizzle-orm";
import { db } from "~/db";
import { users } from "~/db/schema";

// Level definitions based on PRD
const LEVEL_THRESHOLDS = [
  { level: 1, name: "Beginner", threshold: 0 },
  { level: 2, name: "Student", threshold: 100 },
  { level: 3, name: "Apprentice", threshold: 250 },
  { level: 4, name: "Practitioner", threshold: 500 },
  { level: 5, name: "Scholar", threshold: 900 },
  { level: 6, name: "Specialist", threshold: 1500 },
  { level: 7, name: "Expert", threshold: 2500 },
  { level: 8, name: "Master", threshold: 4000 },
  { level: 9, name: "Sage", threshold: 6000 },
  { level: 10, name: "Legend", threshold: 8500 },
];

export interface LevelInfo {
  level: number;
  name: string;
  threshold: number;
}

export interface GamificationState {
  totalPoints: number;
  level: {
    number: number;
    name: string;
    pointsToNext: number;
    progressPercent: number;
  };
  streak: {
    current: number;
    best: number;
    lastLessonCompletedAt: string | null;
    streakExpiresAt: string | null;
  };
}

export interface UserGamificationData {
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  lastLessonCompletedAt: string | null;
}

/**
 * Get level information based on total points.
 * Returns the highest level the user has achieved.
 */
export function getLevelInfo(points: number): LevelInfo {
  for (let i = LEVEL_THRESHOLDS.length - 1; i >= 0; i--) {
    if (points >= LEVEL_THRESHOLDS[i].threshold) {
      return LEVEL_THRESHOLDS[i];
    }
  }
  return LEVEL_THRESHOLDS[0];
}

/**
 * Calculate points needed to reach the next level.
 * Returns 0 if at max level.
 */
export function calculatePointsToNextLevel(points: number): number {
  const currentLevel = getLevelInfo(points);
  const currentLevelIndex = LEVEL_THRESHOLDS.findIndex(
    (l) => l.level === currentLevel.level
  );

  // At max level
  if (currentLevelIndex >= LEVEL_THRESHOLDS.length - 1) {
    return 0;
  }

  const nextLevel = LEVEL_THRESHOLDS[currentLevelIndex + 1];
  return nextLevel.threshold - points;
}

/**
 * Calculate progress percentage toward next level.
 */
export function calculateLevelProgressPercent(points: number): number {
  const currentLevel = getLevelInfo(points);
  const currentLevelIndex = LEVEL_THRESHOLDS.findIndex(
    (l) => l.level === currentLevel.level
  );

  // At max level, always 100%
  if (currentLevelIndex >= LEVEL_THRESHOLDS.length - 1) {
    return 100;
  }

  const nextLevel = LEVEL_THRESHOLDS[currentLevelIndex + 1];
  const pointsNeeded = nextLevel.threshold - currentLevel.threshold;
  const pointsEarned = points - currentLevel.threshold;

  return Math.round((pointsEarned / pointsNeeded) * 100);
}

/**
 * Get complete gamification state for a user.
 */
export function getGamificationState(
  userData: UserGamificationData
): GamificationState {
  const levelInfo = getLevelInfo(userData.totalPoints);
  const pointsToNext = calculatePointsToNextLevel(userData.totalPoints);
  const progressPercent = calculateLevelProgressPercent(userData.totalPoints);

  // Calculate streak expiration (48 hours from last lesson completion)
  let streakExpiresAt: string | null = null;
  if (userData.lastLessonCompletedAt) {
    const lastCompleted = new Date(userData.lastLessonCompletedAt);
    const expiresAt = new Date(lastCompleted.getTime() + 48 * 60 * 60 * 1000);
    streakExpiresAt = expiresAt.toISOString();
  }

  return {
    totalPoints: userData.totalPoints,
    level: {
      number: levelInfo.level,
      name: levelInfo.name,
      pointsToNext,
      progressPercent,
    },
    streak: {
      current: userData.currentStreak,
      best: userData.bestStreak,
      lastLessonCompletedAt: userData.lastLessonCompletedAt,
      streakExpiresAt,
    },
  };
}

/**
 * Fetch user gamification data from the database.
 */
export function getUserGamificationData(userId: number): UserGamificationData | undefined {
  const user = db
    .select({
      totalPoints: users.totalPoints,
      currentStreak: users.currentStreak,
      bestStreak: users.bestStreak,
      lastLessonCompletedAt: users.lastLessonCompletedAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .get();

  return user;
}
