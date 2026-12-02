/**
 * Demo accounts created by `scripts/seed-demo.ts`.
 *
 * These accounts are shared for the evaluator walkthrough. Their passwords are
 * owned by the seed and must not be changed from the app, otherwise one visitor
 * could lock every later visitor out of the demo. Keep the frontend copy
 * (`frontend/src/utils/demo-accounts.ts`) in sync with this list.
 */
export const DEMO_EMAILS = {
  customer: 'demo.customer@flavorswift.test',
  owner: 'demo.owner@flavorswift.test',
  admin: 'demo.admin@flavorswift.test',
  bella: 'demo.owner.bella@flavorswift.test',
  burger: 'demo.owner.burger@flavorswift.test',
} as const;

export const DEMO_OWNER_EMAILS: string[] = [
  DEMO_EMAILS.owner,
  DEMO_EMAILS.bella,
  DEMO_EMAILS.burger,
];

export const DEMO_USER_EMAILS: string[] = [
  DEMO_EMAILS.customer,
  DEMO_EMAILS.owner,
  DEMO_EMAILS.admin,
  DEMO_EMAILS.bella,
  DEMO_EMAILS.burger,
];

const DEMO_USER_EMAIL_SET = new Set(DEMO_USER_EMAILS);

/** True when the address belongs to a seeded demo account. */
export const isDemoAccountEmail = (email?: string | null): boolean => {
  if (!email) return false;
  return DEMO_USER_EMAIL_SET.has(email.trim().toLowerCase());
};
