import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const styles = {
  LOW: "bg-success/10 text-success",
  MEDIUM: "bg-warning/10 text-warning",
  HIGH: "bg-danger/10 text-danger",
};

export function RiskBadge({ level }: { level: "LOW" | "MEDIUM" | "HIGH" | string }) {
  return <Badge className={cn(styles[level as keyof typeof styles] ?? "bg-surface text-foreground")}>{level}</Badge>;
}

