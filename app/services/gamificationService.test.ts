import { describe, it, expect } from "vitest";
import {
  getLevelInfo,
  calculatePointsToNextLevel,
  getGamificationState,
} from "./gamificationService";

describe("gamificationService", () => {
  describe("getLevelInfo", () => {
    it("returns level 1: Beginner for 0 points", () => {
      const info = getLevelInfo(0);
      expect(info.level).toBe(1);
      expect(info.name).toBe("Beginner");
    });

    it("returns level 1: Beginner for 99 points", () => {
      const info = getLevelInfo(99);
      expect(info.level).toBe(1);
      expect(info.name).toBe("Beginner");
    });

    it("returns level 2: Student for 100 points", () => {
      const info = getLevelInfo(100);
      expect(info.level).toBe(2);
      expect(info.name).toBe("Student");
    });

    it("returns level 2: Student for 249 points", () => {
      const info = getLevelInfo(249);
      expect(info.level).toBe(2);
      expect(info.name).toBe("Student");
    });

    it("returns level 3: Apprentice for 250 points", () => {
      const info = getLevelInfo(250);
      expect(info.level).toBe(3);
      expect(info.name).toBe("Apprentice");
    });

    it("returns level 10: Legend for 10000 points", () => {
      const info = getLevelInfo(10000);
      expect(info.level).toBe(10);
      expect(info.name).toBe("Legend");
    });

    it("returns level 10: Legend for points above max", () => {
      const info = getLevelInfo(15000);
      expect(info.level).toBe(10);
      expect(info.name).toBe("Legend");
    });
  });

  describe("calculatePointsToNextLevel", () => {
    it("returns 100 points needed for level 1 at 0 points", () => {
      const pointsNeeded = calculatePointsToNextLevel(0);
      expect(pointsNeeded).toBe(100);
    });

    it("returns 1 point needed for level 2 at 99 points", () => {
      const pointsNeeded = calculatePointsToNextLevel(99);
      expect(pointsNeeded).toBe(1);
    });

    it("returns 150 points needed for level 2 at 100 points (level 3 needs 250)", () => {
      const pointsNeeded = calculatePointsToNextLevel(100);
      expect(pointsNeeded).toBe(150);
    });

    it("returns 0 for max level", () => {
      const pointsNeeded = calculatePointsToNextLevel(10000);
      expect(pointsNeeded).toBe(0);
    });
  });

  describe("getGamificationState", () => {
    it("returns default state for new user", () => {
      const state = getGamificationState({
        totalPoints: 0,
        currentStreak: 0,
        bestStreak: 0,
        lastLessonCompletedAt: null,
      });

      expect(state.totalPoints).toBe(0);
      expect(state.level.number).toBe(1);
      expect(state.level.name).toBe("Beginner");
      expect(state.level.pointsToNext).toBe(100);
      expect(state.streak.current).toBe(0);
      expect(state.streak.best).toBe(0);
    });

    it("calculates progress percentage correctly", () => {
      const state = getGamificationState({
        totalPoints: 50,
        currentStreak: 0,
        bestStreak: 0,
        lastLessonCompletedAt: null,
      });

      expect(state.level.progressPercent).toBe(50);
    });

    it("returns correct streak information", () => {
      const state = getGamificationState({
        totalPoints: 150,
        currentStreak: 5,
        bestStreak: 10,
        lastLessonCompletedAt: "2026-05-26T14:30:00Z",
      });

      expect(state.streak.current).toBe(5);
      expect(state.streak.best).toBe(10);
      expect(state.streak.lastLessonCompletedAt).toBe("2026-05-26T14:30:00Z");
    });
  });
});
