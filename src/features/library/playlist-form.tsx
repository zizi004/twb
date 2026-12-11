import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { TextAreaField, TextField } from '@/components/ui/input'
import { createPlaylist } from '@/services/library-store'

const playlistSchema = z.object({
  name: z.string().trim().min(1, 'Give the playlist a name.').max(80, 'Use 80 characters or fewer.'),
  description: z.string().trim().max(200, 'Use 200 characters or fewer.'),
})

type PlaylistInput = z.infer<typeof playlistSchema>

export function PlaylistForm({
  submitLabel = 'Create playlist',
  onCreated,
}: {
  submitLabel?: string
  onCreated?: (playlistId: string) => void
}) {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<PlaylistInput>({
    resolver: zodResolver(playlistSchema),
    defaultValues: { name: '', description: '' },
  })

  return (
    <form
      className="flex flex-col gap-4"
      noValidate
      onSubmit={handleSubmit((values) => {
        const id = createPlaylist(values.name, values.description)
        reset()
        onCreated?.(id)
      })}
    >
      <TextField
        {...register('name')}
        id="playlist-name"
        label="Playlist name"
        maxLength={80}
        error={errors.name?.message}
      />
      <TextAreaField
        {...register('description')}
        id="playlist-description"
        label="Description"
        maxLength={200}
        error={errors.description?.message}
      />
      <p className="text-sm text-muted">This playlist stays on this device until accounts are connected.</p>
      <Button type="submit" className="self-start">{submitLabel}</Button>
    </form>
  )
}
