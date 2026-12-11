export function LoadingState({ label = 'Loading' }: { label?: string }) {
  return (
    <p role="status" className="flex items-center gap-3 text-sm text-muted">
      <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-lavender-deep border-t-primary" />
      {label}
    </p>
  )
}
