import { MailCheck } from "lucide-react";

import { FormAlert } from "@/components/auth/FormAlert";
import { ResendVerificationButton } from "@/components/auth/ResendVerificationButton";

interface CheckEmailNoticeProps {
  email: string;
  emailSent: boolean;
}

export function CheckEmailNotice({ email, emailSent }: CheckEmailNoticeProps) {
  return (
    <div className="grid gap-4 text-center">
      <MailCheck className="mx-auto size-10 text-muted-foreground" aria-hidden />
      <div className="grid gap-1">
        <h2 className="font-medium">Check your email</h2>
        <p className="text-sm text-muted-foreground">
          {emailSent ? "We sent a verification link to " : "Your account was created for "}
          <span className="font-medium text-foreground">{email}</span>.
          {emailSent && " Click it to finish creating your account."}
        </p>
      </div>
      {!emailSent && (
        <FormAlert message="We couldn't send the verification email. Use the button below to try again." />
      )}
      <ResendVerificationButton email={email} />
    </div>
  );
}
