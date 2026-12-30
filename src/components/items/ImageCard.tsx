import { FavoriteItemButton } from "@/components/items/FavoriteItemButton";
import { getItemFileUrl } from "@/components/items/item-file-url";
import { ImagePreview } from "@/components/items/ImagePreview";
import { ItemCardLink } from "@/components/items/ItemCardLink";
import { ItemCardText } from "@/components/items/ItemCardText";
import { Card } from "@/components/ui/card";
import type { DashboardItem } from "@/types/dashboard";

interface ImageCardProps {
  item: DashboardItem;
}

export function ImageCard({ item }: ImageCardProps) {
  return (
    <div className="relative grid grid-cols-1">
      <ItemCardLink item={item}>
        <Card className="h-full gap-0 py-0 transition-colors group-hover:bg-accent/40 group-focus-visible:ring-2 group-focus-visible:ring-ring">
          <ImagePreview
            src={getItemFileUrl(item.id)}
            // The title below already names the image.
            alt=""
            className="aspect-video h-auto rounded-none border-0"
            imageClassName="object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <div className="flex items-start gap-4 p-4">
            <ItemCardText item={item} />
          </div>
        </Card>
      </ItemCardLink>
      {/* Next to the card's link, not inside it, as in `ItemCard`. On the image, so it needs its own
          background. */}
      <FavoriteItemButton
        item={item}
        className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm hover:bg-background dark:hover:bg-background"
      />
    </div>
  );
}
