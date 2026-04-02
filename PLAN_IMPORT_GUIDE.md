# Importing Your 8-Week Plan

## Quick Start

### Option 1: Using the UI (Recommended)
1. Login to the app
2. Navigate to `/plans` page
3. Click "Import Plan" button
4. Upload your 8-week plan JSON file or paste JSON data
5. Click "Import"
6. Plan will be displayed with all 8 weeks, projects, and tasks

---

## Option 2: Using the API Directly

If you have your 8-week plan JSON file, import it via:

```bash
# Save your plan to 8-week-plan.json, then:
curl -X POST http://localhost:3000/api/external-plans \
  -H "Content-Type: application/json" \
  -H "Cookie: auth_token=YOUR_JWT_TOKEN" \
  -d @8-week-plan.json
```

### Expected JSON Format

```json
{
  "planData": {
    "name": "8-Week Development Plan",
    "description": "Master web, mobile, and core programming concepts",
    "weeks": [
      {
        "week_number": 1,
        "title": "Foundations & Environment",
        "description": "Week 1 focus",
        "projects": [
          {
            "id": "web-mvc-1",
            "name": "Web MVC",
            "description": "ASP.NET MVC fundamentals",
            "skillsLearned": ["Git CLI", "MVC Routing", "Razor Syntax"],
            "tasks": [
              {
                "id": "setup-git-1",
                "title": "Setup & Git",
                "description": "Create ASP.NET MVC project, link to GitHub, create Items Controller/View",
                "skillsLearned": ["Git CLI", "MVC Routing", "Razor Syntax"],
                "estimatedMinutes": 90
              },
              {
                "id": "static-crud-1",
                "title": "Static CRUD",
                "description": "Hardcode 3 items in Controller, display in Table on Index page",
                "skillsLearned": ["MVC Routing", "Razor Syntax"],
                "estimatedMinutes": 120
              }
            ]
          },
          {
            "id": "unity-1",
            "name": "Unity Game",
            "description": "Game development with C#",
            "skillsLearned": ["Unity Transform", "C# Events"],
            "tasks": [
              {
                "id": "big-sprite-1",
                "title": "The Big Sprite",
                "description": "Draw a 32x32 main object in Aseprite/Piskel",
                "skillsLearned": ["Pixel Art", "Shading"],
                "estimatedMinutes": 120
              }
            ]
          },
          {
            "id": "logic-1",
            "name": "Logic",
            "description": "Core programming concepts",
            "skillsLearned": ["Control Flow", "Operators"],
            "tasks": [
              {
                "id": "loops-math-1",
                "title": "Loops & Math",
                "description": "Solve 2 problems: Sum of Numbers, Even/Odd filters",
                "skillsLearned": ["Control Flow", "Operators"],
                "estimatedMinutes": 60
              }
            ]
          }
        ]
      },
      {
        "week_number": 2,
        "title": "Databases & Data Structures",
        "projects": [
          {
            "id": "web-mvc-2",
            "name": "Web MVC",
            "tasks": [
              {
                "id": "db-connection-2",
                "title": "DB Connection",
                "description": "Use Entity Framework Core with LocalDB/SQL Server",
                "skillsLearned": ["EF Core", "Migrations", "SQL Basics"],
                "estimatedMinutes": 120
              }
            ]
          }
        ]
      }
      // ... weeks 3-8
    ]
  }
}
```

---

## What Happens After Import?

### ✅ Automatically Created in Database:
- **ExternalPlan** record (1 per import)
- **8 PlanWeek** records (one per week)
- **~25 PlanProject** records (Web, Unity, Logic per week)
- **280+ PlanTask** records (individual tasks)

### ✅ Accessible From:
- `/plans` - View all imported plans
- `/plans/[planId]` - View plan details
- `/api/external-plans` - API access

### ✅ Ready For:
- Creating collaborations (pair programming)
- Tracking progress on tasks
- Comparing team implementations
- Weekly reviews and analytics

---

## Example: Using TypeScript to Create Plan Data

```typescript
// If you want to programmatically generate the plan:

interface Task {
  id: string;
  title: string;
  description: string;
  skillsLearned: string[];
  estimatedMinutes?: number;
}

interface Project {
  id: string;
  name: string;
  description?: string;
  skillsLearned: string[];
  tasks: Task[];
}

interface Week {
  week_number: number;
  title?: string;
  description?: string;
  projects: Project[];
}

const eightWeekPlan = {
  name: "8-Week Development Plan",
  description: "Master web, mobile, and programming",
  weeks: [
    {
      week_number: 1,
      title: "Foundations & Environment",
      projects: [
        {
          id: "web-1",
          name: "Web MVC",
          skillsLearned: ["Git", "MVC"],
          tasks: [
            {
              id: "setup-1",
              title: "Setup & Git",
              description: "Create project and link to GitHub",
              skillsLearned: ["Git CLI", "MVC Routing"],
              estimatedMinutes: 90
            }
          ]
        }
      ]
    }
    // ... add remaining weeks
  ]
};

// Then import:
const response = await fetch('/api/external-plans', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ planData: eightWeekPlan })
});

const imported = await response.json();
console.log('Plan imported:', imported.data.id);
```

---

## Troubleshooting

### ❌ "Plan import failed"
- Check JSON structure is valid
- Verify all required fields: `name`, `weeks` array, `projects` array, `tasks` array
- Ensure you're authenticated (cookie has valid JWT)

### ❌ "Unauthorized"
- Make sure you're logged in
- Check browser cookies have `auth_token`

### ❌ "Failed to load from /plans"
- Check network tab for 500 errors
- Verify `/api/external-plans` endpoint is returning data
- Try `npx prisma studio` to check database directly

---

## Next: Link to Your Tasks

Once imported, you can create traceable tasks:

```typescript
// In collaboration or task system:
const planTask = await prisma.planTask.findUnique({
  where: { id: "setup-git-1" }
});

// Create user todo from plan task:
const todo = await prisma.todo.create({
  data: {
    userId,
    title: planTask.title,
    description: planTask.description,
    planTaskId: planTask.id,  // Link to plan
    status: 'todo'
  }
});
```

---

## Questions?

- See `HOW_PLANS_WORK.md` for technical architecture
- See `GETTING_STARTED.md` for user guide
- Check `/app/plans/page.tsx` for UI implementation
- Check `/lib/services/external-plans.ts` for service layer
