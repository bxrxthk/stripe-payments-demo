import { Link } from 'react-router-dom'
import { ArrowLeftIcon } from '../components/Icons'
import { ResultCard } from './SuccessPage'

export function CancelPage() {
  return (
    <ResultCard
      tone="neutral"
      icon={<ArrowLeftIcon />}
      title="Checkout canceled"
      text="No payment was taken. Your bag is saved, so you can pick up where you left off."
    >
      <Link to="/" className="button button-primary">
        Back to your bag
      </Link>
    </ResultCard>
  )
}
