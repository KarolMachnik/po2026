"use client";

import { ScrollShadow, Skeleton } from "@heroui/react";
import { MessagesSquare } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSpotted } from "@/lib/api";
import { EmptyState } from "../ui/PanelHeader";

export function SpottedMpkFeed() {
  const { data, isLoading } = useSpotted();
  const seen = useRef<Set<string> | null>(null);
  const [fresh, setFresh] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!data) return;
    if (seen.current === null) {
      seen.current = new Set(data.map((c) => c.id));
      return;
    }
    const added = data.filter((c) => !seen.current!.has(c.id)).map((c) => c.id);
    for (const id of added) seen.current.add(id);
    if (added.length > 0) setFresh(new Set(added));
  }, [data]);

  return (
    <section className="panel flex min-h-0 flex-1 flex-col" aria-label="Spotted: MPK Kraków">
      <header className="flex items-center justify-between px-4 pt-4 pb-2">
        <h2 className="panel-title">
          Spotted: <span className="text-bus">MPK Kraków</span>
        </h2>
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-success">
          <span className="live-dot relative inline-flex size-1.5 rounded-full bg-current" />
          na żywo
        </span>
      </header>
      <ScrollShadow className="min-h-0 flex-1 px-4 pb-3" size={36}>
        {isLoading && !data && (
          <div className="space-y-3 pt-1">
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
            <Skeleton className="h-14 rounded-lg" />
          </div>
        )}
        {data && data.length === 0 && (
          <EmptyState icon={<MessagesSquare className="size-5" />} title="Cisza w sieci">
            Mieszkańcy zaczną komentować, gdy coś się wydarzy.
          </EmptyState>
        )}
        <ul aria-live="polite" className="divide-y divide-separator">
          {data?.map((comment) => (
            <li key={comment.id} className={`py-2.5 ${fresh.has(comment.id) ? "feed-enter" : ""}`}>
              <div className="flex items-baseline gap-2">
                <span className="truncate text-sm font-semibold text-bus">{comment.authorHandle}</span>
                <span className="truncate text-xs text-muted">{comment.districtName}</span>
                <span className="tabular ml-auto shrink-0 text-[11px] text-muted">{comment.timestamp}</span>
              </div>
              <p className="mt-0.5 text-sm leading-snug text-foreground/90">„{comment.message}”</p>
              {comment.pointsDelta !== 0 && (
                <span
                  className={`tabular mt-1 inline-block rounded px-1.5 py-px text-[11px] font-semibold ${
                    comment.pointsDelta > 0 ? "bg-success/15 text-success" : "bg-danger/15 text-danger"
                  }`}
                >
                  {comment.pointsDelta > 0 ? "+" : "−"}
                  {Math.abs(comment.pointsDelta)} pkt
                </span>
              )}
            </li>
          ))}
        </ul>
      </ScrollShadow>
    </section>
  );
}
