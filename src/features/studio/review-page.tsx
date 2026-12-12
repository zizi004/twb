import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/hooks/use-page-title'
import { decideAudio, decideRole, loadReviewQueue, type ReviewRow, type RoleRequestRow } from '@/services/studio'
import { StudioGate } from '@/features/studio/studio-gate'

export function ReviewPage() {
  usePageTitle('Review')
  return (
    <StudioGate title="Review">
      {(account) => account.role === 'admin'
        ? <ReviewBody userId={account.userId} />
        : (
          <div className="mx-auto max-w-xl">
            <h1 className="text-3xl font-semibold tracking-tight">Review</h1>
            <p className="mt-3 text-sm leading-6 text-muted">Only an admin can open the review queue.</p>
            <Link to="/studio" className="mt-6 inline-flex font-semibold text-brass">Back to Studio</Link>
          </div>
        )}
    </StudioGate>
  )
}

function ReviewBody({ userId }: { userId: string }) {
  const [requests, setRequests] = useState<RoleRequestRow[] | null>(null)
  const [reviews, setReviews] = useState<ReviewRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  function reload() {
    void loadReviewQueue().then((queue) => {
      setRequests(queue.requests)
      setReviews(queue.reviews)
    })
  }

  useEffect(() => {
    reload()
  }, [])

  async function run(key: string, action: () => Promise<{ ok: true } | { ok: false; message: string }>) {
    setBusy(key)
    setError(null)
    const result = await action()
    setBusy(null)
    if (!result.ok) setError(result.message)
    else reload()
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Review</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Approve a role or a draft. Approving audio publishes it. Rejecting it leaves the draft unpublished.
      </p>
      <Link to="/studio" className="mt-3 inline-flex text-sm font-semibold text-brass">Back to Studio</Link>
      {error ? <p role="alert" className="mt-4 text-sm text-danger">{error}</p> : null}

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Role requests</h2>
        {requests === null ? <p className="mt-3 text-sm text-muted">Loading requests.</p> : null}
        {requests && requests.length === 0 ? <p className="mt-3 text-sm text-muted">No role requests are waiting.</p> : null}
        {requests && requests.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-3">
            {requests.map((request) => (
              <li key={request.id} className="rounded-2xl border border-line bg-surface p-4">
                <p className="font-semibold">{request.displayName}</p>
                <p className="text-sm text-muted">Asks for {request.requestedRole === 'church' ? 'a church role' : 'a creator role'}.</p>
                {request.note ? <p className="mt-1 text-sm">{request.note}</p> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={busy === `role-${request.id}`}
                    onClick={() => void run(`role-${request.id}`, () => decideRole(request.id, request.userId, request.requestedRole, true))}
                  >
                    Approve role
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy === `role-${request.id}`}
                    onClick={() => void run(`role-${request.id}`, () => decideRole(request.id, request.userId, request.requestedRole, false))}
                  >
                    Reject
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Audio waiting for review</h2>
        {reviews === null ? <p className="mt-3 text-sm text-muted">Loading audio.</p> : null}
        {reviews && reviews.length === 0 ? <p className="mt-3 text-sm text-muted">No drafts are waiting.</p> : null}
        {reviews && reviews.length > 0 ? (
          <ul className="mt-3 flex flex-col gap-3">
            {reviews.map((review) => (
              <li key={review.id} className="rounded-2xl border border-line bg-surface p-4">
                <p className="font-semibold">{review.title}</p>
                <p className="text-sm capitalize text-muted">{review.kind}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    disabled={busy === `audio-${review.id}`}
                    onClick={() => void run(`audio-${review.id}`, () => decideAudio(review.id, review.audioId, userId, true))}
                  >
                    Publish
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={busy === `audio-${review.id}`}
                    onClick={() => void run(`audio-${review.id}`, () => decideAudio(review.id, review.audioId, userId, false))}
                  >
                    Keep unpublished
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  )
}
