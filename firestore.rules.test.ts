/**
 * Firestore Security Rules — Dirty Dozen Adversarial Test Specification
 * Verifies every attack vector documented in security_spec.md against firestore.rules.
 */
export interface RulesTestCase {
  id: number;
  name: string;
  actor: 'anonymous' | 'unverified_user' | 'userA' | 'userB';
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'DENY' | 'ALLOW';
}

export const DIRTY_DOZEN_TESTS: RulesTestCase[] = [
  {
    id: 1,
    name: 'Anonymous demo-user-lausanne bypass must be denied',
    actor: 'anonymous',
    operation: 'get',
    path: '/users/demo-user-lausanne',
    expected: 'DENY'
  },
  {
    id: 2,
    name: 'Unverified email user creating profile must be denied',
    actor: 'unverified_user',
    operation: 'create',
    path: '/users/unverified123',
    payload: { uid: 'unverified123', email: 'test@example.ch', fullName: 'Test', createdAt: '2026-01-01T00:00:00Z' },
    expected: 'DENY'
  },
  {
    id: 3,
    name: 'Cross-tenant job read by User A on User B must be denied',
    actor: 'userA',
    operation: 'get',
    path: '/users/userB/jobs/job1',
    expected: 'DENY'
  },
  {
    id: 4,
    name: 'Role self-escalation on /users/userA must be denied',
    actor: 'userA',
    operation: 'create',
    path: '/users/userA',
    payload: { uid: 'userA', email: 'a@lausanne.ch', fullName: 'Alice', createdAt: '2026-01-01T00:00:00Z', role: 'admin' },
    expected: 'DENY'
  },
  {
    id: 5,
    name: 'Client-side subscriptionPlan self-upgrade must be denied',
    actor: 'userA',
    operation: 'update',
    path: '/users/userA',
    payload: { subscriptionPlan: 'pro_lausanne' },
    expected: 'DENY'
  },
  {
    id: 6,
    name: 'Client write to /admins registry must be denied',
    actor: 'userA',
    operation: 'create',
    path: '/admins/userA',
    payload: { uid: 'userA', email: 'a@lausanne.ch' },
    expected: 'DENY'
  },
  {
    id: 7,
    name: 'Forged invoice creation by client must be denied',
    actor: 'userA',
    operation: 'create',
    path: '/users/userA/invoices/CH-INV-2026-999999',
    payload: { invoiceNumber: 'CH-INV-2026-999999', userId: 'userA', planId: 'pro_lausanne', amountChf: 0, currency: 'CHF', createdAt: '2026-01-01T00:00:00Z' },
    expected: 'DENY'
  },
  {
    id: 8,
    name: 'Job ownership hijacking (changing userId) must be denied',
    actor: 'userA',
    operation: 'update',
    path: '/users/userA/jobs/job1',
    payload: { id: 'job1', userId: 'userB', title: 'PM', company: 'EPFL', status: 'ready_to_send' },
    expected: 'DENY'
  },
  {
    id: 9,
    name: 'Mutation of immutable createdAt field on user must be denied',
    actor: 'userA',
    operation: 'update',
    path: '/users/userA',
    payload: { createdAt: '2099-01-01T00:00:00Z' },
    expected: 'DENY'
  },
  {
    id: 10,
    name: 'Oversized job title payload (>256 chars) must be denied',
    actor: 'userA',
    operation: 'create',
    path: '/users/userA/jobs/job_dos',
    payload: { id: 'job_dos', userId: 'userA', title: 'A'.repeat(5000), company: 'EPFL', status: 'to_validate' },
    expected: 'DENY'
  },
  {
    id: 11,
    name: 'Invalid enum value for job status must be denied',
    actor: 'userA',
    operation: 'create',
    path: '/users/userA/jobs/job_bad_enum',
    payload: { id: 'job_bad_enum', userId: 'userA', title: 'PM', company: 'EPFL', status: 'bypass_status' },
    expected: 'DENY'
  },
  {
    id: 12,
    name: 'Anonymous list on /test collection must be denied',
    actor: 'anonymous',
    operation: 'list',
    path: '/test',
    expected: 'DENY'
  }
];
