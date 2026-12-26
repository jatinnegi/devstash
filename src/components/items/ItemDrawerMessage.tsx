import { SheetDescription, SheetTitle } from "@/components/ui/sheet";

interface ItemDrawerMessageProps {
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function ItemDrawerMessage({ title, description, action }: ItemDrawerMessageProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <div className="flex flex-col gap-1">
        <SheetTitle>{title}</SheetTitle>
        <SheetDescription>{description}</SheetDescription>
      </div>
      {action}
    </div>
  );
}
