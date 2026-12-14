import { cn } from "@/utils/cn";
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-lg bg-slate-100", className)} />;
}
export function CardSkeleton() {
  return <div className="card p-5 space-y-3"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-1/2" /></div>;
}
export function StatSkeleton() {
  return <div className="card p-5"><Skeleton className="h-3 w-20 mb-3" /><Skeleton className="h-7 w-12 mb-1" /><Skeleton className="h-3 w-24" /></div>;
}
