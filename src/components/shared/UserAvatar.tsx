import { User } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface UserAvatarProps {
  name: string | null;
  image: string | null;
  className?: string;
}

// "Jatin Negi" → "JN", "cher" → "C".
function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

// Shows the user's image (e.g. from GitHub) and falls back to their initials.
export function UserAvatar({ name, image, className }: UserAvatarProps) {
  const initials = name ? getInitials(name) : "";

  return (
    <Avatar className={className}>
      {image && <AvatarImage src={image} alt={name ?? "User avatar"} />}
      <AvatarFallback>{initials || <User className="size-4" />}</AvatarFallback>
    </Avatar>
  );
}
