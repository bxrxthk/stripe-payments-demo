import { Link } from 'react-router-dom'
import { InfoIcon } from '../components/Icons'
import { ResultCard } from './SuccessPage'

export function NotFoundPage() {
  return (
    <ResultCard tone="neutral" icon={<InfoIcon />} title="Page not found" text="That page doesn't exist.">
      <Link to="/" className="button button-primary">
        Go to store
      </Link>
    </ResultCard>
  )
}
