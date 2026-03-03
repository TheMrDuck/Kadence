export const mockPrayerTimes = {
  data: {
    date: { timestamp: '1705000000', readable: '2024-01-09' },
    meta: {
      timezone: 'Asia/Amman',
      method: { id: 7, name: 'Egyptian General Authority of Survey', params: { Asr: '12:45', Imsak: '04:40', Isha: '18:45', Midnight: '12:45', FirstThird: '01:30' } },
      latitude: 31.9522,
      longitude: 35.2332,
      latitudeAdjustmentMethod: 'Midnight',
      longitudeAdjustmentMethod: 'None',
      timezonestr: 'Asia/Amman'
    },
    timings: {
      Fajr: '04:40',
      Sunrise: '06:10',
      Dhuhr: '12:00',
      Asr: '12:45',
      Sunset: '17:35',
      Maghrib: '17:35',
      Isha: '18:45'
    },
    corrections: {}
  }
};

export const mockUser = {
  id: 'user-1',
  email: 'test@example.com',
  password: 'hashed_password',
  firstName: 'Test',
  lastName: 'User',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  accessToken: 'test-access-token',
  refreshToken: 'test-refresh-token'
};

export const mockTodo = {
  id: 'todo-1',
  userId: 'user-1',
  title: 'Test Todo',
  description: 'Test description',
  completed: false,
  priority: 'high',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockGoal = {
  id: 'goal-1',
  userId: 'user-1',
  title: 'Test Goal',
  description: 'Test goal description',
  target: 100,
  current: 50,
  category: 'personal',
  deadline: '2024-12-31',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockBlock = {
  id: 'block-1',
  userId: 'user-1',
  title: 'Test Block',
  start: '2024-01-01T09:00:00Z',
  end: '2024-01-01T10:00:00Z',
  subject: 'Math',
  description: 'Test block description',
  completed: false,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockSchedule = {
  id: 'schedule-1',
  userId: 'user-1',
  dayOfWeek: 1,
  schedule: {
    blocks: []
  },
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockExam = {
  id: 'exam-1',
  userId: 'user-1',
  subject: 'Math',
  title: 'Final Exam',
  date: '2024-06-01',
  duration: 120,
  status: 'upcoming',
  priority: 'high',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockLearningPath = {
  id: 'learning-path-1',
  userId: 'user-1',
  title: 'Test Learning Path',
  description: 'Test learning path description',
  goal: 'Learn React',
  progress: 50,
  totalSteps: 10,
  currentStep: 5,
  status: 'in_progress',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockTechnicalCourse = {
  id: 'course-1',
  userId: 'user-1',
  title: 'React Fundamentals',
  description: 'Learn React basics',
  provider: 'Coursera',
  enrolled: true,
  progress: 75,
  totalLessons: 20,
  completedLessons: 15,
  startDate: '2024-01-01',
  endDate: '2024-04-01',
  status: 'in_progress',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockFocusSession = {
  id: 'focus-1',
  userId: 'user-1',
  title: 'Deep Work Session',
  startTime: '2024-01-01T09:00:00Z',
  endTime: '2024-01-01T11:00:00Z',
  task: 'Complete assignment',
  status: 'completed',
  duration: 7200,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockWeeklyPlan = {
  id: 'weekly-plan-1',
  userId: 'user-1',
  weekNumber: 1,
  startDate: '2024-01-01',
  endDate: '2024-01-07',
  plan: {
    goals: [],
    todos: [],
    exams: [],
    learningPaths: [],
    technicalCourses: [],
    focusSessions: []
  },
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockSubgoal = {
  id: 'subgoal-1',
  userId: 'user-1',
  parentGoalId: 'goal-1',
  title: 'Test Subgoal',
  description: 'Test subgoal description',
  completed: false,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};

export const mockStreakRecord = {
  id: 'streak-1',
  userId: 'user-1',
  habitId: 'habit-1',
  date: '2024-01-01',
  completed: true,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01')
};
