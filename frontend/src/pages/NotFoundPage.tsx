import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="container narrow center-page">
      <h1 className="title-md">Page not found</h1>
      <p className="muted">That page doesn't exist, but the shop does.</p>
      <Link to="/" className="btn btn-primary">
        Go to the shop
      </Link>
    </div>
  )
}
