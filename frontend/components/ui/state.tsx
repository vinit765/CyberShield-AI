import { AlertTriangle, LoaderCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function LoadingState({ message }: { message: string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 py-8 text-sm text-muted-foreground">
        <LoaderCircle className="h-4 w-4 animate-spin" />
        {message}
      </CardContent>
    </Card>
  );
}

export function ErrorState({
  title,
  message,
  actionLabel,
  onRetry,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="border-danger/40">
      <CardContent className="py-8">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-danger" />
          <div className="space-y-2">
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-muted-foreground">{message}</p>
            {onRetry ? (
              <Button variant="secondary" onClick={onRetry}>
                {actionLabel ?? "Retry"}
              </Button>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
