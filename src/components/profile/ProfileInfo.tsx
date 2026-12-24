import { UserAvatar } from "@/components/shared/UserAvatar";
import { Card } from "@/components/ui/card";
import type { ProfileUser } from "@/types/profile";

interface ProfileInfoProps {
  user: ProfileUser;
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function ProfileInfo({ user }: ProfileInfoProps) {
  // Fall back to the email so accounts without a name still get initials.
  const avatarName = user.name ?? user.email;

  return (
    <Card className="flex-row items-center gap-4 px-5">
      <UserAvatar name={avatarName} image={user.image} className="size-16 text-lg" />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="truncate text-lg font-semibold">{user.name ?? "No name"}</p>
        {user.email && <p className="truncate text-muted-foreground">{user.email}</p>}
        <p className="text-xs text-muted-foreground">
          Member since{" "}
          <time dateTime={user.createdAt}>{DATE_FORMAT.format(new Date(user.createdAt))}</time>
        </p>
      </div>
    </Card>
  );
}
