# 🎯 Learning OS - Getting Started Guide

## ✨ What's New - Phase 8 Complete

Welcome! Your Learning OS system now includes comprehensive collaboration, gamification, and social features. Here's what's available:

---

## 🚀 Getting Started (3 Steps)

### Step 1: Login or Create Account
- **URL**: http://localhost:3000/login (or your deployment URL)
- **Sign In**: Use your PIN (ask your instructor)
- **New User**: Switch to "New User" tab to create your account with name + email + PIN
- Both options auto-create your user profile

### Step 2: Explore Your Dashboard
After login, you'll see:
- **📚 Today's Focus** - Your daily tasks and blocks
- **🔥 Daily Streak** - Track your consistency
- **📊 Progress Insights** - Weekly analytics
- **✨ New Features** - Quick links to all new systems
- **🎯 Active Goals** - Your graduation planning goals

### Step 3: Choose Your Path

Pick any of these features to get started:

---

## 🎓 Core Features

### 📚 8-Week Graduation Plan
**Where**: `/plans` (or click "8-Week Plan" on dashboard)

**What you can do**:
- View the full 8-week curriculum (280+ tasks)
- Organize by weeks, projects, and tasks
- Convert tasks to your personal goals/todos
- Track progress on each task
- See estimated time for each task

**Getting started**:
1. Go to `/plans`
2. Click "Import Plan" 
3. Select the 8-week curriculum
4. Browse the expandable plan structure
5. Click convert on any task to add it to your goals

### 👥 Pair with Someone & Collaborate
**Where**: `/collaborations` 

**The Challenge**:
- Pick a task with another user
- Both of you solve it independently
- Implement your best solution
- Rate each other's code (Readability, Robustness, Simplicity)
- Vote on the better solution
- Learn from their approach

**5-Stage Workflow**:
1. **Create**: Start a collaboration with a peer
2. **Submit**: Both users submit their solutions
3. **Review**: Rate each submission (1-5 on 3 criteria)
4. **Compare**: See both solutions side-by-side
5. **Decide**: Pick the winner & record learnings

### 📊 Performance Analytics
**Where**: `/analytics`

**What you'll see**:
- **Total Collaborations** - How many challenges you've participated in
- **Win Rate** - Your success percentage
- **Score Breakdown** - How you rank on readability, robustness, and simplicity
- **Performance Trend** - Are you improving?
- **Last 10 Submissions** - Visual chart of your recent work

---

## 🏆 Gamification & Social

### 🎖️ Unlock Achievements
**Where**: `/achievements`

**4 Tiers of Unlocks**:
- 🥉 **Bronze** - Entry level (First collaboration, first win)
- 🥈 **Silver** - Intermediate (10 wins, flawless submissions, quick solvers)
- 🥇 **Gold** - Advanced (50 wins, 5 perfect scores, speed racer)
- 💎 **Platinum** - Master (100 wins, 30+ day streaks, dedicated member)

**Progress Tracking**:
- See what you've unlocked
- Track progress to next milestone
- View unlock dates
- Get activity suggestions to unlock more

### 👫 Find & Connect with Users
**Where**: `/social`

**What you can do**:
- **Search** - Find users by name or email
- **Add Friends** - Send friend requests
- **Manage Requests** - Accept/decline incoming requests
- **View Friends** - See who's in your network

**Why it matters**: Build relationships, find collaboration partners, compare progress with friends

### 🏅 See Who's Winning
**Where**: `/leaderboard`

**Rankings by**:
- Most collaborations completed
- Most wins
- Best performance scores
- Fastest improvement

---

## 📱 Navigation

### On Desktop
- **Top Navigation**: Dashboard → Focus Mode → Analytics → Settings
- **Dashboard Links**: All 4 features visible (Plans, Collaborations, Analytics, Achievements)
- **Footer Links**: Social, Profile, Leaderboard

### On Mobile
- **Bottom Navigation** (swipe to access):
  - 🏠 Home
  - 📅 Week
  - ⏱️ Focus
  - 🎯 Goals
  - 📊 Stats
  - ⚙️ Settings
- **Feature links** from dashboard take you to full feature pages

---

## 🎯 Typical User Journey

### Week 1: Setup
1. ✅ Login / Create account
2. ✅ Browse the 8-week plan on `/plans`
3. ✅ Convert 2-3 tasks to your goals
4. ✅ Find a partner on `/social`
5. ✅ Send them a friend request

### Week 2: First Collaboration
1. ✅ Go to `/collaborations`
2. ✅ Create a new collaboration with your partner
3. ✅ Both submit solutions
4. ✅ Rate each other's work
5. ✅ See who won & unlock an achievement

### Week 3+: Keep Growing
1. ✅ Complete more collaborations
2. ✅ Check `/analytics` to track improvement
3. ✅ Build a `30+ day` streak (unlocks Platinum!)
4. ✅ Challenge friends on the leaderboard
5. ✅ Aim for that 💎 Platinum tier

---

## ⚙️ API Endpoints (For Developers)

All features are powered by these endpoints:

```
Authentication
POST   /api/auth/login                  - Login or create user

Plans
GET    /api/external-plans              - List plans
POST   /api/external-plans              - Import new plan
POST   /api/plan-tasks/[taskId]/convert - Convert to goal

Collaborations
GET    /api/collaborations              - List collaborations
POST   /api/collaborations              - Create collaboration
POST   /api/collaborations/[id]/rate    - Rate submission
POST   /api/collaborations/[id]/decide  - Pick winner

Social
GET    /api/friendships                 - List friends/requests
POST   /api/friendships                 - Send friend request
PUT    /api/friendships/[id]            - Accept/reject request

Discovery
GET    /api/search                      - Search users
GET    /api/search?type=top             - Top performers

Analytics & Achievements
GET    /api/analytics                   - User performance data
GET    /api/achievements                - User achievements
GET    /api/users/profile               - User profile
GET    /api/users/leaderboard           - Top 50 users
```

---

## 🆘 Troubleshooting

### "I can only see the PIN login"
- **Solution**: Switch to "New User" tab at top of login page
- Create account with name, email, and PIN

### "I don't see the 8-week plan"
- **Solution**: Click "📚 8-Week Plan" on dashboard
- Or navigate to `/plans`
- Click "Import Plan" button to import the curriculum

### "No users to collaborate with"
- **Solution**: Go to `/social` and search for another user
- Send them a friend request
- Go to `/collaborations` and create a collaboration

### "My achievements aren't showing"
- **Solution**: Complete more collaborations to unlock achievements
- Check `/achievements` to see progress and what you need for the next tier
- Achievements unlock dynamically based on your activity

### "Password reset?"
- **Note**: This system uses PIN-based authentication only
- No passwords needed - just your PIN and email
- Contact your instructor if you forget your PIN

---

## 📚 Documentation

For more details, see:
- `CONTEXT.md` - Feature overview and architecture
- `CLAUDE.md` - Quick reference guide
- `TESTING_STRATEGY.md` - Testing approaches

---

## 🎉 Have Fun!

This system is designed to make learning **collaborative**, **competitive**, and **rewarding**. 

Good luck on your journey to graduation! 🚀
