# Phase 6: Testing & Polish - Implementation Guide

## Overview
This document outlines the comprehensive testing and polish strategy for the collaboration system.

## 1. Testing Strategy

### 1.1 Integration Tests
**File**: `tests/integration/collaborations.integration.test.ts`

**Scope**: Full end-to-end workflow testing

**Coverage**:
- ✅ Import external plan
- ✅ Convert plan tasks to internal system
- ✅ Create collaboration between users
- ✅ Submit solutions (user 1 & user 2)
- ✅ Rate submissions with scores
- ✅ Record final decision and winner
- ✅ Error handling and edge cases
- ✅ Authorization checks

**Key Test Cases**:
1. **Plan Import**: Validates structure, storage, and retrieval
2. **Conversion**: Tests Goal vs Todo conversion with cognitive load detection
3. **Collaboration Creation**: Verifies user pairing and status initialization
4. **Submission Flow**: Tests both users submitting, prevention of duplicates
5. **Rating Validation**: Ensures scores are 1-10, prevents self-rating
6. **Decision Recording**: Validates winner selection and hybrid flag
7. **Error Scenarios**: Missing fields, invalid scores, unauthorized access

**Running Tests**:
```bash
npm test -- collaborations.integration.test.ts
npm test -- collaborations.integration.test.ts --coverage
```

### 1.2 API Route Tests
**Recommended Files**:
- `tests/api/collaborations.test.ts`
- `tests/api/external-plans.test.ts`

**Coverage Areas**:
- Request validation
- Authentication/authorization
- Response formats
- Status codes
- Error handling

### 1.3 Component Tests
**Recommended Files**:
- `tests/components/collaboration/SubmissionForm.test.tsx`
- `tests/components/collaboration/RatingForm.test.tsx`
- `tests/components/collaboration/SubmissionComparison.test.tsx`
- `tests/components/collaboration/DecisionForm.test.tsx`

**Coverage Areas**:
- User interactions (fill form, submit)
- Validation feedback
- Loading states
- Error states
- Success states

## 2. Error Handling Strategy

### 2.1 Error Types & Responses

**File**: `lib/api-errors.ts`

Errors are categorized and handled consistently:

```typescript
// Validation errors (400)
new ValidationError('Missing required fields', { missing: ['email'] })

// Authentication errors (401)
new AuthenticationError('Authentication required')

// Authorization errors (403)
new AuthorizationError('No permission to access')

// Not found errors (404)
new NotFoundError('Collaboration')

// Conflict errors (409)
new ConflictError('You already submitted a solution')
```

### 2.2 Common Error Scenarios

#### User Validation Errors:
- Empty artifacts field: "Please provide artifacts or implementation link"
- Invalid email format: "Invalid email format"
- Invalid scores (outside 1-10): "Score must be between 1 and 10"

#### Business Logic Errors:
- User not in collaboration: "You don't have access to this collaboration"
- Already submitted: "You have already submitted a solution for this task"
- Self-rating attempt: "You cannot rate your own submission"
- Invalid collaboration state: "Cannot perform this action on completed collaboration"

#### Server Errors:
- Database connection failure: Generic "Internal server error" with logged details
- Unexpected exceptions: Generic error with request ID for support

### 2.3 Error Response Format

All API errors follow this format:
```json
{
  "error": "Human-readable error message",
  "details": {
    "field": "specific information about what failed"
  }
}
```

HTTP Status Codes:
- `400`: Bad Request (validation error)
- `401`: Unauthorized (missing/invalid auth)
- `403`: Forbidden (authorized but no permission)
- `404`: Not Found
- `409`: Conflict (state mismatch)
- `500`: Internal Server Error

### 2.4 Validation Functions

```typescript
// Available validation utilities in lib/api-errors.ts
validateRequiredFields(data, ['email', 'password'])
validateScores(scores) // Ensures 1-10 range
validateEmail(email) // RFC 5322 basic check
checkAuthorization(ownerId, userId, collaborators)
```

## 3. UI/UX Polish Guidelines

### 3.1 Loading States
**File**: `lib/ui-polish.tsx`

Components should show:
1. **Form skeleton**: While fetching initial data
2. **Submit button disabled**: While request is in flight
3. **Loading spinner**: With descriptive text ("Submitting...", "Rating...")
4. **Progress indicator**: Shows workflow stage (Submit → Review → Compare → Decide → Done)

### 3.2 Success States
- Toast notification with checkmark
- Form reset/clear
- Auto-redirect or state update
- Optional success message in UI

### 3.3 Error States
- Inline error messages near failed fields
- Toast notification with retry option
- "Try Again" button for transient errors
- Clear explanation of what went wrong

### 3.4 Empty States
- Descriptive icon (📝, 🤝, etc.)
- Helpful message
- Call-to-action button when appropriate

### 3.5 Responsive Design
- Mobile-first approach
- Grid layouts use `grid-cols-1 md:grid-cols-2`
- Full-width on mobile, multi-column on desktop
- Touch-friendly button sizes (min 44x44px)

## 4. Performance Considerations

### 4.1 Data Fetching
- Use `useEffect` with proper dependency arrays
- Implement loading states to prevent jank
- Consider request debouncing for real-time forms

### 4.2 Bundle Size
- Tree-shake unused components
- Lazy load heavy components if needed
- Minimize prop drilling

### 4.3 Database Queries
- Use Prisma relations efficiently
- Include only necessary fields
- Paginate large result sets (if applicable)

## 5. Accessibility

### 5.1 WCAG 2.1 Compliance

**Color Contrast**:
- Text vs background should meet WCAG AA standard (4.5:1 for normal text)
- Status colors (red/green) shouldn't be sole indicator

**Keyboard Navigation**:
- All interactive elements accessible via keyboard
- Tab order is logical
- Focus indicators are visible

**Screen Readers**:
- Use semantic HTML (`<button>`, `<label>`, etc.)
- Add aria-labels where needed
- Skip links for complex layouts

**Form Labels**:
- Every input has associated `<label>` with `htmlFor`
- Required fields marked with `aria-required="true"` and visual indicator

### 5.2 Examples

```tsx
// Accessible label
<label htmlFor="artifacts" className="block text-sm font-medium">
  Implementation * {/* Visual indicator */}
</label>
<textarea id="artifacts" aria-required="true" />

// Accessible loading state
<div role="status" aria-live="polite">
  <LoadingSpinner />
  <span className="sr-only">Submitting your solution...</span>
</div>

// Accessible button
<button 
  type="submit" 
  aria-busy={isSubmitting}
  disabled={isSubmitting}
>
  {isSubmitting ? 'Submitting...' : 'Submit'}
</button>
```

## 6. Testing Checklist

### Pre-Release Verification
- [ ] All integration tests pass
- [ ] No TypeScript errors
- [ ] Build completes successfully
- [ ] API responses match interface types
- [ ] Error handling for all edge cases
- [ ] Loading states on all async operations
- [ ] Mobile responsiveness verified
- [ ] Accessibility audit passed
- [ ] No console errors/warnings in dev
- [ ] Performance is acceptable (Lighthouse score)

### Manual Testing Scenarios

**Happy Path**:
- [ ] User 1 imports plan
- [ ] User 1 converts task to Goal
- [ ] User 1 creates collaboration with User 2
- [ ] User 1 submits solution
- [ ] User 2 submits solution
- [ ] User 1 rates User 2's solution
- [ ] User 2 rates User 1's solution
- [ ] User 1 records winner
- [ ] Both users see completed state

**Error Scenarios**:
- [ ] Submit without artifacts → Error message
- [ ] Submit with empty artifacts → Validation error
- [ ] Rate with scores outside 1-10 → Error
- [ ] Try to self-rate → Error
- [ ] Access collaboration as non-participant → 403 error
- [ ] Try to double-submit → Conflict error

**Edge Cases**:
- [ ] Collaboration with very long task titles
- [ ] Code snippets with special characters
- [ ] Very long GitHub URLs
- [ ] Rapid submissions (race conditions)
- [ ] Network timeout during submission

## 7. Monitoring & Analytics

### 7.1 Key Metrics to Track
- Time to completion (submit → decision)
- Submission rate (% of users who submit both solutions)
- Average scores given
- Most common "winner" (learner patterns)
- Feature adoption rate

### 7.2 Error Logging
- Log all errors with user context
- Track error frequency by type
- Alert on unexpected spikes

## 8. Next Phase: Phase 1 (Multi-User Auth)

Once Phase 6 is complete, Phase 1 should handle:
- Extend JWT to support User table
- Add user selector in UI
- Session management for switching users
- User profile pages with collaboration history

---

## Quick Reference

| File | Purpose |
|------|---------|
| `tests/integration/collaborations.integration.test.ts` | End-to-end tests |
| `lib/api-errors.ts` | Error handling utilities |
| `lib/ui-polish.tsx` | UI components & patterns |
| `components/collaboration/` | Form & display components |
| `app/api/collaborations/` | API route handlers |

## Support & Debugging

### Debug Mode
```bash
# Run with verbose logging
DEBUG=* npm test

# Build with source maps
npm run build -- --profile
```

### Common Issues

**Tests timing out**:
- Increase Jest timeout: `jest.setTimeout(10000)`
- Check for missing async/await

**State not updating**:
- Verify useEffect dependencies
- Check for race conditions
- Use React DevTools to inspect state

**Build failures**:
- Clear `.next` folder: `rm -rf .next`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check for type errors: `npx tsc --noEmit`
