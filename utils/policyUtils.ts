import storage from '@/utils/storage';

export const POLICY_KEY = 'policy_accepted_v1';

export async function hasPolicyBeenAccepted(): Promise<boolean> {
  const val = await storage.getItem(POLICY_KEY);
  return val === 'true';
}

export async function acceptPolicy(): Promise<void> {
  await storage.setItem(POLICY_KEY, 'true');
}
