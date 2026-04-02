/**
 * UI/UX Polish Guidelines for Collaboration Components
 * Enhances user experience with better loading states, animations, and feedback
 */

// ============================================================================
// 1. LOADING STATES PATTERN
// ============================================================================

/**
 * Loading skeleton for forms (while fetching initial data)
 * Shows before component data is loaded
 */
export const FormSkeleton = () => (
  <div className="space-y-4 animate-pulse">
    <div className="h-8 bg-gray-200 rounded w-1/3" />
    <div className="h-32 bg-gray-200 rounded" />
    <div className="h-24 bg-gray-200 rounded" />
    <div className="flex gap-2">
      <div className="h-10 bg-gray-200 rounded flex-1" />
      <div className="h-10 bg-gray-200 rounded w-32" />
    </div>
  </div>
);

/**
 * Submission list skeleton (for SubmissionComparison loading state)
 */
export const SubmissionComparisonSkeleton = () => (
  <div className="grid md:grid-cols-2 gap-6 animate-pulse">
    {[1, 2].map((i) => (
      <div key={i} className="bg-gray-100 rounded-lg p-6 space-y-4">
        <div className="h-6 bg-gray-300 rounded w-1/2" />
        <div className="h-40 bg-gray-300 rounded" />
        <div className="h-32 bg-gray-300 rounded" />
        <div className="h-20 bg-gray-300 rounded" />
      </div>
    ))}
  </div>
);

// ============================================================================
// 2. SUCCESS/ERROR STATE ANIMATIONS
// ============================================================================

/**
 * Success toast with auto-dismiss
 * Usage: toast.success('Solution submitted successfully!')
 * Already handled by sonner library, but here's the pattern
 */
export const showSuccessToast = (message: string, duration = 3000) => {
  // sonner handles this with: toast.success(message)
  // Component automatically dismisses after duration
};

/**
 * Error with recovery action
 * Usage: For failed submissions with retry option
 */
export const ErrorWithRetry = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start justify-between">
    <div className="flex items-start gap-3">
      <span className="text-red-600 text-lg mt-0.5">⚠️</span>
      <div>
        <h4 className="font-semibold text-red-900">Error</h4>
        <p className="text-sm text-red-800 mt-1">{message}</p>
      </div>
    </div>
    <button
      onClick={onRetry}
      className="text-red-600 hover:text-red-700 font-semibold text-sm whitespace-nowrap ml-4"
    >
      Try Again
    </button>
  </div>
);

// ============================================================================
// 3. EMPTY STATES
// ============================================================================

/**
 * Empty submission state
 * Shows when no submissions yet
 */
export const EmptySubmissionsState = () => (
  <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
    <div className="text-5xl mb-4">📝</div>
    <h3 className="text-xl font-bold text-gray-900 mb-2">No Submissions Yet</h3>
    <p className="text-gray-600">
      Waiting for both participants to submit their solutions
    </p>
  </div>
);

/**
 * Empty collaborations state
 * Shows when user has no active collaborations
 */
export const EmptyCollaborationsState = () => (
  <div className="bg-white border-2 border-dashed border-gray-300 rounded-lg p-12 text-center">
    <div className="text-5xl mb-4">🤝</div>
    <h3 className="text-xl font-bold text-gray-900 mb-2">No Active Collaborations</h3>
    <p className="text-gray-600 mb-6">
      Start a new collaboration by importing a plan and selecting a task
    </p>
    <a
      href="/plans"
      className="inline-block px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold"
    >
      Import a Plan
    </a>
  </div>
);

// ============================================================================
// 4. PROGRESS INDICATORS
// ============================================================================

/**
 * Stage progress component
 * Shows which stage user is in (submit → review → compare → decide → completed)
 */
export const StageProgress = ({ stage }: { stage: string }) => {
  const stages = [
    { id: 'submit', label: 'Submit', icon: '📝' },
    { id: 'review', label: 'Review', icon: '👀' },
    { id: 'compare', label: 'Compare', icon: '⚖️' },
    { id: 'decide', label: 'Decide', icon: '🏆' },
    { id: 'completed', label: 'Done', icon: '✅' },
  ];

  const currentIndex = stages.findIndex((s) => s.id === stage);

  return (
    <div className="flex items-center justify-between mb-8">
      {stages.map((s, idx) => (
        <div key={s.id} className="flex flex-col items-center flex-1">
          {/* Stage Dot */}
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center text-lg mb-2 transition-all ${
              idx <= currentIndex
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-400'
            }`}
          >
            {s.icon}
          </div>

          {/* Stage Label */}
          <span
            className={`text-sm font-medium ${
              idx <= currentIndex ? 'text-gray-900' : 'text-gray-500'
            }`}
          >
            {s.label}
          </span>

          {/* Connector Line */}
          {idx < stages.length - 1 && (
            <div
              className={`absolute top-5 left-1/2 w-full h-1 -z-10 transition-all ${
                idx < currentIndex ? 'bg-blue-600' : 'bg-gray-200'
              }`}
              style={{ width: 'calc(100% / 5)' }}
            />
          )}
        </div>
      ))}
    </div>
  );
};

// ============================================================================
// 5. SUBMISSION STATUS BADGES
// ============================================================================

export const SubmissionStatusBadge = ({
  status,
}: {
  status: 'pending' | 'submitted' | 'rated' | 'decided';
}) => {
  const variants = {
    pending: {
      bg: 'bg-gray-100',
      text: 'text-gray-800',
      icon: '⏳',
      label: 'Pending',
    },
    submitted: {
      bg: 'bg-blue-100',
      text: 'text-blue-800',
      icon: '✓',
      label: 'Submitted',
    },
    rated: {
      bg: 'bg-green-100',
      text: 'text-green-800',
      icon: '⭐',
      label: 'Rated',
    },
    decided: {
      bg: 'bg-purple-100',
      text: 'text-purple-800',
      icon: '🏆',
      label: 'Decided',
    },
  };

  const variant = variants[status];

  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold ${variant.bg} ${variant.text}`}>
      <span>{variant.icon}</span>
      {variant.label}
    </span>
  );
};

// ============================================================================
// 6. ANIMATION UTILITIES
// ============================================================================

/**
 * Fade in animation classes
 */
export const fadeInAnimation = 'animate-fadeIn';

/**
 * Slide up animation for modals
 */
export const slideUpAnimation = 'animate-slideUp';

/**
 * Pulse animation for pending items
 */
export const pulseAnimation = 'animate-pulse';

// Add to globals.css:
// @keyframes fadeIn {
//   from { opacity: 0; }
//   to { opacity: 1; }
// }
// @keyframes slideUp {
//   from {
//     opacity: 0;
//     transform: translateY(10px);
//   }
//   to {
//     opacity: 1;
//     transform: translateY(0);
//   }
// }

// ============================================================================
// 7. ACCESSIBILITY IMPROVEMENTS
// ============================================================================

/**
 * Accessible form label with required indicator
 */
export const AccessibleLabel = ({
  htmlFor,
  children,
  required = false,
}: {
  htmlFor: string;
  children: React.ReactNode;
  required?: boolean;
}) => (
  <label htmlFor={htmlFor} className="block text-sm font-medium text-gray-900">
    {children}
    {required && (
      <span className="text-red-600 ml-1" aria-label="required">
        *
      </span>
    )}
  </label>
);

/**
 * Accessible loading indicator with aria-label
 */
export const AccessibleLoader = ({ text = 'Loading' }: { text?: string }) => (
  <div className="flex items-center gap-2" role="status" aria-label={text}>
    <div className="w-4 h-4 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
    <span className="sr-only">{text}</span>
  </div>
);

// ============================================================================
// 8. TOOLTIPS FOR CONTEXT
// ============================================================================

/**
 * Helpful tooltip for score ranges
 */
export const ScoreTooltip = () => (
  <div className="group relative inline-block">
    <span className="text-xs text-blue-600 cursor-help">
      ?
    </span>
    <div className="absolute hidden group-hover:block bg-gray-900 text-white text-xs rounded-lg py-2 px-3 mb-2 bottom-full left-1/2 transform -translate-x-1/2 whitespace-nowrap z-10">
      1-3: Poor | 4-6: Average | 7-8: Good | 9-10: Excellent
    </div>
  </div>
);

// ============================================================================
// 9. RESPONSIVE IMPROVEMENTS
// ============================================================================

/**
 * Mobile-friendly submission card layout
 * Automatically stacks on mobile
 */
export const ResponsiveSubmissionGrid = ({
  children,
}: {
  children: React.ReactNode;
}) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
    {children}
  </div>
);

// ============================================================================
// 10. TIMING & TRANSITIONS
// ============================================================================

/**
 * Recommended transition timings
 */
export const transitionTimings = {
  fast: 'transition-all duration-150',
  normal: 'transition-all duration-300',
  slow: 'transition-all duration-500',
};

/**
 * Recommended delays for staggered animations
 */
export const animationDelays = {
  instant: 'animation-delay-0',
  short: 'animation-delay-75',
  normal: 'animation-delay-150',
  long: 'animation-delay-300',
};
