import { LockIcon, ShieldIcon } from './Icons'

export function TrustRow() {
  return (
    <div className="trust-row">
      <span>
        <LockIcon width={14} height={14} /> 256-bit TLS encryption
      </span>
      <span>
        <ShieldIcon width={14} height={14} /> PCI DSS compliant processing
      </span>
      <span>Payments processed by Stripe</span>
    </div>
  )
}
