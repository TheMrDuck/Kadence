import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('useCelebrations', () => {
    it('should export the useCelebrations hook', async () => {
        const mod = await import('../../hooks/useCelebrations');
        expect(mod.useCelebrations).toBeDefined();
    });

    it('should export ButtonPressAnimation component', async () => {
        const mod = await import('../../hooks/useCelebrations');
        expect(mod.ButtonPressAnimation).toBeDefined();
    });
});

describe('ButtonPressAnimation', () => {
    it('should be a valid React component', async () => {
        const { ButtonPressAnimation } = await import('../../hooks/useCelebrations');
        expect(ButtonPressAnimation).toBeDefined();
        expect(typeof ButtonPressAnimation).toBe('function');
    });
});
