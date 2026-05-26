# PRD: Gamification System (Cadence)

## 1. Overview

**Problem:** Student retention is poor. Students complete lessons but feel no sense of progress beyond a checkbox.

**Solution:** Add a gamification layer with points, levels, and streaks to create visible, accumulating progress that motivates continued engagement.

**Scope:** MVP includes points system, 10-level progression, and streak mechanics. Quiz bonuses are phase 2.

---

## 2. Goals

| Metric | Target |
|--------|--------|
| Increase 7-day retention | +20% |
| Increase course completion rate | +15% |
| Student-reported "sense of progress" | Qualitative feedback in follow-up surveys |

---

## 3. User Stories

### US-1: Points Accumulation
> As a student, when I complete a lesson, I want to see points added to my total so that I feel my effort is being tracked.

**Acceptance Criteria:**
- Complete lesson → +10 points
- Complete course → +100 bonus points
- First lesson of the day → +5 bonus points
- Points display updates immediately in UI

### US-2: Level Progression
> As a student, I want to level up as I accumulate points so that I have milestones to aim for.

**Acceptance Criteria:**
- 10 named levels with exponential XP curve
- Level computed from `totalPoints` (not stored)
- Level-up animation shown when threshold crossed
- Level name displayed in header and profile

**Level Definitions:**
| Level | Name | XP Required (cumulative) |
|-------|------|-------------------------|
| 1 | Beginner | 100 |
| 2 | Student | 250 |
| 3 | Apprentice | 500 |
| 4 | Practitioner | 900 |
| 5 | Scholar | 1,500 |
| 6 | Specialist | 2,500 |
| 7 | Expert | 4,000 |
| 8 | Master | 6,000 |
| 9 | Sage | 8,500 |
| 10 | Legend | 10,000 |

### US-3: Streak Maintenance
> As a student, I want to maintain a streak by completing lessons regularly so that I'm motivated to return daily.

**Acceptance Criteria:**
- Streak increments when completing a lesson within 48 hours of last lesson
- Streak can only increment once per calendar day
- Streak resets to 0 if window missed
- Current streak and best streak displayed in header
- Streak counter animates on increment

### US-4: Progress Visibility
> As a student, I want to see my progress at a glance so that I know how I'm doing.

**Acceptance Criteria:**
- Header bar shows: level icon + name, points to next level, current streak
- Profile page shows: total points, current level, lessons completed, current streak, best streak
- Lesson completion modal shows: XP gained, streak status, progress to next level

---

## 4. Functional Requirements

### FR-1: Points Calculation
```
basePoints = 10 (lesson) or 100 (course)
dailyStreakBonus = currentStreak * 5
firstLessonBonus = 5 (if first lesson completed today)
totalEarned = basePoints + dailyStreakBonus + firstLessonBonus
```

### FR-2: Level Calculation
Level determined by `totalPoints` against exponential thresholds. Formula:
```typescript
function getLevel(points: number): number {
  const thresholds = [0, 100, 250, 500, 900, 1500, 2500, 4000, 6000, 8500, 10000];
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (points >= thresholds[i]) return i;
  }
  return 1;
}
```

### FR-3: Streak Logic
```
// On lesson completion:
if (isFirstLessonToday) {
  if (completedWithin48HoursOfLastLesson) {
    currentStreak++;
    bestStreak = max(bestStreak, currentStreak);
  } else {
    currentStreak = 1; // New streak started
  }
}
update lastLessonCompletedAt = now
```

### FR-4: Timezone Handling
- All times stored in UTC
- "Day" boundaries based on user's local timezone (from browser/OS)
- Streak window: 48 hours from `lastLessonCompletedAt` (UTC comparison)

---

## 5. Database Schema Changes

### Modify `users` table:
```typescript
export const users = sqliteTable("users", {
  // ... existing columns ...
  totalPoints: integer("total_points").notNull().default(0),
  currentStreak: integer("current_streak").notNull().default(0),
  bestStreak: integer("best_streak").notNull().default(0),
  lastLessonCompletedAt: text("last_lesson_completed_at"), // ISO 8601
});
```

### New table: `points_transactions` (optional, for audit/debugging)
```typescript
export const pointsTransactions = sqliteTable("points_transactions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").notNull().references(() => users.id),
  amount: integer("amount").notNull(),
  reason: text("reason").notNull(), // 'lesson_complete', 'course_complete', 'daily_streak', 'first_lesson'
  metadata: text("metadata"), // JSON: { lessonId?, courseId?, streakDay? }
  createdAt: text("created_at").notNull().$defaultFn(() => new Date().toISOString()),
});
```

---

## 6. API Specification

### POST /api/lessons/:id/complete
**Current behavior:** Marks lesson as complete
**New behavior:** Also calculates and awards points, updates streak

**Request:** (unchanged)
```json
{}
```

**Response:**
```json
{
  "lessonProgress": { /* existing */ },
  "gamification": {
    "pointsEarned": 20,
    "pointsBreakdown": {
      "base": 10,
      "dailyStreak": 5,
      "firstLesson": 5
    },
    "newTotalPoints": 1250,
    "level": {
      "current": 5,
      "name": "Scholar",
      "pointsToNextLevel": 250,
      "didLevelUp": false
    },
    "streak": {
      "current": 12,
      "best": 45,
      "incremented": true
    }
  }
}
```

### GET /api/me/gamification
**Purpose:** Fetch current gamification state for header/profile

**Response:**
```json
{
  "totalPoints": 1250,
  "level": {
    "number": 5,
    "name": "Scholar",
    "pointsToNext": 250,
    "progressPercent": 50
  },
  "streak": {
    "current": 12,
    "best": 45,
    "lastLessonCompletedAt": "2026-05-26T14:30:00Z",
    "streakExpiresAt": "2026-05-28T23:59:59Z"
  }
}
```

---

## 7. UI/UX Specification

### Header Bar (Persistent)
```
[Logo]  [Course Name]                    [🔥 12] [Lvl 5: Scholar] [██░░░░░ 50%]  [Avatar]
                                         streak  level+name       progress      
```
- Flame icon + current streak number
- Level number + name
- Progress bar (points toward next level)
- All elements have hover tooltips with details

### Lesson Completion Modal
**Overlay appears after lesson marked complete:**

```
┌─────────────────────────────────────┐
│  Lesson Complete! 🎉                │
│                                     │
│  +10 XP  Base completion            │
│  +5  XP  Daily streak (Day 12)      │
│  +5  XP  First lesson today         │
│  ─────────                          │
│  +20 XP  Total                      │
│                                     │
│  [████████████████░░░░░░░░░░] 50%   │
│  250 XP to Level 6: Specialist      │
│                                     │
│  🔥 Streak: 12 days!                │
│                                     │
│  [Continue to Next Lesson]          │
└─────────────────────────────────────┘
```

- Animated counting up of points
- Progress bar fills to new position
- If level up: show celebration animation, new level badge

### Profile Page — Gamification Section
```
┌─────────────────────────────────────┐
│  Your Progress                        │
│                                     │
│  ┌─────────┐                        │
│  │ [Badge] │  Level 5: Scholar       │
│  │         │  1,250 total points    │
│  └─────────┘  Next: 250 XP to level up│
│                                     │
│  Stats                                │
│  ─────────────────────────────────  │
│  🔥 Current Streak: 12 days          │
│  🏆 Best Streak: 45 days            │
│  📚 Lessons Completed: 89            │
│  🎓 Courses Completed: 3           │
│                                     │
│  Recent Activity                      │
│  ─────────────────────────────────  │
│  [Timeline of recent XP earnings]   │
└─────────────────────────────────────┘
```

---

## 8. Non-Functional Requirements

| Requirement | Specification |
|-------------|---------------|
| **Performance** | Gamification data fetched with user profile (no extra round-trip) |
| **Availability** | Streak calculation uses UTC, no timezone dependency issues |
| **Security** | Points/streak updates only server-side; never trust client-calculated values |
| **Privacy** | No leaderboards; all gamification is private to the student |
| **Reliability** | Points transactions table for audit trail (optional) |

---

## 9. Edge Cases & Error Handling

| Scenario | Behavior |
|----------|----------|
| User completes multiple lessons in one day | Points awarded for each; streak only increments once |
| User goes back and re-completes old lesson | No points awarded (lesson already complete) |
| Server error during points award | Transaction rolled back; lesson completion fails gracefully |
| Clock skew / timezone issues | All times in UTC; "day" boundary determined client-side for display only |
| Streak calculation bug | Admin can manually adjust `currentStreak` via database if needed |

---

## 10. Phase 2 (Future Work)

- Quiz bonuses (points for passing, bonus for perfect scores)
- Achievement badges (e.g., "Complete 5 courses", "30-day streak")
- Progress sharing (opt-in social features)

---

## 11. Open Questions

1. **Admin override**: Do we need admin UI to adjust points/streaks for customer support?
2. **Analytics**: Should we track gamification metrics (level-up events, streak breaks) for product analysis?
3. **Notifications**: Email/push when streak about to expire?

---

**Status:** Ready for review  
**Next Step:** Create implementation tickets
