import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MessageCircle } from "lucide-react";

export function DiscordSignInButton({
  onClick,
  disabled,
  className,
}: {
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "h-11 w-full rounded-full text-[14px] font-medium leading-5 transition-all hover:-translate-y-0.5 hover:opacity-95 hover:shadow-md",
        className,
      )}
      style={{
        backgroundColor: "#5865F2",
        borderColor: "#5865F2",
        color: "#FFFFFF",
        gap: 10,
        paddingLeft: 12,
        paddingRight: 12,
      }}
    >
      <MessageCircle className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
      Войти через Discord
    </Button>
  );
}
