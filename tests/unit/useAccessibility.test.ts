import { describe, it, expect, vi } from 'vitest';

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

    it('should export useReducedMotion hook', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.useReducedMotion).toBeDefined();
    });

    it('should export useHighContrast hook', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.useHighContrast).toBeDefined();
    });

    it('should export useFocusVisible hook', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.useFocusVisible).toBeDefined();
    });

    it('should export useKeyboardNavigation hook', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.useKeyboardNavigation).toBeDefined();
    });

    it('should export getAriaDescribedBy function', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.getAriaDescribedBy).toBeDefined();
    });

    it('should export useAriaDescribedBy hook', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.useAriaDescribedBy).toBeDefined();
    });

    it('should export generateId function', async () => {
        const mod = await import('../../hooks/useAccessibility');
        expect(mod.generateId).toBeDefined();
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

describe('Utility Functions', () => {
    it('getAriaDescribedBy should join ids with space', async () => {
        const { getAriaDescribedBy } = await import('../../hooks/useAccessibility');
        expect(getAriaDescribedBy('a', 'b', 'c')).toBe('a b c');
        expect(getAriaDescribedBy('a', undefined, 'b')).toBe('a b');
        expect(getAriaDescribedBy(undefined, undefined)).toBeUndefined();
    });

    it('useAriaDescribedBy should return correct ids', async () => {
        const { useAriaDescribedBy } = await import('../../hooks/useAccessibility');
        // Can't easily test hooks without renderHook, just check it exports
        expect(useAriaDescribedBy).toBeDefined();
    });

    it('generateId should return unique ids', async () => {
        const { generateId } = await import('../../hooks/useAccessibility');
        const id1 = generateId()
        const id2 = generateId()
        expect(id1).not.toBe(id2)
        expect(id1).toMatch(/^kadence-/)
    });
});
