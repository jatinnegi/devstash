import * as z from "zod";

// bcrypt only uses the first 72 bytes of a password.
const PASSWORD_MAX_LENGTH = 72;
const PASSWORD_MIN_LENGTH = 8;

const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: "Enter a valid email address" }));

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, {
    error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
  })
  .max(PASSWORD_MAX_LENGTH, {
    error: `Password must be at most ${PASSWORD_MAX_LENGTH} characters`,
  });

const passwordsMatch = {
  check: (data: { password: string; confirmPassword: string }) =>
    data.password === data.confirmPassword,
  params: { error: "Passwords do not match", path: ["confirmPassword"] },
};

// Emailed link tokens are 32 random bytes, base64url-encoded (43 characters).
const linkToken = z
  .string()
  .length(43)
  .regex(/^[A-Za-z0-9_-]+$/);

export const signInSchema = z.object({
  email,
  password: z.string().min(1, { error: "Password is required" }),
});

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Name is required" })
      .max(100, { error: "Name must be at most 100 characters" }),
    email,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch.check, passwordsMatch.params);

export type RegisterInput = z.infer<typeof registerSchema>;

export const verifyEmailTokenSchema = linkToken;

export const resendVerificationSchema = z.object({ email });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordTokenSchema = linkToken;

export const newPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine(passwordsMatch.check, passwordsMatch.params);

export const resetPasswordSchema = z
  .object({ token: linkToken, password: newPassword, confirmPassword: z.string() })
  .refine(passwordsMatch.check, passwordsMatch.params);

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, { error: "Current password is required" }),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(passwordsMatch.check, passwordsMatch.params);

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
