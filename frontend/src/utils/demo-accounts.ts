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
    email: 'demo.customer@foodieflow.test',
    password: 'DemoCustomer123!',
  },
  restaurantOwner: {
    email: 'demo.owner@foodieflow.test',
    password: 'DemoOwner123!',
  },
  admin: {
    email: 'demo.admin@foodieflow.test',
    password: 'DemoAdmin123!',
  },
} as const;

export type DemoAccountRole = keyof typeof DEMO_ACCOUNTS;
