# Auth UI - Sign In, Register & Sign Out

## Overview

Replace NextAuth default pages with custom UI. Update user icon, email and username in bottom of sidebar.

## Requirements

### Sign In Page (`/sign-in`)

- Email and password input fields
- "Sign in with GitHub" button
- Link to register page
- Form validation and error display

### Register Page (`/register`)

- Name, email, password, confirm password fields
- Form validation (passwords match, email format)
- Submit to `/api/auth/register`
- Redirect to sign-in on success

### Bottom Of Sidebar

- Display user avatar (GitHub image or initials fallback)
- Display user name
- Clicking the avatar opens a menu (dropdown/up) with two options:
  - "Profile" (with a user icon) linking to `/profile` (the page itself is not part of this feature)
  - "Sign out" (with a log-out icon) that signs the user out

## Notes

### Avatar Logic

- If user has `image` (from GitHub): use that
- Otherwise: generate initials from name (e.g., "Jatin Negi" → "JN")

### Initials Component

Create a reusable avatar component that handles both cases.

## Testing

1. Go to `/sign-in` - verify custom page renders
2. Sign in with GitHub - verify flow works
3. Sign in with email/password - verify flow works
4. Click avatar - verify dropdown appears
5. Click "Sign out" - verify logout and redirect
6. Go to `/register` - create new account - verify redirect to sign-in
