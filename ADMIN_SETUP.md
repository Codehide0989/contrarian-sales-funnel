# Admin Role Setup Guide

## How to Make a User an Admin

### Step 1: Go to Clerk Dashboard

1. Visit [https://dashboard.clerk.com](https://dashboard.clerk.com)
2. Select your application
3. Navigate to **Users** in the left sidebar

### Step 2: Select the User

1. Find the user you want to make an admin
2. Click on their name to open their profile

### Step 3: Edit Public Metadata

1. Scroll down to the **Metadata** section
2. Click on **Public metadata**
3. Click **Edit**

### Step 4: Add Admin Role

Add this JSON:

```json
{
  "role": "admin"
}
```

Click **Save**

### Step 5: Test It

1. Sign out and sign back in with that user
2. You should now be redirected to `/admin` instead of `/dashboard`
3. The navigation will show "👨‍💼 Admin Dashboard"

---

## Role-Based Access

### Student Role (Default)

All users are students by default. They have access to:
- `/dashboard` - Student dashboard
- `/dashboard/progress` - Course progress
- `/dashboard/settings` - Student settings

**Navigation:**
```
🎓 Student Dashboard
├── My Courses
├── Progress
└── Settings
```

### Admin Role

Users with `"role": "admin"` in public metadata have access to:
- `/admin` - Admin overview
- `/admin/users` - User management
- `/admin/courses` - Course management
- `/admin/analytics` - Analytics dashboard
- `/admin/settings` - Admin settings

**Navigation:**
```
👨‍💼 Admin Dashboard
├── Overview
├── Users
├── Courses
├── Analytics
└── Settings
```

---

## How the System Works

### 1. Role Detection

The system checks Clerk's `publicMetadata.role`:

```typescript
// In src/lib/auth.ts
const role = user.publicMetadata?.role as string;
return role === 'admin' ? 'admin' : 'student';
```

### 2. Dashboard Layout

The shared layout (`(dashboard)/layout.tsx`):
- Checks authentication
- Gets user role from Clerk
- Renders appropriate navigation
- Protects all dashboard routes

### 3. Automatic Redirects

**Students trying to access admin routes:**
```
/admin → redirect to → /dashboard
```

**Admins accessing student routes:**
```
/dashboard → redirect to → /admin
```

### 4. Navigation

The `DashboardNav` component automatically shows:
- Student links for students
- Admin links for admins
- User's name and avatar
- Sign out button

---

## Folder Structure

```
src/app/(dashboard)/
├── layout.tsx          # Shared layout with auth check
├── dashboard/
│   └── page.tsx       # Student dashboard
└── admin/
    └── page.tsx       # Admin dashboard
```

The `(dashboard)` folder creates a route group that shares the same layout without adding `/dashboard` to the URL.

---

## URLs

### Student URLs
- `/dashboard` - Main student dashboard
- `/dashboard/progress` - (To be created)
- `/dashboard/settings` - (To be created)

### Admin URLs
- `/admin` - Main admin dashboard
- `/admin/users` - (To be created)
- `/admin/courses` - (To be created)
- `/admin/analytics` - (To be created)
- `/admin/settings` - (To be created)

---

## Security Features

✅ **Server-side role checks** - All role checking happens on the server  
✅ **Automatic redirects** - Wrong role = automatic redirect  
✅ **Protected routes** - All dashboard routes require authentication  
✅ **Clerk integration** - Uses Clerk's built-in metadata system  
✅ **Type-safe roles** - TypeScript ensures role type safety  

---

## Adding More Roles

To add more roles (e.g., "instructor", "moderator"):

1. **Update the type in `src/lib/auth.ts`:**
```typescript
export type UserRole = 'admin' | 'student' | 'instructor';
```

2. **Update the role check:**
```typescript
export async function getUserRole(): Promise<UserRole> {
  const user = await currentUser();
  if (!user) return 'student';
  
  const role = user.publicMetadata?.role as string;
  
  if (role === 'admin') return 'admin';
  if (role === 'instructor') return 'instructor';
  return 'student';
}
```

3. **Create instructor routes:**
```
src/app/(dashboard)/instructor/page.tsx
```

4. **Update navigation** in `DashboardNav.tsx`

---

## Troubleshooting

### User still sees student dashboard after making them admin
- Sign out and sign back in
- Clear browser cache
- Check Clerk Dashboard that metadata was saved correctly

### Getting redirected to sign-in
- Check that `CLERK_SECRET_KEY` is in `.env.local`
- Verify Clerk is properly configured

### Role not updating
- Metadata changes in Clerk require the user to sign out/in
- Check that you're editing **Public metadata**, not Private

---

## Quick Reference

**Make user admin:**
```json
{
  "role": "admin"
}
```

**Remove admin (make student):**
```json
{}
```
or
```json
{
  "role": "student"
}
```

**Check current role:**
Visit `/admin` - if you see the admin dashboard, you're an admin!


