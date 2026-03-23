import { describe, it, expect } from 'vitest';

describe('useXP exports', () => {
    it('should export the useXP hook', async () => {
        const mod = await import('../../hooks/useXP');
        expect(mod.useXP).toBeDefined();
        expect(typeof mod.useXP).toBe('function');
    });

    it('should export XPDisplay component', async () => {
        const mod = await import('../../hooks/useXP');
        expect(mod.XPDisplay).toBeDefined();
        expect(typeof mod.XPDisplay).toBe('function');
    });

    it('should export DailyXPCounter component', async () => {
        const mod = await import('../../hooks/useXP');
        expect(mod.DailyXPCounter).toBeDefined();
        expect(typeof mod.DailyXPCounter).toBe('function');
    });

    it('should export StreakFreezeBadge component', async () => {
        const mod = await import('../../hooks/useXP');
        expect(mod.StreakFreezeBadge).toBeDefined();
        expect(typeof mod.StreakFreezeBadge).toBe('function');
    });
});
