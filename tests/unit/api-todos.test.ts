import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GET, POST, PUT, DELETE } from '../../app/api/todos/route';

describe('API: Todo Endpoints', () => {
  describe('GET /api/todos', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should return 200 with todos list', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve([
            {
              id: 'todo-1',
              title: 'Buy groceries',
              completed: false,
            },
            {
              id: 'todo-2',
              title: 'Clean the house',
              completed: true,
            },
          ]),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos', {
        method: 'GET',
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBe(2);
    });

    it('should return 200 with empty list', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve([]),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos', {
        method: 'GET',
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBe(0);
    });

    it('should filter by completed status', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve([
            {
              id: 'todo-1',
              title: 'Todo 1',
              completed: true,
            },
          ]),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos?completed=true', {
        method: 'GET',
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.length).toBe(1);
      expect(data[0].completed).toBe(true);
    });

    it('should filter by priority', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve([
            {
              id: 'todo-1',
              title: 'Todo 1',
              priority: 'high',
            },
          ]),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos?priority=high', {
        method: 'GET',
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.length).toBe(1);
      expect(data[0].priority).toBe('high');
    });

    it('should filter by search', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve([
            {
              id: 'todo-1',
              title: 'Buy groceries',
            },
          ]),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos?search=groceries', {
        method: 'GET',
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.length).toBe(1);
      expect(data[0].title.toLowerCase()).toContain('groceries');
    });

    it('should handle pagination', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve([
            {
              id: 'todo-1',
              title: 'Todo 1',
            },
          ]),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos?page=1&limit=10', {
        method: 'GET',
      });

      const response = await GET(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(Array.isArray(data)).toBe(true);
    });

    it('should return 500 with server error', async () => {
      global.fetch = vi.fn(() =>
        Promise.reject(new Error('Server error'))
      );

      const request = new Request('http://localhost:3000/api/todos', {
        method: 'GET',
      });

      const response = await GET(request);

      expect(response.status).toBe(500);
    });
  });

  describe('POST /api/todos', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should create new todo', async () => {
      const newTodo = {
        title: 'Buy groceries',
        description: 'Milk, eggs, bread',
        priority: 'medium',
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            id: 'new-todo-id',
            ...newTodo,
            completed: false,
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos', {
        method: 'POST',
        body: JSON.stringify(newTodo),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.id).toBeDefined();
      expect(data.title).toBe(newTodo.title);
      expect(data.description).toBe(newTodo.description);
      expect(data.priority).toBe(newTodo.priority);
      expect(data.completed).toBe(false);
    });

    it('should return 400 with missing title', async () => {
      const request = new Request('http://localhost:3000/api/todos', {
        method: 'POST',
        body: JSON.stringify({ description: 'Test' }),
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
    });

    it('should return 500 with server error', async () => {
      global.fetch = vi.fn(() =>
        Promise.reject(new Error('Server error'))
      );

      const request = new Request('http://localhost:3000/api/todos', {
        method: 'POST',
        body: JSON.stringify({ title: 'Test' }),
      });

      const response = await POST(request);

      expect(response.status).toBe(500);
    });
  });

  describe('PUT /api/todos', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should update todo', async () => {
      const updateData = {
        title: 'Updated title',
        completed: true,
      };

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            id: 'todo-1',
            ...updateData,
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos/todo-1', {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.id).toBe('todo-1');
      expect(data.title).toBe(updateData.title);
      expect(data.completed).toBe(updateData.completed);
    });

    it('should return 404 for non-existent todo', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 404,
          json: () => Promise.resolve({
            error: 'Todo not found',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos/non-existent', {
        method: 'PUT',
        body: JSON.stringify({ title: 'Updated' }),
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Todo not found');
    });

    it('should return 500 with server error', async () => {
      global.fetch = vi.fn(() =>
        Promise.reject(new Error('Server error'))
      );

      const request = new Request('http://localhost:3000/api/todos/todo-1', {
        method: 'PUT',
        body: JSON.stringify({ title: 'Updated' }),
      });

      const response = await PUT(request);

      expect(response.status).toBe(500);
    });
  });

  describe('DELETE /api/todos', () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it('should delete todo', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            success: true,
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos/todo-1', {
        method: 'DELETE',
      });

      const response = await DELETE(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it('should return 404 for non-existent todo', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 404,
          json: () => Promise.resolve({
            error: 'Todo not found',
          }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos/non-existent', {
        method: 'DELETE',
      });

      const response = await DELETE(request);
      const data = await response.json();

      expect(response.status).toBe(404);
      expect(data.error).toBe('Todo not found');
    });

    it('should return 500 with server error', async () => {
      global.fetch = vi.fn(() =>
        Promise.reject(new Error('Server error'))
      );

      const request = new Request('http://localhost:3000/api/todos/todo-1', {
        method: 'DELETE',
      });

      const response = await DELETE(request);

      expect(response.status).toBe(500);
    });
  });

  describe('Bulk Operations', () => {
    it('should handle bulk create', async () => {
      const newTodos = [
        { title: 'Todo 1' },
        { title: 'Todo 2' },
      ];

      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve(newTodos),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos/bulk', {
        method: 'POST',
        body: JSON.stringify(newTodos),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.length).toBe(2);
    });

    it('should handle bulk update', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, count: 2 }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos/bulk', {
        method: 'PUT',
        body: JSON.stringify({ ids: ['todo-1', 'todo-2'], completed: true }),
      });

      const response = await PUT(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.count).toBe(2);
    });

    it('should handle bulk delete', async () => {
      global.fetch = vi.fn(() =>
        Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ success: true, count: 2 }),
        } as Response)
      );

      const request = new Request('http://localhost:3000/api/todos/bulk', {
        method: 'DELETE',
        body: JSON.stringify({ ids: ['todo-1', 'todo-2'] }),
      });

      const response = await DELETE(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.count).toBe(2);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid JSON', async () => {
      const request = new Request('http://localhost:3000/api/todos', {
        method: 'POST',
        body: 'invalid json',
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
    });

    it('should handle malformed request', async () => {
      const request = new Request('http://localhost:3000/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
    });

    it('should handle missing content type', async () => {
      const request = new Request('http://localhost:3000/api/todos', {
        method: 'POST',
        body: JSON.stringify({ title: 'Test' }),
      });

      const response = await POST(request);

      expect(response.status).toBe(400);
    });
  });
});
