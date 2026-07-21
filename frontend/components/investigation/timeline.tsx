import { formatDate } from "@/utils/format";

export function InvestigationTimeline({ events }: { events: Array<{ time: string; event: string }> }) {
  return (
    <div className="space-y-4">
      {events.map((entry, index) => (
        <div key={`${entry.time}-${index}`} className="flex gap-4">
          <div className="mt-1 h-3 w-3 rounded-full bg-accent" />
          <div>
            <p className="text-sm font-medium">{entry.event}</p>
            <p className="text-xs text-muted-foreground">{formatDate(entry.time)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
