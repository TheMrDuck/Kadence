/**
 * Integration tests for the complete collaboration workflow:
 * 1. Import external plan
 * 2. Convert plan task to Goal/Todo
 * 3. Create collaboration between two users
 * 4. Submit solutions from both users
 * 5. Rate submissions
 * 6. Record final decision and winner
 *
 * Run with: npm test -- --run tests/integration/collaborations.integration.test.ts
 * Note: Requires real DATABASE_URL to be set
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest'

// Check if running with database
const isDbConfigured = (() => {
  try {
    return !!(process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.NEON_DATABASE_URL)
  } catch {
    return false
  }
})()

// Test data
const TEST_USER_1 = {
  id: 'user-integration-test-1',
  email: 'partner1@test.local',
  name: 'Partner One',
};

const TEST_USER_2 = {
  id: 'user-integration-test-2',
  email: 'partner2@test.local',
  name: 'Partner Two',
};

const PLAN_IMPORT_DATA = {
  name: 'Integration Test Plan',
  description: 'For testing import → conversion → collaboration workflow',
  weeks: [
    {
      weekNumber: 1,
      title: 'Foundations',
      projects: [
        {
          name: 'Test Project',
          tasks: [
            {
              title: 'Test Task 1',
              description: 'A simple task for integration testing',
              skills: ['Testing'],
              estimatedMinutes: 60,
            },
            {
              title: 'Test Task 2',
              description: 'Another task for collaboration testing',
              skills: ['Integration'],
              estimatedMinutes: 120,
            },
          ],
        },
      ],
    },
  ],
};

const itIntegration = isDbConfigured ? it : it.skip
const describeIntegration = isDbConfigured ? describe : describe.skip

describeIntegration('Collaboration Integration Tests', () => {
  let planId: string;
  let planTaskId: string;
  let collaborationId: string;
  let submission1Id: string;
  let submission2Id: string;

  beforeAll(async () => {
    console.log('Setup: Test users should exist in database');
  });

  afterAll(async () => {
    console.log('Cleanup: Integration test data can be deleted');
  });

  describeIntegration('Step 1: Import External Plan', () => {
    itIntegration('should import a structured plan successfully', async () => {
      const response = await fetch('/api/external-plans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_USER_1.id}`, // Mock auth header
        },
        body: JSON.stringify({
          sourceData: PLAN_IMPORT_DATA,
          sourceType: 'integration-test',
        }),
      });

      expect(response.status).toBe(201);
      const data = await response.json();
      planId = data.id;

      expect(data).toHaveProperty('id');
      expect(data).toHaveProperty('weeks');
      expect(data.weeks.length).toBeGreaterThan(0);
      expect(data.weeks[0].projects.length).toBeGreaterThan(0);
    });

    itIntegrationshould retrieve the imported plan', async () => {
      const response = await fetch(`/api/external-plans/${planId}`, {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.id).toBe(planId);
      expect(data.name).toBe(PLAN_IMPORT_DATA.name);
    });

    itIntegrationshould list all plans for the user', async () => {
      const response = await fetch('/api/external-plans', {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });

      expect(response.status).toBe(200);
      const data = await response.json();
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThan(0);
      expect(data.some((p: any) => p.id === planId)).toBe(true);
    });
  });

  describeIntegration 2: Convert Plan Task to Internal System', () => {
    itIntegrationshould get a plan task to convert', async () => {
      // First, fetch the plan to get task details
      const planResponse = await fetch(`/api/external-plans/${planId}`, {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });
      const plan = await planResponse.json();

      // Extract first task ID
      planTaskId = plan.weeks[0].projects[0].tasks[0].id;
      expect(planTaskId).toBeDefined();
    });

    itIntegrationshould convert a plan task to a Goal', async () => {
      const response = await fetch(`/api/plan-tasks/${planTaskId}/convert`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_USER_1.id}`,
        },
        body: JSON.stringify({
          conversionType: 'goal',
          title: 'Integration Test Goal',
          description: 'Converted from external plan task',
        }),
      });

      expect(response.status).toBe(201);
      const data = await response.json();

      expect(data).toHaveProperty('goalId');
      expect(data).toHaveProperty('trackingId');
      expect(data.conversionType).toBe('goal');
    });

    itIntegrationshould convert a plan task to a Todo', async () => {
      const response = await fetch(`/api/plan-tasks/${planTaskId}/convert`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_USER_1.id}`,
        },
        body: JSON.stringify({
          conversionType: 'todo',
          title: 'Integration Test Todo',
          description: 'Another conversion test',
        }),
      });

      expect(response.status).toBe(201);
      const data = await response.json();

      expect(data).toHaveProperty('todoId');
      expect(data).toHaveProperty('trackingId');
      expect(data.conversionType).toBe('todo');
    });
  });

  describeIntegration 3: Create Collaboration', () => {
    itIntegrationshould create a collaboration between two users', async () => {
      const response = await fetch('/api/collaborations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_USER_1.id}`,
        },
        body: JSON.stringify({
          planTaskId,
          user2Id: TEST_USER_2.id,
        }),
      });

      expect(response.status).toBe(201);
      const data = await response.json();

      collaborationId = data.id;
      expect(data).toHaveProperty('id');
      expect(data.user1Id).toBe(TEST_USER_1.id);
      expect(data.user2Id).toBe(TEST_USER_2.id);
      expect(data.status).toBe('active');
      expect(data.planTaskId).toBe(planTaskId);
    });

    itIntegrationshould retrieve collaboration details', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.id).toBe(collaborationId);
      expect(data.status).toBe('active');
      expect(data.submissions).toHaveLength(0);
    });

    itIntegrationshould list user collaborations', async () => {
      const response = await fetch('/api/collaborations', {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(Array.isArray(data)).toBe(true);
      expect(data.some((c: any) => c.id === collaborationId)).toBe(true);
    });
  });

  describeIntegration 4: Submit Solutions', () => {
    itIntegrationshould allow user 1 to submit their solution', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_USER_1.id}`,
        },
        body: JSON.stringify({
          artifacts: 'https://github.com/partner1/solution',
          notes: 'I used a clean and readable approach with proper error handling.',
        }),
      });

      expect(response.status).toBe(201);
      const data = await response.json();

      submission1Id = data.id;
      expect(data).toHaveProperty('id');
      expect(data.userId).toBe(TEST_USER_1.id);
      expect(data.artifacts).toBe('https://github.com/partner1/solution');
    });

    itIntegrationshould prevent user 1 from submitting twice', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_USER_1.id}`,
        },
        body: JSON.stringify({
          artifacts: 'https://github.com/partner1/solution-2',
          notes: 'Another attempt',
        }),
      });

      expect([400, 409]).toContain(response.status); // Conflict or Bad Request
    });

    itIntegrationshould allow user 2 to submit their solution', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${TEST_USER_2.id}`,
        },
        body: JSON.stringify({
          artifacts: `function solve(n) {
  let result = [];
  for (let i = 1; i <= n; i++) {
    result.push(i);
  }
  return result;
}`,
          notes: 'Simple and efficient solution with O(n) complexity.',
        }),
      });

      expect(response.status).toBe(201);
      const data = await response.json();

      submission2Id = data.id;
      expect(data.userId).toBe(TEST_USER_2.id);
    });

    itIntegrationshould show both submissions in collaboration', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.submissions).toHaveLength(2);
      expect(data.submissions.some((s: any) => s.id === submission1Id)).toBe(true);
      expect(data.submissions.some((s: any) => s.id === submission2Id)).toBe(true);
    });
  });

  describeIntegration 5: Rate Submissions', () => {
    itIntegrationshould allow user 1 to rate user 2 submission', async () => {
      const response = await fetch(
        `/api/collaborations/${collaborationId}/rate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TEST_USER_1.id}`,
          },
          body: JSON.stringify({
            submissionId: submission2Id,
            scores: {
              readability: 9,
              robustness: 8,
              simplicity: 10,
            },
            feedback: 'Excellent solution! Very clean and easy to understand.',
          }),
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.scores.readability).toBe(9);
      expect(data.scores.robustness).toBe(8);
      expect(data.scores.simplicity).toBe(10);
      expect(data.feedback).toContain('Excellent');
    });

    itIntegrationshould prevent user 2 from rating user 2 submission', async () => {
      const response = await fetch(
        `/api/collaborations/${collaborationId}/rate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TEST_USER_2.id}`,
          },
          body: JSON.stringify({
            submissionId: submission2Id,
            scores: {
              readability: 5,
              robustness: 5,
              simplicity: 5,
            },
          }),
        }
      );

      expect([400, 403]).toContain(response.status); // Bad Request or Forbidden
    });

    itIntegrationshould allow user 2 to rate user 1 submission', async () => {
      const response = await fetch(
        `/api/collaborations/${collaborationId}/rate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TEST_USER_2.id}`,
          },
          body: JSON.stringify({
            submissionId: submission1Id,
            scores: {
              readability: 8,
              robustness: 9,
              simplicity: 7,
            },
            feedback: 'Good implementation with solid error handling.',
          }),
        }
      );

      expect(response.status).toBe(200);
    });

    itIntegrationshould show scores on both submissions', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      const sub1 = data.submissions.find((s: any) => s.id === submission1Id);
      const sub2 = data.submissions.find((s: any) => s.id === submission2Id);

      expect(sub1.reviewScores).toBeDefined();
      expect(sub2.reviewScores).toBeDefined();
      expect(sub1.reviewScores.robustness).toBe(9);
      expect(sub2.reviewScores.simplicity).toBe(10);
    });
  });

  describeIntegration 6: Record Decision', () => {
    itIntegrationshould allow recording a winner', async () => {
      const response = await fetch(
        `/api/collaborations/${collaborationId}/decide`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TEST_USER_1.id}`,
          },
          body: JSON.stringify({
            winnerId: TEST_USER_2.id,
            hybridFlag: true,
            notes: 'User 2 had the cleaner approach, but we merged the error handling from User 1.',
          }),
        }
      );

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.winnerId).toBe(TEST_USER_2.id);
      expect(data.hybridFlag).toBe(true);
      expect(data.notes).toContain('cleaner approach');
    });

    itIntegrationshould mark collaboration as completed', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });

      expect(response.status).toBe(200);
      const data = await response.json();

      expect(data.status).toBe('completed');
      expect(data.decision).toBeDefined();
      expect(data.decision.winnerId).toBe(TEST_USER_2.id);
    });

    itIntegrationshould be accessible to both users', async () => {
      const response2 = await fetch(`/api/collaborations/${collaborationId}`, {
        headers: { 'Authorization': `Bearer ${TEST_USER_2.id}` },
      });

      expect(response2.status).toBe(200);
      const data = await response2.json();

      expect(data.status).toBe('completed');
      expect(data.decision.winnerId).toBe(TEST_USER_2.id);
    });
  });

  describe('Error Handling', () => {
    itIntegrationshould reject collaboration without auth', async () => {
      const response = await fetch('/api/collaborations');
      expect([401, 403]).toContain(response.status);
    });

    itIntegrationshould reject invalid submission data', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer user-test-999`,
        },
        body: JSON.stringify({
          artifacts: '', // Empty artifacts - invalid
          notes: 'test',
        }),
      });

      expect([400, 404]).toContain(response.status);
    });

    itIntegrationshould reject rating with invalid scores', async () => {
      const response = await fetch(
        `/api/collaborations/${collaborationId}/rate`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${TEST_USER_1.id}`,
          },
          body: JSON.stringify({
            submissionId: submission2Id,
            scores: {
              readability: 11, // Invalid - max is 10
              robustness: 5,
              simplicity: 5,
            },
          }),
        }
      );

      expect([400, 422]).toContain(response.status);
    });

    itIntegrationshould reject accessing other user collaboration', async () => {
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        headers: { 'Authorization': 'Bearer user-not-in-collaboration' },
      });

      expect([403, 404]).toContain(response.status);
    });
  });

  describe('End-to-End Workflow', () => {
    itIntegrationshould complete full workflow from plan to decision', async () => {
      // This test validates the entire flow works together
      expect(planId).toBeDefined();
      expect(planTaskId).toBeDefined();
      expect(collaborationId).toBeDefined();
      expect(submission1Id).toBeDefined();
      expect(submission2Id).toBeDefined();

      // Verify final state
      const response = await fetch(`/api/collaborations/${collaborationId}`, {
        headers: { 'Authorization': `Bearer ${TEST_USER_1.id}` },
      });

      const data = await response.json();
      expect(data.status).toBe('completed');
      expect(data.submissions).toHaveLength(2);
      expect(data.submissions[0].reviewScores).toBeDefined();
      expect(data.submissions[1].reviewScores).toBeDefined();
      expect(data.decision).toBeDefined();
    });
  });
});
