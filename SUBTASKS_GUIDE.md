# Subtasks Feature Guide

## Overview

Subtasks allow you to break down complex goals into smaller, manageable tasks. They're perfect for **language learning goals** (like Japanese), course projects, or any goal with multiple components.

---

## Where to Find Subtasks

**Location:** Goals Management Page (`/goals`)

When you create or view a goal that has subtasks, you'll see a new **"Subtasks"** section at the bottom of the goal card showing:
- Progress counter (e.g., `2/6` subtasks completed)
- Expandable list when clicked

---

## Adding Subtasks

### Step 1: Open Goal Card
Navigate to your goal in the Goals page (`/goals`)

### Step 2: Expand Subtasks
Click the **"Subtasks"** section header to expand it. You'll see:
- Existing subtasks (if any)
- An "Add Subtask" button

### Step 3: Create Subtask
Click **"+ Add Subtask"** to open the form:
- **Name** (required): Brief name for the subtask (e.g., "Vocabulary Practice")
- **Description** (optional): More details (e.g., "Learn 50 new words on Memrise")

### Step 4: Save
Click **"Add"** to create. The subtask appears in the list immediately.

---

## Pre-Configured Language Subtasks

When you create a **Language Learning goal**, it comes with pre-configured subtasks:

### Japanese
1. **Renshuu** - Vocabulary, Grammar & Kanji
2. **Shinobi** - Reading Practice
3. **YouTube** - Listening Practice
4. **Aomi** - Pronunciation
5. Plus other language resources

### Chinese
1. **Busuu** - Lessons & Practice
2. **Listening** - Audio comprehension

### Italian (or other languages)
1. **Busuu** - Lessons & Practice
2. **Listening** - Audio comprehension

You can **add more** custom subtasks to any language goal at any time.

---

## Tracking Subtasks

### Marking Complete
- Click the **circle icon** next to any subtask to mark it done
- The circle turns green with a checkmark: ✅
- The subtask name gets a strikethrough
- Dates are tracked automatically

### Viewing Streaks
- **Fire emoji** 🔥 appears next to the streak count
- Shows consecutive days of completion for that subtask
- Example: `🔥12` means 12-day streak for that subtask

### Progress Counter
- Top of the Subtasks section shows progress (e.g., `3/6`)
- Auto-updates as you complete/uncomplete subtasks

---

## Editing & Deleting

### Delete a Subtask
1. Hover over the subtask in the expanded list
2. A **trash icon** 🗑️ appears on the right
3. Click it and confirm the deletion
4. Subtask is removed (this cannot be undone)

### Edit a Subtask
Currently, subtasks can't be edited directly. To change a subtask:
1. Delete it
2. Create a new one with the updated name/description

---

## Use Cases

### Language Learning (Japanese Example)
**Goal:** Learn Japanese (CORE goal)

**Subtasks:**
- 📖 Renshuu (Grammar exercises)
- 👂 YouTube (Listening to podcasts)
- 🗣️ Aomi (Pronunciation practice)
- 📝 Anki (Flashcard reviews)

**Daily Tracking:** Check off each subtask as you complete it. Streaks help you stay consistent!

### Online Course (Example)
**Goal:** Complete Python Course (CORE goal)

**Subtasks:**
- 📺 Watch Lectures (Module 1-5)
- 💻 Complete Assignments
- 🧪 Practice Projects
- 📚 Review Notes

### Fitness Goal (Example)
**Goal:** Build Strength (CORE goal)

**Subtasks:**
- 🏋️ Chest Day
- 🦵 Leg Day
- 💪 Arm Day
- 🧘 Flexibility

---

## How Subtasks Work Behind the Scenes

### Data Structure
```
Goal: Learn Japanese
├── Subtask: Renshuu (Order: 1, Streak: 5, Completed Today: ✓)
├── Subtask: Shinobi (Order: 2, Streak: 0, Completed Today: ✗)
├── Subtask: YouTube (Order: 3, Streak: 12, Completed Today: ✓)
└── Subtask: Aomi (Order: 4, Streak: 3, Completed Today: ✗)
```

### Completion Logic
- Each subtask tracks when it was last completed
- System compares completion date with today
- If completed today and yesterday → streak continues
- If completed today but not yesterday → streak resets to 1
- If not completed today → no change to streak

### API Integration
- Subtasks use the same backend as the daily planner
- Changes sync in real-time
- Streaks calculate automatically
- All data persists to database

---

## Tips & Best Practices

### 1. **Name Subtasks Clearly**
❌ Bad: "Do things"  
✅ Good: "Vocabulary Practice (Memrise, 30 min)"

### 2. **Keep Subtasks Actionable**
❌ Bad: "Learn Japanese"  
✅ Good: "Listen to NHK podcast episode 5"

### 3. **Order Matters**
- Subtasks display in the order you create them
- Most important first = check them off first

### 4. **Use Descriptions**
- Add links to resources in descriptions
- Example: "https://www.youtube.com/watch?v=..."
- Example: "Chapter 5-7 of 'Genki' textbook"

### 5. **Daily Routine**
- Open `/goals` each morning
- Expand each goal's subtasks
- Check off what you complete
- Watch your streaks grow!

### 6. **Combine with Daily Planner**
- Subtasks show in daily planner too (`/`)
- Check them off there during your workday
- They update both places automatically

---

## Limitations & Future Features

### Current Limitations
- ❌ Can't edit subtask name/description (delete & recreate)
- ❌ Can't reorder subtasks (coming soon)
- ❌ Can't group subtasks by category (coming soon)
- ❌ Can't set subtask-specific deadlines (coming soon)

### Planned Enhancements
- ✅ Reorder subtasks by dragging
- ✅ Add subtask-level notes
- ✅ Subtask templates for common goals
- ✅ Export subtask completion history
- ✅ Share subtasks with collaborators

---

## Troubleshooting

### Subtask not appearing?
- Refresh the page (F5)
- Make sure you're on the `/goals` page
- Check that the goal has at least 1 subtask

### Can't add a subtask?
- Make sure the subtask name isn't empty
- Try refreshing and adding again
- Check browser console for errors (F12 → Console)

### Streak not updating?
- Streaks update after you toggle completion
- Refresh the page to see changes
- Streaks reset daily—only 1 per day counts

### Delete confirmation not working?
- Click the trash icon again
- Make sure you're confirming the dialog
- If still stuck, refresh and try again

---

## See Also

- **Daily Planner** (`/`) - Where you check off subtasks daily
- **Goals Management** (`/goals`) - Where you view all goals & subtasks
- **Analytics** (`/analytics`) - See subtask completion stats
- **Design System** - How subtasks are styled with theme colors

---

**Last Updated:** 2026-04-03  
**Feature Status:** ✅ Live  
**Data Persistence:** ✅ Database-backed
