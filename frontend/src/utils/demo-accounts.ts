/**
 * Demo credentials shown on the login pages.
 * Must stay in sync with `backend/src/scripts/seed-demo.ts`.
 *
 * Passwords are intentionally plain text for this demo. Remove the demo
 * credentials card and rotate these credentials before a real production
 * launch.
 */
export const DEMO_ACCOUNTS = {
  customer: {
    email: 'demo.customer@flavorswift.test',
    password: 'DemoCustomer123!',
  },
  restaurantOwner: {
    email: 'demo.owner@flavorswift.test',
    password: 'DemoOwner123!',
  },
  admin: {
    email: 'demo.admin@flavorswift.test',
    password: 'DemoAdmin123!',
  },
} as const;

export type DemoAccountRole = keyof typeof DEMO_ACCOUNTS;

const DEMO_ACCOUNT_EMAILS: string[] = [
  DEMO_ACCOUNTS.customer.email,
  DEMO_ACCOUNTS.restaurantOwner.email,
  DEMO_ACCOUNTS.admin.email,
  // Extra seeded owner accounts that are not advertised on the login card but
  // must still be protected from password changes.
  'demo.owner.bella@flavorswift.test',
  'demo.owner.burger@flavorswift.test',
];

/** True when the address belongs to a seeded demo account. */
export const isDemoAccountEmail = (email?: string | null): boolean => {
  if (!email) return false;
  return DEMO_ACCOUNT_EMAILS.includes(email.trim().toLowerCase());
};
