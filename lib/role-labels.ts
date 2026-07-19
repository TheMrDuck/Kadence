export type UserRole = 'STUDENT' | 'PROFESSIONAL' | 'FREELANCER' | 'HOBBYIST'

export interface RoleLabels {
  goal: string        // "Course" / "Project" / "Client Work" / "Passion Project"
  goals: string       // "Courses" / "Projects" / "Client Work" / "Passion Projects"
  exam: string        // "Exam" / "Deadline" / "Deliverable" / "Milestone"
  exams: string       // "Exams" / "Deadlines" / "Deliverables" / "Milestones"
  class: string       // "Class" / "Meeting" / "Client Call" / "Session"
  classes: string     // "Classes" / "Meetings" / "Client Calls" / "Sessions"
  study: string       // "Study" / "Work" / "Deep Work" / "Practice"
  studyTime: string   // "Study Time" / "Work Hours" / "Deep Work" / "Practice Time"
  schedule: string    // "Class Schedule" / "Work Schedule" / "Availability" / "Routine"
  semester: string    // "Semester" / "Quarter" / "Sprint" / "Season"
  professor: string   // "Professor" / "Manager" / "Client" / "Mentor"
  classmates: string  // "Classmates" / "Colleagues" / "Collaborators" / "Fellows"
  icalCategory: string // iCal category for calendar exports
}

const ROLE_LABELS: Record<UserRole, RoleLabels> = {
  STUDENT: {
    goal: 'Course',
    goals: 'Courses',
    exam: 'Exam',
    exams: 'Exams',
    class: 'Class',
    classes: 'Classes',
    study: 'Study',
    studyTime: 'Study Time',
    schedule: 'Class Schedule',
    semester: 'Semester',
    professor: 'Professor',
    classmates: 'Classmates',
    icalCategory: 'study',
  },
  PROFESSIONAL: {
    goal: 'Project',
    goals: 'Projects',
    exam: 'Deadline',
    exams: 'Deadlines',
    class: 'Meeting',
    classes: 'Meetings',
    study: 'Work',
    studyTime: 'Work Hours',
    schedule: 'Work Schedule',
    semester: 'Quarter',
    professor: 'Manager',
    classmates: 'Colleagues',
    icalCategory: 'work',
  },
  FREELANCER: {
    goal: 'Client Work',
    goals: 'Client Work',
    exam: 'Deliverable',
    exams: 'Deliverables',
    class: 'Client Call',
    classes: 'Client Calls',
    study: 'Deep Work',
    studyTime: 'Deep Work',
    schedule: 'Availability',
    semester: 'Sprint',
    professor: 'Client',
    classmates: 'Collaborators',
    icalCategory: 'focus',
  },
  HOBBYIST: {
    goal: 'Passion Project',
    goals: 'Passion Projects',
    exam: 'Milestone',
    exams: 'Milestones',
    class: 'Session',
    classes: 'Sessions',
    study: 'Practice',
    studyTime: 'Practice Time',
    schedule: 'Routine',
    semester: 'Season',
    professor: 'Mentor',
    classmates: 'Fellows',
    icalCategory: 'practice',
  },
}

export function getRoleLabels(role: UserRole | string): RoleLabels {
  return ROLE_LABELS[(role as UserRole)] || ROLE_LABELS.STUDENT
}

export function getRoleLabel(role: UserRole | string, key: keyof RoleLabels): string {
  return getRoleLabels(role)[key]
}
