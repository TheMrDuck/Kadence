export type JournalElementType =
  | "text"
  | "drawing"
  | "image"
  | "note"
  | "goal"
  | "habit"
  | "todo"
  | "focus-session"

export interface JournalPage {
  id: string
  userId: string
  title: string | null
  pageDate: string | null
  type: "daily" | "freeform"
  elements: JournalElement[]
  createdAt: string
  updatedAt: string
}

export interface JournalElement {
  id: string
  pageId: string
  type: JournalElementType
  locked: boolean
  x: number
  y: number
  width: number
  height: number
  rotation: number
  zIndex: number
  content: JournalElementContent
  createdAt: string
  updatedAt: string
}

export type JournalElementContent =
  | TextContent
  | DrawingContent
  | ImageContent
  | NoteContent
  | GoalContent
  | HabitContent
  | TodoContent
  | FocusSessionContent

export interface TextContent {
  type: "text"
  text: string
  fontSize: number
  fontWeight: "normal" | "bold"
  fontStyle: "normal" | "italic"
  color: string
}

export interface DrawingContent {
  type: "drawing"
  version: 1
  strokes: Stroke[]
}

export interface Stroke {
  points: { x: number; y: number }[]
  color: string
  width: number
  tool: "pen" | "eraser"
}

export interface ImageContent {
  type: "image"
  assetId: string
  filename: string
  alt: string
  originalWidth: number
  originalHeight: number
}

export interface NoteContent {
  type: "note"
  text: string
  color: string
  fontSize: number
  attachment?: {
    type: 'none' | 'washi' | 'pin'
    washiColor?: 'primary' | 'ochre' | 'rose' | 'sage' | 'sky' | 'lavender' | 'peach'
    pinColor?: 'red' | 'blue' | 'yellow' | 'green' | 'pink' | 'black' | 'white'
  }
}

export interface GoalContent {
  type: "goal"
  sourceId: string
  displayName: string
}

export interface HabitContent {
  type: "habit"
  sourceId: string
  displayName: string
}

export interface TodoContent {
  type: "todo"
  sourceId: string
  displayName: string
}

export interface FocusSessionContent {
  type: "focus-session"
  sourceId: string
  displayName: string
  duration?: number
  goalId?: string
  goalName?: string
  goalColor?: string
}
