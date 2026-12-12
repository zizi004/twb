import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { SelectField, TextField } from '@/components/ui/input'
import { usePageTitle } from '@/hooks/use-page-title'
import { centsFromAmount, formatRecordedAmount } from '@/services/studio-rules'
import { loadEarnings, loadPeople, recordEarning, type EarningRow, type ProfileOption } from '@/services/studio'
import { StudioGate } from '@/features/studio/studio-gate'

const earningSchema = z.object({
  userId: z.string().uuid('Choose a person.'),
  periodLabel: z.string().trim().min(1, 'Enter a period.').max(40, 'Use 40 characters or fewer.'),
  amount: z.string().trim().min(1, 'Enter an amount.'),
  currency: z.enum(['USD', 'NGN', 'EUR', 'GBP']),
  note: z.string().trim().max(200, 'Use 200 characters or fewer.'),
})

export function EarningsPage() {
  usePageTitle('Earnings')
  return (
    <StudioGate title="Earnings">
      {(account) => <EarningsBody userId={account.userId} admin={account.role === 'admin'} />}
    </StudioGate>
  )
}

function EarningsBody({ userId, admin }: { userId: string; admin: boolean }) {
  const [rows, setRows] = useState<EarningRow[] | null>(null)
  const [people, setPeople] = useState<ProfileOption[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(earningSchema),
    defaultValues: { userId: '', periodLabel: '', amount: '', currency: 'USD' as const, note: '' },
  })

  function reload() {
    void loadEarnings(userId, admin).then(setRows)
  }

  useEffect(() => {
    let closed = false
    void loadEarnings(userId, admin).then((next) => {
      if (!closed) setRows(next)
    })
    if (admin) {
      void loadPeople().then((next) => {
        if (!closed) setPeople(next)
      })
    }
    return () => {
      closed = true
    }
  }, [userId, admin])

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Recorded earnings</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        These are amounts an admin has written down. TWB Sound does not send payouts.
      </p>
      <Link to="/studio" className="mt-3 inline-flex text-sm font-semibold text-brass">Back to Studio</Link>

      {admin ? (
        <form
          className="mt-8 flex max-w-md flex-col gap-4"
          noValidate
          onSubmit={handleSubmit(async (values) => {
            setError(null)
            setNotice(null)
            const amount = Number(values.amount)
            const cents = centsFromAmount(amount)
            if (cents == null) {
              setError('Enter an amount from 0 to 1,000,000.')
              return
            }
            const result = await recordEarning({
              userId: values.userId,
              periodLabel: values.periodLabel,
              amountCents: cents,
              currency: values.currency,
              note: values.note,
            })
            if (!result.ok) setError(result.message)
            else {
              reset()
              setNotice('Amount recorded. It was not paid out.')
              reload()
            }
          })}
        >
          <h2 className="text-lg font-semibold">Record an amount</h2>
          <SelectField id="earning-person" label="Person" {...register('userId')}>
            <option value="">Choose</option>
            {people.map((person) => (
              <option key={person.id} value={person.id}>{person.displayName} · {person.role}</option>
            ))}
          </SelectField>
          {errors.userId?.message ? <p className="text-sm text-danger">{errors.userId.message}</p> : null}
          <TextField id="earning-period" label="Period" maxLength={40} {...register('periodLabel')} error={errors.periodLabel?.message} />
          <TextField id="earning-amount" label="Amount" inputMode="decimal" {...register('amount')} error={errors.amount?.message} />
          <SelectField id="earning-currency" label="Currency" {...register('currency')}>
            <option value="USD">USD</option>
            <option value="NGN">NGN</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </SelectField>
          <TextField id="earning-note" label="Note" maxLength={200} {...register('note')} error={errors.note?.message} />
          {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
          {notice ? <p role="status" className="text-sm text-muted">{notice}</p> : null}
          <Button type="submit" className="self-start" disabled={isSubmitting}>Record amount</Button>
        </form>
      ) : null}

      <section className="mt-8">
        <h2 className="text-lg font-semibold">Amounts on record</h2>
        {rows === null ? <p className="mt-3 text-sm text-muted">Loading amounts.</p> : null}
        {rows && rows.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No amounts have been recorded.</p>
        ) : null}
        {rows && rows.length > 0 ? (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {rows.map((row) => (
              <li key={row.id} className="px-4 py-3">
                <p className="font-semibold">{formatRecordedAmount(row.amountCents, row.currency)}</p>
                <p className="text-sm text-muted">
                  {row.periodLabel}
                  {admin && row.displayName ? ` · ${row.displayName}` : ''}
                </p>
                {row.note ? <p className="text-sm text-muted">{row.note}</p> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  )
}
