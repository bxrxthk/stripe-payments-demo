export function Spinner({ label, size = 16 }: { label?: string; size?: number }) {
  return <span className="spinner" style={{ width: size, height: size }} role="status" aria-label={label ?? 'Loading'} />
}
