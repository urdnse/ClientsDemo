export interface LogoutApiResult {
  success: boolean;
  status?: number;
  error?: string;
}

export type LogoutOutcome =
  | { ok: true }
  | { ok: false; error: string };

/**
 * Executes admin sign-out only navigating away when server-side session revocation succeeds.
 */
export async function performAdminLogout(
  logoutRequest: () => Promise<LogoutApiResult>,
  onSuccess: () => void
): Promise<LogoutOutcome> {
  try {
    const result = await logoutRequest();
    if (!result || result.success !== true) {
      return {
        ok: false,
        error:
          result?.error ||
          "Sign out failed because the server could not revoke your session. Please retry.",
      };
    }

    onSuccess();
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error && err.message
          ? err.message
          : "Sign out failed due to a network or server error.",
    };
  }
}
