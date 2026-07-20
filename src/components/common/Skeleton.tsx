interface SkeletonProps {
  className?: string
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      className={`bg-gradient-to-r from-gray-100 via-gray-50 to-gray-100 bg-[length:200%_100%] animate-shimmer rounded-lg ${className}`}
    />
  )
}

export function ChartSkeleton() {
  return (
    <div className="bg-white rounded-2xl shadow-card p-6 border border-gray-100">
      <Skeleton className="h-5 w-32 mb-6" />
      <Skeleton className="h-48 w-full" />
    </div>
  )
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl shadow-card p-5 border border-gray-100 space-y-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-3 w-full" />
      <Skeleton className="h-3 w-3/4" />
    </div>
  )
}
