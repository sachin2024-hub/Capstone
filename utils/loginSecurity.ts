import storage from './storage';

const FAIL_KEY = 'rr_login_fail_count';
const LOCKOUT_KEY = 'rr_login_lockout_until';

/** Wait time after each failed attempt: 15s → 30s → 60s (then stays 60s). */
export function getLockoutSeconds(failureCount: number): number {
  if (failureCount <= 1) return 15;
  if (failureCount === 2) return 30;
  return 60;
}

export async function getLoginSecurityState(): Promise<{
  failureCount: number;
  lockoutUntil: number;
}> {
  const [failStr, lockStr] = await Promise.all([
    storage.getItem(FAIL_KEY),
    storage.getItem(LOCKOUT_KEY),
  ]);
  return {
    failureCount: failStr ? parseInt(failStr, 10) : 0,
    lockoutUntil: lockStr ? parseInt(lockStr, 10) : 0,
  };
}

export async function recordFailedLogin(): Promise<number> {
  const { failureCount } = await getLoginSecurityState();
  const next = failureCount + 1;
  const waitSec = getLockoutSeconds(next);
  const lockoutUntil = Date.now() + waitSec * 1000;

  await Promise.all([
    storage.setItem(FAIL_KEY, String(next)),
    storage.setItem(LOCKOUT_KEY, String(lockoutUntil)),
  ]);

  return waitSec;
}

export async function resetLoginSecurity(): Promise<void> {
  await Promise.all([
    storage.deleteItem(FAIL_KEY),
    storage.deleteItem(LOCKOUT_KEY),
  ]);
}

export function getRemainingLockoutSeconds(lockoutUntil: number): number {
  const remaining = Math.ceil((lockoutUntil - Date.now()) / 1000);
  return Math.max(0, remaining);
}
