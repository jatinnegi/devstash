import { FolderHeart, Folders, Layers, type LucideIcon, Star } from "lucide-react";

import { Card } from "@/components/ui/card";
import type { DashboardStats } from "@/types/dashboard";

interface StatsCardsProps {
  stats: DashboardStats;
}

interface StatConfig {
  key: keyof DashboardStats;
  label: string;
  icon: LucideIcon;
}

const STATS: StatConfig[] = [
  { key: "items", label: "Items", icon: Layers },
  { key: "collections", label: "Collections", icon: Folders },
  { key: "favoriteItems", label: "Favorite items", icon: Star },
  { key: "favoriteCollections", label: "Favorite collections", icon: FolderHeart },
];

export function StatsCards({ stats }: StatsCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {STATS.map(({ key, label, icon: Icon }) => (
        <Card key={key} className="gap-2 px-4">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-sm">{label}</span>
            <Icon className="size-4" />
          </div>
          <p className="text-2xl font-semibold tabular-nums">{stats[key]}</p>
        </Card>
      ))}
    </div>
  );
}
