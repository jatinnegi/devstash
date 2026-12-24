# Auth Security Review

**Last audit date:** 2026-12-24
**Scope:** Credentials and GitHub sign-in, registration, email verification, password reset, profile actions (change password, delete account), session handling and route protection. Static code review; nothing was run or attacked.

## Summary

The auth code is sound at its core, and both recent fixes are in place: a password change or reset ends existing sessions, and a GitHub account can no longer be linked to an existing user. Fix the missing rate limiting first. After that, ask for the password before deleting an account, and close a narrow race that can let a sign-in with the old password survive a reset.

| Critical | High | Medium | Low |
| -------- | ---- | ------ | --- |
| 0        | 1    | 1      | 2   |

## Findings

### Critical

None

### High

#### 1. No rate limiting on sign-in, registration, password change or email-sending actions

- **Files:**
  - `src/auth.ts:18` (`authorize`, reached from `signInWithCredentials` and directly through `POST /api/auth/callback/credentials`)
  - `src/app/api/auth/register/route.ts:45` (`POST`)
  - `src/actions/auth.ts:100` (`resendVerificationEmail`)
  - `src/actions/auth.ts:131` (`requestPasswordReset`)
  - `src/actions/profile.ts:28` (`changePassword`)
- **Issue:** None of these count or limit attempts. For example, `authorize` goes from validation and the user lookup straight to `const isValid = await bcrypt.compare(password, user.password);`. There is no limiter in `src/`, no rate-limiting package in `package.json` and no platform config in the repo. A firewall rule that exists only in a hosting dashboard would not be visible to this review. Already known: `context/current-feature.md` lists it as open.
- **Attack scenario:**
  1. An unauthenticated attacker sends leaked email/password pairs, or a few common passwords against many emails, to the credentials endpoint and is never slowed down. Any reused or weak password gives them the account.
  2. An attacker who knows a victim's email calls `requestPasswordReset` in a loop. Each call emails the victim, uses Resend quota and replaces the previous link, so the victim's own link stops working. With verification on, `resendVerificationEmail` can be abused the same way for unverified accounts.
  3. Registration can be scripted to create unlimited accounts, each costing the server a 12-round bcrypt hash.
  4. Someone with a stolen session can guess the current password through `changePassword` without limit.
- **Fix:** Add a shared limiter with **separate** buckets per IP and per account. One combined bucket would let a single IP try unlimited emails. The version below uses Postgres, so it needs no Redis.
  - Put the sign-in check in `authorize`, not only in the Server Action, because the Auth.js endpoint can be called directly.
  - Limit registration by IP, `changePassword` by user id, and both email actions by IP and by email.
  - In `requestPasswordReset`, check the per-email bucket inside `after()` and skip silently, so the response stays the same for every email.
  - Read the IP from a header that your hosting provider sets itself. A client can forge `x-forwarded-for` if the provider passes it through.
  - A per-account limit lets an attacker block a victim's password sign-in for the length of the window, so keep the window short.
  - Delete rows whose `resetAt` has passed on a schedule.
- **Source:** [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) (login throttling), [OWASP Bot Management Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Bot_Management_and_Anti-Automation_Cheat_Sheet.html) (separate buckets)

```prisma
// prisma/schema.prisma, then: npx prisma migrate dev --name add_rate_limit
model RateLimit {
  key     String   @id
  count   Int
  resetAt DateTime

  @@index([resetAt])
}
```

```ts
// src/lib/rate-limit.ts
import "server-only";

import { prisma } from "@/lib/db";

/** Counts one attempt; false when `key` is over `limit` for the current window. */
export async function consumeRateLimit(key: string, limit: number, windowSeconds: number) {
  // One statement, so parallel requests can't slip past the count.
  const [row] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "RateLimit" ("key", "count", "resetAt")
    VALUES (${key}, 1, CURRENT_TIMESTAMP + make_interval(secs => ${windowSeconds}::double precision))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."resetAt" <= CURRENT_TIMESTAMP THEN 1 ELSE "RateLimit"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimit"."resetAt" <= CURRENT_TIMESTAMP THEN EXCLUDED."resetAt" ELSE "RateLimit"."resetAt" END
    RETURNING "count"
  `;
  return row.count <= limit;
}
```

```ts
// src/auth.ts, in authorize(credentials, request), before the user lookup.
// getClientIp is a helper to write for your host's trusted IP header.
const { email, password } = parsed.data;
const [ipAllowed, emailAllowed] = await Promise.all([
  consumeRateLimit(`sign-in:ip:${getClientIp(request.headers)}`, 50, 15 * 60),
  consumeRateLimit(`sign-in:email:${email}`, 10, 15 * 60),
]);
if (!ipAllowed || !emailAllowed) {
  return null; // Same generic error as a wrong password.
}
```

### Medium

#### 2. Account deletion does not ask the user to prove who they are

- **File:** `src/actions/profile.ts:76`
- **Issue:** `deleteAccount()` takes no input and only needs a session: `const userId = await getCurrentUserId();`, followed by `prisma.user.deleteMany({ where: { id: userId } })`. The confirmation exists only in the browser (`src/components/profile/DeleteAccountDialog.tsx:37`). Changing the password requires the current one, so the irreversible action has the weaker check. Already known: `context/current-feature.md` lists it as open.
- **Attack scenario:** Someone with a stolen session cookie or access to an unlocked computer deletes the account in one step. The user and all their items, collections and tags are permanently removed by cascade, and the app has no recovery. The same person could not change the password, because they don't know the current one.
- **Fix:** Require the current password for accounts that have one.
  - Pass `hasPassword` to `DeleteAccountDialog`, show a password field when it is true, and keep the dialog open when the password is wrong. Limit attempts with the limiter from finding 1.
  - GitHub-only accounts have no password, so require a recent sign-in instead. Save `signedInAt: Date.now()` in the token when `user` is set in the `jwt` callback, copy it to the session in the `session` callback, and refuse deletion if it is older than about 10 minutes.
  - When that check fails, sign the user out and ask them to sign in again. `/sign-in` redirects signed-in users to the dashboard, so a plain link there won't work.
  - The recent sign-in check stops an older stolen cookie, but not someone at an unlocked browser that is also signed in to GitHub.
- **Source:** [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) (require current credentials for sensitive changes)

```ts
// src/lib/validations/auth.ts
export const deleteAccountSchema = z.object({ currentPassword: z.string().optional() });
export type DeleteAccountInput = z.infer<typeof deleteAccountSchema>;

// src/actions/profile.ts
export async function deleteAccount(
  input: DeleteAccountInput,
): Promise<DeleteAccountResult | undefined> {
  const parsed = deleteAccountSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Enter your current password." };
  }

  const userId = await getCurrentUserId();
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, password: true },
    });
    if (user?.password) {
      const isValid = await bcrypt.compare(parsed.data.currentPassword ?? "", user.password);
      if (!isValid) {
        return { success: false, error: "Current password is incorrect." };
      }
    }
    // For accounts without a password, check the session's `signedInAt` here.
    // The existing transaction, catch block and signOut stay the same.
```

### Low

#### 3. A sign-in with the old password can survive a password reset or change

- **Files:** `src/auth.ts:25`, `src/auth.ts:35`, `src/auth.ts:86`, `src/auth.ts:95`
- **Issue:** Sign-in reads the database twice. `authorize` loads the password hash and runs `bcrypt.compare`. Afterwards the `jwt` callback runs a second query and stamps the token with whatever version is current **then**: `if (user) { return { ...token, sessionVersion: current.sessionVersion }; }`. If a reset or change commits between the two reads, the old password has already been accepted, but the new token gets the **new** `sessionVersion`. The check meant to end old sessions then treats it as valid. The gap is at least as long as one 12-round bcrypt comparison.
- **Attack scenario:** An attacker knows the victim's password and expects them to reset it.
  1. The attacker sends overlapping sign-in requests in a loop. Nothing slows them down (finding 1).
  2. The victim resets the password. A request that read the old hash just before the reset finishes just after it.
  3. The attacker tries the cookies they collected and finds the one that still works. They keep access although the app told the victim that all devices were signed out. Another reset or change would end that session.

  This needs the old password and sustained requests during the reset, so it is rated Low. It was worked out from the code and not reproduced.
- **Fix:** Read the version together with the password hash, and compare that value in the `jwt` callback. GitHub sign-ins keep working, because the Prisma adapter returns the full user row, which includes `sessionVersion`. No migration is needed.
- **Source:** `node_modules/@auth/core/lib/actions/callback/index.js` (0.41.3; the object from `authorize` is passed to the `jwt` callback as `user`), `node_modules/@auth/prisma-adapter/index.js` (full user rows)

```ts
// src/types/next-auth.d.ts, inside declare module "next-auth"
interface User {
  sessionVersion?: number;
}
```

```ts
// src/auth.ts, in authorize: add `sessionVersion: true` to the select, then
return {
  id: user.id,
  name: user.name,
  email: user.email,
  image: user.image,
  sessionVersion: user.sessionVersion,
};

// src/auth.ts, at the end of the jwt callback, replacing the `if (user)` block and last return:
// `user` is only set at sign-in. Its version was read with the credentials, so a password
// change during sign-in rejects the new session too.
const sessionVersion = user ? user.sessionVersion : token.sessionVersion;
return sessionVersion === current.sessionVersion ? { ...token, sessionVersion } : null;
```

#### 4. Registration, resend and sign-in timing reveal which emails are registered

- **Files:** `src/app/api/auth/register/route.ts:66`, `src/actions/auth.ts:116`, `src/auth.ts:31`
- **Issue:** Password reset hides whether an account exists, but three other paths reveal it. Already known: `context/current-feature.md` lists it as open.
  - Registration returns a 409: `if (existing) { return errorResponse(userExistsError, 409); }`
  - With verification on, `resendVerificationEmail` returns `alreadyVerified: true` for a verified email/password account. A code comment accepts this because registration already reveals it.
  - `authorize` returns before any bcrypt work when the email is unknown or has no password (`if (!user?.password) { return null; }`), while an email/password account costs a 12-round comparison. The error text is the same, but the response time is not.
- **Attack scenario:** An attacker runs a list of emails through one of these paths and learns which people use DevStash. That narrows password guessing (finding 1) and phishing to real accounts. The resend and sign-in paths do it without creating accounts.
- **Fix:** Fix all three, since any one that is left still leaks.
  - **Sign-in:** always run one bcrypt comparison, as below.
  - **Resend:** do the lookup and send inside `after()`, return the same result for every valid email, and drop the "already verified" toast.
  - **Registration, with verification on:** hash the password in every case, send the email in `after()`, and return one identical response without the user `id`. If the email is taken, send its owner a "you already have an account" email instead. Return the same response from the `P2002` branch. `emailSent` can then no longer report a failed send, but the resend button remains.
  - With verification off, registration can't hide this, because a new account is usable immediately. That is another reason to keep the flag on in production.
- **Source:** [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) (response and timing differences)

```ts
// src/auth.ts
const BCRYPT_ROUNDS = 12;
let dummyHash: Promise<string> | undefined;

// Compared when there is no password to check, so every attempt takes similar time.
function getDummyHash() {
  dummyHash ??= bcrypt.hash("not-a-real-password", BCRYPT_ROUNDS);
  return dummyHash;
}

// In authorize, replacing the early return and the compare:
const isValid = await bcrypt.compare(password, user?.password ?? (await getDummyHash()));
// OAuth-only users have no password.
if (!user?.password || !isValid) {
  return null;
}
```

## Passed Checks

### Passwords and sign-in

- **Hashing:** Registration, reset and change all use bcryptjs with 12 rounds, and passwords are checked with `bcrypt.compare` (`src/app/api/auth/register/route.ts:75`, `src/lib/password-reset.ts:79`, `src/actions/profile.ts:51`, `src/actions/profile.ts:60`, `src/auth.ts:35`).
- **Server-side length limits:** One shared Zod rule enforces 8 to 72 characters wherever a password is set (`src/lib/validations/auth.ts:13`). It counts characters, while bcrypt uses the first 72 **bytes**, so the end of a long password with non-ASCII characters is ignored. This is not a finding because no practical attack was found.
- **No hash exposure:** `authorize` returns only id, name, email and image. The profile query turns the hash into a `hasPassword` boolean on the server, and registration selects only id, name and email (`src/auth.ts:45`, `src/lib/db/user.ts:48`, `src/app/api/auth/register/route.ts:78`).
- **OAuth-only accounts:** Accounts without a password can't use credentials sign-in, change a password or get a reset link (`src/auth.ts:31`, `src/actions/profile.ts:47`, `src/lib/password-reset.ts:34`).
- **Generic sign-in error:** Wrong passwords and unknown emails return the same message. The "verify your email" message appears only after a correct password (`src/actions/auth.ts:86`, `src/auth.ts:41`).

### Sessions

- **Password change and reset end existing sessions (fix confirmed):** Both increment `sessionVersion` in the same update that writes the new hash. The `jwt` callback rejects any token with a different version, so a stolen cookie stops working. Finding 3 covers the one race that remains (`src/lib/password-reset.ts:85`, `src/actions/profile.ts:63`, `src/auth.ts:97`).
- **Deleted users are rejected:** The `jwt` callback returns null when the user no longer exists (`src/auth.ts:90`).
- **Older tokens are rejected:** A token issued before the fix has no `sessionVersion`, so it never matches and the user must sign in again (`src/auth.ts:97`).
- **The proxy can't restore a revoked session:** It has no database access and may let a revoked token through, but the page then calls `getCurrentUserId()`, which uses the full check and redirects (`src/proxy.ts:7`, `src/lib/db/user.ts:17`).
- **Clients can't write to the token:** The `jwt` callback ignores data sent with an Auth.js session update, so a client can't change its user id or session version (`src/auth.ts:82`).

### Email verification

- **Token strength and storage:** Tokens are 32 bytes from Node's `randomBytes`, and only a SHA-256 hash is stored, so a leaked table can't be used to build links (`src/lib/auth-tokens.ts:15`, `src/lib/auth-tokens.ts:20`).
- **Expiry and single use:** The 24-hour expiry is checked on the server. Tokens are deleted when used and when a new one is issued (`src/lib/email-verification.ts:22`, `src/lib/email-verification.ts:47`, `src/lib/email-verification.ts:57`).
- **Enforced on the server:** When the flag is on, `authorize` blocks unverified accounts, which also covers direct calls to the Auth.js endpoint (`src/auth.ts:41`).
- **Trusted link origin:** Emailed links use `APP_URL`, never the Host header, and production throws an error if it is missing (`src/lib/auth-tokens.ts:24`).

### Password reset

- **Token lifecycle:** Reset tokens are generated and hashed the same way, expire after 1 hour and replace earlier ones (`src/lib/password-reset.ts:38`, `src/lib/password-reset.ts:41`).
- **Checked again on submit:** `resetPasswordWithToken` looks up the token and its expiry itself and does not rely on the page check (`src/lib/password-reset.ts:69`).
- **Single use:** The password update and token deletion share one transaction. Two simultaneous requests could both pass the earlier lookup, but both must already hold the valid token, so an attacker gains nothing (`src/lib/password-reset.ts:81`).
- **Flows kept separate:** Reset tokens have a `password-reset:` prefix. The verification lookup excludes it and the reset lookup requires it (`src/lib/email-verification.ts:41`, `src/lib/password-reset.ts:24`).
- **Accounts not revealed:** Every valid email gets the same response, and the lookup and send run afterwards in `after()`, so neither timing nor a failed send reveals an account (`src/actions/auth.ts:145`).
- **Token kept private:** The reset page sets `referrer: "no-referrer"`, and no log call in the auth code is passed the token or link (`src/app/(auth)/reset-password/page.tsx:15`).

### Profile and account actions

- **Session checked in each action:** `changePassword` and `deleteAccount` both call `getCurrentUserId()`, so direct calls without a session are redirected (`src/actions/profile.ts:40`, `src/actions/profile.ts:77`).
- **User id from the session only:** No action or page accepts a user id from the client, and the dashboard, sidebar and profile queries filter by the session user (`src/lib/db/user.ts:18`, `src/lib/db/items.ts:44`, `src/lib/db/collections.ts:28`).
- **No mass assignment:** Input is validated with Zod and only named fields are written, so a client can't set fields such as `isPro` (`src/app/api/auth/register/route.ts:71`, `src/actions/profile.ts:61`).
- **Current password required to change it:** It is checked on the server against the stored hash (`src/actions/profile.ts:51`).
- **Deletion cleans up tokens:** Pending verification and reset tokens are deleted with the account, so they can't affect a later account with the same email (`src/actions/profile.ts:84`).

### Project code around NextAuth

- **GitHub accounts can't be linked to existing users (fix confirmed):** The adapter's `linkAccount` refuses any user with a password or a linked account, so an open session can't be used to add someone else's GitHub account. It checks the database and not the session, which matters because the Auth.js linking code decodes the cookie without running the `jwt` callback. New GitHub sign-ups still pass, because the new user has neither (`src/auth.ts:62`).
- **No linking by matching email:** `allowDangerousEmailAccountLinking` is not set, so a signed-out GitHub sign-in can't take over an account with the same email (`src/auth.config.ts:18`).
- **Redirects stay on the site:** `getSafeRedirect` accepts only paths starting with a single `/`. Variants such as `/\host` are also safe, because the default Auth.js redirect adds the app's own origin in front (`src/actions/auth.ts:49`).
- **Protected routes checked twice:** The proxy covers `/dashboard` and `/profile`, and both pages check the session again before reading data (`src/proxy.ts:20`, `src/app/(app)/dashboard/page.tsx:13`, `src/app/(app)/profile/page.tsx:17`).

## Files Reviewed

- `context/project-overview.md`
- `context/current-feature.md`
- `src/auth.ts`
- `src/auth.config.ts`
- `src/proxy.ts`
- `src/types/next-auth.d.ts`
- `src/types/profile.ts`
- `src/actions/auth.ts`
- `src/actions/profile.ts`
- `src/app/api/auth/[...nextauth]/route.ts`
- `src/app/api/auth/register/route.ts`
- `src/app/api/auth/verify-email/route.ts`
- `src/lib/auth-tokens.ts`
- `src/lib/email-verification.ts`
- `src/lib/password-reset.ts`
- `src/lib/email.ts`
- `src/lib/validations/auth.ts`
- `src/lib/db.ts`
- `src/lib/db/user.ts`
- `src/lib/db/items.ts`
- `src/lib/db/collections.ts`
- `src/lib/db/collection-types.ts`
- `src/app/layout.tsx`
- `src/app/page.tsx`
- `src/app/(auth)/layout.tsx`
- `src/app/(auth)/sign-in/page.tsx`
- `src/app/(auth)/register/page.tsx`
- `src/app/(auth)/forgot-password/page.tsx`
- `src/app/(auth)/reset-password/page.tsx`
- `src/app/(app)/layout.tsx`
- `src/app/(app)/dashboard/page.tsx`
- `src/app/(app)/profile/page.tsx`
- `src/components/auth/CheckEmailNotice.tsx`
- `src/components/auth/ForgotPasswordForm.tsx`
- `src/components/auth/FormAlert.tsx`
- `src/components/auth/FormField.tsx`
- `src/components/auth/GitHubSignInButton.tsx`
- `src/components/auth/PasswordInput.tsx`
- `src/components/auth/RedirectIfSignedIn.tsx`
- `src/components/auth/RegisterForm.tsx`
- `src/components/auth/ResendVerificationButton.tsx`
- `src/components/auth/ResetLinkError.tsx`
- `src/components/auth/ResetPasswordForm.tsx`
- `src/components/auth/SignInForm.tsx`
- `src/components/profile/ChangePasswordDialog.tsx`
- `src/components/profile/DeleteAccountDialog.tsx`
- `src/components/profile/ProfileInfo.tsx`
- `src/components/layout/AppSidebar.tsx`
- `src/components/layout/SidebarUserMenu.tsx`
- `src/components/shared/UserAvatar.tsx`
- `prisma/schema.prisma`
- `prisma/migrations/20261224133734_add_user_session_version/migration.sql`
- `next.config.ts`
- `package.json`
- `.env.example`
