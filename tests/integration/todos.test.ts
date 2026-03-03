import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PrismaClient } from '@prisma/client';
import { TodoService } from '../../services/todo-service';

describe('Todo Integration Tests', () => {
  let prisma: PrismaClient;
  let todoService: TodoService;

  beforeEach(() => {
    prisma = new PrismaClient({
      datasources: {
        db: {
          url: 'postgresql://test:test@localhost:5432/test_db',
        },
      },
    });

    todoService = new TodoService(prisma);
    vi.clearAllMocks();
  });

  describe('Create Todo', () => {
    it('should create a new todo successfully', async () => {
      const userId = 'user-1';
      const todoData = {
        title: 'Buy groceries',
        description: 'Milk, eggs, bread',
        priority: 'medium',
      };

      const todo = await todoService.createTodo(userId, todoData);

      expect(todo).toBeDefined();
      expect(todo.id).toBeDefined();
      expect(todo.title).toBe(todoData.title);
      expect(todo.description).toBe(todoData.description);
      expect(todo.priority).toBe(todoData.priority);
      expect(todo.completed).toBe(false);
      expect(todo.userId).toBe(userId);
      expect(todo.createdAt).toBeDefined();
      expect(todo.updatedAt).toBeDefined();
    });

    it('should create todo with custom ID', async () => {
      const userId = 'user-1';
      const todoData = {
        title: 'Complete assignment',
        id: 'custom-todo-id',
      };

      const todo = await todoService.createTodo(userId, todoData);

      expect(todo.id).toBe('custom-todo-id');
      expect(todo.title).toBe(todoData.title);
    });

    it('should create todo with all fields', async () => {
      const userId = 'user-1';
      const todoData = {
        title: 'Complete project',
        description: 'Final review',
        completed: true,
        priority: 'high',
      };

      const todo = await todoService.createTodo(userId, todoData);

      expect(todo.title).toBe(todoData.title);
      expect(todo.description).toBe(todoData.description);
      expect(todo.completed).toBe(true);
      expect(todo.priority).toBe(todoData.priority);
    });

    it('should throw error for missing title', async () => {
      const userId = 'user-1';

      await expect(todoService.createTodo(userId, {} as any)).rejects.toThrow('Title is required');
    });

    it('should handle database errors gracefully', async () => {
      vi.spyOn(prisma.todo, 'create').mockImplementation(() => {
        throw new Error('Database error');
      });

      const userId = 'user-1';
      const todoData = {
        title: 'Test todo',
      };

      await expect(todoService.createTodo(userId, todoData)).rejects.toThrow();
    });
  });

  describe('Read Todos', () => {
    it('should get all todos for a user', async () => {
      const userId = 'user-1';

      const todos = await todoService.getTodos(userId);

      expect(Array.isArray(todos)).toBe(true);
      expect(todos.length).toBeGreaterThan(0);
      expect(todos[0].userId).toBe(userId);
    });

    it('should get todo by ID', async () => {
      const userId = 'user-1';
      const todo = await todoService.createTodo(userId, {
        title: 'Test todo',
      });

      const foundTodo = await todoService.getTodoById(todo.id);

      expect(foundTodo).toBeDefined();
      expect(foundTodo.id).toBe(todo.id);
      expect(foundTodo.title).toBe('Test todo');
    });

    it('should return null for non-existent todo', async () => {
      const foundTodo = await todoService.getTodoById('non-existent-id');

      expect(foundTodo).toBeNull();
    });

    it('should filter todos by completed status', async () => {
      const userId = 'user-1';
      await todoService.createTodo(userId, { title: 'Todo 1', completed: true });
      await todoService.createTodo(userId, { title: 'Todo 2', completed: false });

      const completedTodos = await todoService.getTodos(userId, { completed: true });
      const incompleteTodos = await todoService.getTodos(userId, { completed: false });

      expect(completedTodos.every((todo: any) => todo.completed)).toBe(true);
      expect(incompleteTodos.every((todo: any) => !todo.completed)).toBe(true);
    });

    it('should filter todos by priority', async () => {
      const userId = 'user-1';
      await todoService.createTodo(userId, { title: 'Todo 1', priority: 'high' });
      await todoService.createTodo(userId, { title: 'Todo 2', priority: 'medium' });

      const highPriorityTodos = await todoService.getTodos(userId, { priority: 'high' });

      expect(highPriorityTodos.every((todo: any) => todo.priority === 'high')).toBe(true);
    });

    it('should search todos by title', async () => {
      const userId = 'user-1';
      await todoService.createTodo(userId, { title: 'Buy groceries' });
      await todoService.createTodo(userId, { title: 'Clean the house' });

      const searchResults = await todoService.getTodos(userId, {
        search: 'groceries',
      });

      expect(searchResults.length).toBeGreaterThan(0);
      expect(searchResults[0].title.toLowerCase()).toContain('groceries');
    });

    it('should return empty array for user with no todos', async () => {
      const userId = 'user-with-no-todos';

      const todos = await todoService.getTodos(userId);

      expect(Array.isArray(todos)).toBe(true);
      expect(todos.length).toBe(0);
    });
  });

  describe('Update Todo', () => {
    it('should update todo title', async () => {
      const userId = 'user-1';
      const todo = await todoService.createTodo(userId, {
        title: 'Original title',
      });

      const updatedTodo = await todoService.updateTodo(todo.id, {
        title: 'Updated title',
      });

      expect(updatedTodo.title).toBe('Updated title');
      expect(updatedTodo.title).not.toBe('Original title');
    });

    it('should update todo description', async () => {
      const userId = 'user-1';
      const todo = await todoService.createTodo(userId, {
        title: 'Test todo',
      });

      const updatedTodo = await todoService.updateTodo(todo.id, {
        description: 'New description',
      });

      expect(updatedTodo.description).toBe('New description');
    });

    it('should update todo completed status', async () => {
      const userId = 'user-1';
      const todo = await todoService.createTodo(userId, {
        title: 'Test todo',
        completed: false,
      });

      const updatedTodo = await todoService.updateTodo(todo.id, {
        completed: true,
      });

      expect(updatedTodo.completed).toBe(true);
    });

    it('should update todo priority', async () => {
      const userId = 'user-1';
      const todo = await todoService.createTodo(userId, {
        title: 'Test todo',
        priority: 'medium',
      });

      const updatedTodo = await todoService.updateTodo(todo.id, {
        priority: 'high',
      });

      expect(updatedTodo.priority).toBe('high');
    });

    it('should update multiple fields at once', async () => {
      const userId = 'user-1';
      const todo = await todoService.createTodo(userId, {
        title: 'Test todo',
        description: 'Original description',
        completed: false,
        priority: 'medium',
      });

      const updatedTodo = await todoService.updateTodo(todo.id, {
        title: 'Updated title',
        description: 'Updated description',
        completed: true,
        priority: 'high',
      });

      expect(updatedTodo.title).toBe('Updated title');
      expect(updatedTodo.description).toBe('Updated description');
      expect(updatedTodo.completed).toBe(true);
      expect(updatedTodo.priority).toBe('high');
    });

    it('should return null for non-existent todo', async () => {
      const updatedTodo = await todoService.updateTodo('non-existent-id', {
        title: 'Updated title',
      });

      expect(updatedTodo).toBeNull();
    });

    it('should throw error for todo not belonging to user', async () => {
      const todo = await todoService.createTodo('user-1', {
        title: 'Test todo',
      });

      await expect(
        todoService.updateTodo(todo.id, {
          title: 'Updated title',
        }),
        'user-2'
      ).rejects.toThrow();
    });
  });

  describe('Delete Todo', () => {
    it('should delete todo successfully', async () => {
      const userId = 'user-1';
      const todo = await todoService.createTodo(userId, {
        title: 'Test todo',
      });

      const deleteResult = await todoService.deleteTodo(todo.id);

      expect(deleteResult).toBe(true);

      // Verify todo is deleted
      const foundTodo = await todoService.getTodoById(todo.id);
      expect(foundTodo).toBeNull();
    });

    it('should return false for non-existent todo', async () => {
      const deleteResult = await todoService.deleteTodo('non-existent-id');

      expect(deleteResult).toBe(false);
    });

    it('should throw error for todo not belonging to user', async () => {
      const todo = await todoService.createTodo('user-1', {
        title: 'Test todo',
      });

      await expect(
        todoService.deleteTodo(todo.id),
        'user-2'
      ).rejects.toThrow();
    });
  });

  describe('Todo Order and Sorting', () => {
    it('should sort todos by priority', async () => {
      const userId = 'user-1';
      await todoService.createTodo(userId, { title: 'Todo 1', priority: 'low' });
      await todoService.createTodo(userId, { title: 'Todo 2', priority: 'high' });
      await todoService.createTodo(userId, { title: 'Todo 3', priority: 'medium' });

      const todos = await todoService.getTodos(userId, { sortBy: 'priority' });

      expect(todos.length).toBeGreaterThan(0);
      const priorities = todos.map((todo: any) => todo.priority);
      const sortedPriorities = [...priorities].sort((a: any, b: any) => {
        const priorityOrder: any = { high: 1, medium: 2, low: 3 };
        return priorityOrder[a] - priorityOrder[b];
      });

      expect(priorities).toEqual(sortedPriorities);
    });

    it('should sort todos by created date', async () => {
      const userId = 'user-1';
      await todoService.createTodo(userId, { title: 'Todo 1' });
      await todoService.createTodo(userId, { title: 'Todo 2' });
      await todoService.createTodo(userId, { title: 'Todo 3' });

      const todos = await todoService.getTodos(userId, { sortBy: 'createdAt', order: 'asc' });

      expect(todos.length).toBeGreaterThan(0);
      const dates = todos.map((todo: any) => todo.createdAt?.getTime() || 0);
      const sortedDates = [...dates].sort((a, b) => a - b);

      expect(dates).toEqual(sortedDates);
    });

    it('should handle pagination', async () => {
      const userId = 'user-1';

      // Create multiple todos
      for (let i = 0; i < 10; i++) {
        await todoService.createTodo(userId, {
          title: `Todo ${i}`,
        });
      }

      const todos = await todoService.getTodos(userId, {
        page: 1,
        limit: 5,
      });

      expect(todos.length).toBeLessThanOrEqual(5);
      expect(todos[0].title).toBe('Todo 0');
    });
  });

  describe('Bulk Operations', () => {
    it('should create multiple todos', async () => {
      const userId = 'user-1';
      const todosData = [
        { title: 'Todo 1' },
        { title: 'Todo 2' },
        { title: 'Todo 3' },
      ];

      const createdTodos = await todoService.createTodos(userId, todosData);

      expect(createdTodos.length).toBe(3);
      expect(createdTodos.every((todo: any) => todo.userId === userId)).toBe(true);
    });

    it('should update multiple todos', async () => {
      const userId = 'user-1';
      const todos = await todoService.createTodos(userId, [
        { title: 'Todo 1' },
        { title: 'Todo 2' },
      ]);

      const updatedCount = await todoService.updateTodos(
        todos.map((todo: any) => todo.id),
        { completed: true }
      );

      expect(updatedCount).toBe(2);
    });

    it('should delete multiple todos', async () => {
      const userId = 'user-1';
      const todos = await todoService.createTodos(userId, [
        { title: 'Todo 1' },
        { title: 'Todo 2' },
        { title: 'Todo 3' },
      ]);

      const deletedCount = await todoService.deleteTodos(todos.map((todo: any) => todo.id));

      expect(deletedCount).toBe(3);
    });
  });

  describe('Todo Statistics', () => {
    it('should calculate todo statistics', async () => {
      const userId = 'user-1';

      await todoService.createTodos(userId, [
        { title: 'Todo 1', completed: true },
        { title: 'Todo 2', completed: false },
        { title: 'Todo 3', completed: true },
      ]);

      const stats = await todoService.getTodoStats(userId);

      expect(stats.total).toBe(3);
      expect(stats.completed).toBe(2);
      expect(stats.incomplete).toBe(1);
      expect(stats.progress).toBe(66.67);
    });

    it('should calculate progress for all todos', async () => {
      const userId = 'user-1';

      await todoService.createTodos(userId, [
        { title: 'Todo 1', completed: true },
        { title: 'Todo 2', completed: false },
      ]);

      const todos = await todoService.getTodos(userId);
      const progress = todos.reduce((acc: number, todo: any) => {
        return acc + (todo.completed ? 1 : 0);
      }, 0);

      expect(progress).toBe(1);
    });
  });
});
