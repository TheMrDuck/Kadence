import { describe, it, expect } from 'vitest';

describe('useAccessibility', () => {
    it('should export useFocusTrap hook', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.useFocusTrap).toBeDefined();
    });

    it('should export useAnnounce hook', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.useAnnounce).toBeDefined();
    });

    it('should export AccessibilityAnnouncer component', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.AccessibilityAnnouncer).toBeDefined();
    });

    it('should export SkipLink component', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.SkipLink).toBeDefined();
    });

    it('should export FocusRing component', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.FocusRing).toBeDefined();
    });

    it('should export VisuallyHidden component', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.VisuallyHidden).toBeDefined();
    });
});

describe('Accessibility Components', () => {
    it('AccessibilityAnnouncer should be a function', async () => {
        const { AccessibilityAnnouncer } = await import('../../hooks/useAccessibility');
        expect(typeof AccessibilityAnnouncer).toBe('function');
    });

    it('SkipLink should be a function', async () => {
        const { SkipLink } = await import('../../hooks/useAccessibility');
        expect(typeof SkipLink).toBe('function');
    });

    it('FocusRing should be a function', async () => {
        const { FocusRing } = await import('../../hooks/useAccessibility');
        expect(typeof FocusRing).toBe('function');
    });

    it('VisuallyHidden should be a function', async () => {
        const { VisuallyHidden } = await import('../../hooks/useAccessibility');
        expect(typeof VisuallyHidden).toBe('function');
    });
});
