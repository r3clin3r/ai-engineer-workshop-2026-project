import { data } from "react-router";
import type { Route } from "./+types/api.me.gamification";
import { getCurrentUserId } from "~/lib/session";
import {
  getGamificationState,
  getUserGamificationData,
} from "~/services/gamificationService";

/**
 * GET /api/me/gamification
 * Returns the current user's gamification state.
 */
export async function loader({ request }: Route.LoaderArgs) {
  const currentUserId = await getCurrentUserId(request);
  if (!currentUserId) {
    throw data("Unauthorized", { status: 401 });
  }

  const userData = getUserGamificationData(currentUserId);

  if (!userData) {
    throw data("User not found", { status: 404 });
  }

  const gamificationState = getGamificationState(userData);

  return gamificationState;
}
