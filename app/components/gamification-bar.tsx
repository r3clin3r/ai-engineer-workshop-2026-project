import { Flame, Trophy } from "lucide-react";

interface GamificationData {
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

interface GamificationBarProps {
  data: GamificationData | null;
}

export function GamificationBar({ data }: GamificationBarProps) {
  if (!data) return null;

  return (
    <div className="border-t border-sidebar-border p-3">
      <div className="flex items-center justify-between gap-2">
        {/* Streak */}
        <div className="flex items-center gap-1.5" title="Current Streak">
          <Flame className="size-4 text-orange-500" />
          <span className="text-sm font-medium">{data.streak.current}</span>
        </div>

        {/* Level */}
        <div
          className="flex items-center gap-1.5"
          title={`Level ${data.level.number}: ${data.level.name}`}
        >
          <Trophy className="size-4 text-yellow-500" />
          <span className="text-sm font-medium">
            Lvl {data.level.number}: {data.level.name}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-2">
        <div className="flex items-center justify-between text-xs text-sidebar-foreground/50">
          <span>{data.totalPoints} points</span>
          {data.level.pointsToNext > 0 && (
            <span>{data.level.pointsToNext} to next</span>
          )}
        </div>
        <div className="mt-1 h-1.5 rounded-full bg-sidebar-accent">
          <div
            className="h-1.5 rounded-full bg-primary"
            style={{ width: `${data.level.progressPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
