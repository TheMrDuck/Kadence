# How the 8-Week Plan System Works

## Overview

The Daily Tracking App doesn't need to know the **physical location** of the 8-week plan file. Instead, it **imports** the plan data into the PostgreSQL database. Here's the complete flow:

---

## Architecture: The Three Layers

### 1. **Data Source Layer** (JSON File)
Your 8-week plan exists as a **structured JSON file** with this format:

```json
{
  "name": "8-Week Development Plan",
  "description": "Master building web apps and games",
  "weeks": [
    {
      "week_number": 1,
      "title": "Foundations & Environment",
      "projects": [
        {
          "name": "Web MVC",
          "tasks": [
            {
              "id": "setup-git",
              "title": "Setup & Git",
              "description": "Create ASP.NET project and link to GitHub",
              "skillsLearned": ["Git CLI", "MVC Routing"]
            }
          ]
        }
      ]
    },
    // ... weeks 2-8
  ]
}
```

**Location**: Can be anywhere—local file, GitHub gist, or even generated dynamically.

---

### 2. **Import Layer** (API Endpoint)
The app provides an **import endpoint** that receives plan data:

```
POST /api/external-plans
Content-Type: application/json

{
  "planData": { /* JSON structure above */ },
  "sourceFile": "path/to/8-week-plan.json" (optional reference)
}
```

**Flow**:
1. User clicks "Import Plan" → uploads JSON or provides data
2. App calls `POST /api/external-plans` with the plan data
3. Backend service (`lib/services/external-plans.ts`) processes it
4. Plan is **normalized and stored** in PostgreSQL

---

### 3. **Storage Layer** (PostgreSQL Database)
The imported plan is decomposed into **relational records**:

```
User
├── ExternalPlan (name, description, sourceFile)
│   ├── PlanWeek (week 1, week 2, ..., week 8)
│   │   ├── PlanProject (Web, Unity, Logic)
│   │   │   ├── PlanTask (Setup Git, DB Connection, ...)
│   │   │   ├── PlanTask
│   │   │   └── ...
│   │   └── ...
│   └── ...
└── Todo (linked to PlanTask, trackable)
```

**Schema** (simplified):

```typescript
model ExternalPlan {
  id            String @id @default(cuid())
  userId        String
  name          String
  description   String?
  sourceFormat  String    // "json"
  sourceFile    String?   // Reference to source
  sourceData    Json      // Backup of original JSON
  weeks         PlanWeek[]
  createdAt     DateTime @default(now())
}

model PlanWeek {
  id            String @id @default(cuid())
  planId        String
  weekNumber    Int
  title         String?
  projects      PlanProject[]
}

model PlanProject {
  id            String @id @default(cuid())
  weekId        String
  title         String
  tasks         PlanTask[]
}

model PlanTask {
  id            String @id @default(cuid())
  projectId     String
  title         String
  description   String?
  estimatedMinutes Int?
  skillsLearned String[]
}
```

---

## How Data Flows: Step-by-Step

### **Step 1: User Imports Plan**

User accesses `/plans` page and clicks "Import Plan":

```typescript
// app/plans/page.tsx
const handleImportPlan = async (planData: ExternalPlanDTO) => {
  const response = await fetch('/api/external-plans', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ planData })
  });
  
  const result = await response.json();
  // Plan now stored in database
};
```

---

### **Step 2: Backend Service Normalizes Data**

`lib/services/external-plans.ts`:

```typescript
export async function importExternalPlan(
  userId: string,
  planData: ExternalPlanDTO,  // Raw JSON
  sourceFile?: string
) {
  // Create ExternalPlan record
  const externalPlan = await prisma.externalPlan.create({
    data: {
      userId,
      name: planData.name,
      sourceData: planData,  // Backup original JSON
      weeks: {
        create: planData.weeks.map(week => ({
          weekNumber: week.week_number,
          projects: {
            create: week.projects.map(project => ({
              title: project.name,
              tasks: {
                create: project.tasks.map(task => ({
                  title: task.title,
                  description: task.description,
                  skillsLearned: task.skillsLearned
                }))
              }
            }))
          }
        }))
      }
    }
  });
  
  return externalPlan;
}
```

**Result**: Nested creation of 1 ExternalPlan → 8 PlanWeeks → ~25 PlanProjects → 280+ PlanTasks

---

### **Step 3: Data is Retrieved from Database**

When user views `/plans`:

```typescript
// lib/services/external-plans.ts
export async function getExternalPlans(userId: string) {
  return prisma.externalPlan.findMany({
    where: { userId },
    include: {
      weeks: {
        include: {
          projects: {
            include: {
              tasks: true
            }
          }
        }
      }
    }
  });
}
```

**API Response**:
```
GET /api/external-plans
Response:
{
  "success": true,
  "data": [
    {
      "id": "plan_xyz123",
      "name": "8-Week Development Plan",
      "weeks": [
        {
          "weekNumber": 1,
          "projects": [
            {
              "title": "Web MVC",
              "tasks": [
                { "title": "Setup & Git", ... }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

---

### **Step 4: Frontend Displays Plan**

Component renders the retrieved data:

```typescript
// app/plans/page.tsx
export default async function PlansPage() {
  const plans = await getExternalPlans(userId);
  
  return (
    <div>
      {plans.map(plan => (
        <div key={plan.id}>
          <h2>{plan.name}</h2>
          {plan.weeks.map(week => (
            <div key={week.id}>
              <h3>Week {week.weekNumber}</h3>
              {week.projects.map(project => (
                <div key={project.id}>
                  <h4>{project.title}</h4>
                  {project.tasks.map(task => (
                    <TaskCard key={task.id} task={task} />
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
```

---

## Key Insight: No File System Dependency

**The website doesn't need to "know" the file location because:**

1. **Plan file can be anywhere** (local, GitHub, URL, uploaded)
2. **Import endpoint abstracts the source** - only JSON structure matters
3. **Database is the source of truth** - once imported, file can be deleted
4. **Multiple plans supported** - each user can import multiple 8-week plans

---

## How to Provide the 8-Week Plan

### **Option 1: Upload JSON File (If UI exists)**
```
User → Upload Form → API → Database
```

### **Option 2: Provide Plan Data via API**
```bash
curl -X POST http://localhost:3000/api/external-plans \
  -H "Content-Type: application/json" \
  -d @8-week-plan.json
```

### **Option 3: Generate Plan Programmatically**
```typescript
const planData = {
  name: "8-Week Plan",
  weeks: generateWeeks()  // Generate weeks dynamically
};

await fetch('/api/external-plans', {
  method: 'POST',
  body: JSON.stringify({ planData })
});
```

---

## Current Status in Your App

✅ **Implemented**:
- Database schema for ExternalPlan, PlanWeek, PlanProject, PlanTask
- API endpoint: `POST /api/external-plans` (import)
- API endpoint: `GET /api/external-plans` (list plans)
- Service layer: `lib/services/external-plans.ts`
- Plans page: `/app/plans/page.tsx` (displays imported plans)

⚠️ **Next Steps**:
1. **Upload UI**: Add file uploader on `/plans` page
2. **Plan Conversion**: Link PlanTasks → User Todo tasks for tracking
3. **Weekly View**: Display weekly tasks with progress

---

## Database Verification

Check that your plan was imported:

```bash
# In Prisma Studio
npx prisma studio

# Then navigate to:
# ExternalPlan → Click user's plan → View weeks, projects, tasks
```

Or query directly:

```typescript
const plans = await prisma.externalPlan.findMany({
  where: { userId: "your-user-id" },
  include: {
    weeks: {
      include: {
        projects: {
          include: { tasks: true }
        }
      }
    }
  }
});

console.log(JSON.stringify(plans, null, 2));
```

---

## Summary

**Q: How does the website know where the 8-week plan file is?**

**A**: It doesn't need to. You **import** the plan data (as JSON) through the API → it gets **stored in PostgreSQL** → the website retrieves it from the database whenever needed.

The plan file path is just a reference; the real source of truth is the normalized database records.
