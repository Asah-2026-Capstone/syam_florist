// Kelola akun staf panel admin: khusus Superadmin.
// Superadmin tidak bisa menurunkan peran, menonaktifkan, atau menghapus akunnya sendiri (dijaga juga di server).
import * as React from 'react'
import { Link } from 'react-router-dom'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { KeyRound, Lock, Mail, Pencil, ShieldAlert, ShieldCheck, Trash2, User, UserPlus, Users } from 'lucide-react'
import { Field } from '@/components/shared/field'
import { SelectField } from '@/components/shared/select-field'
import { EmptyState, ErrorState } from '@/components/shared/states'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useSession, useStaff, useStaffMutations } from '@/hooks/queries'
import type { StaffAccount } from '@/lib/api/admin'
import { ApiError, errorMessage } from '@/lib/api/errors'
import { formatDateTime } from '@/lib/format'
import { ROLE_LABEL } from '@/lib/labels'
import { ROLES } from '@/lib/types'
import { cn } from '@/lib/utils'
import {
  staffCreateSchema,
  staffEditSchema,
  staffPasswordSchema,
  type StaffCreateValues,
  type StaffEditValues,
} from '@/lib/validation'

const ROLE_OPTIONS = ROLES.map((r) => ({
  value: r,
  label: r === 'SUPERADMIN' ? `${ROLE_LABEL[r]}: semua akses + kelola staf` : `${ROLE_LABEL[r]}: pesanan, produk, ulasan, laporan`,
}))

/** Pasang pesan error per kolom dari server (misalnya email sudah dipakai) ke form */
function applyServerErrors<T extends Record<string, unknown>>(error: unknown, setError: (name: keyof T & string, e: { message: string }) => void) {
  if (error instanceof ApiError && error.fields) {
    for (const [name, message] of Object.entries(error.fields)) setError(name as keyof T & string, { message })
    return true
  }
  return false
}

function CreateStaffDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { create } = useStaffMutations()
  const form = useForm<StaffCreateValues>({
    resolver: zodResolver(staffCreateSchema),
    mode: 'onTouched',
    defaultValues: { name: '', email: '', password: '', role: 'ADMIN' },
  })
  const errors = form.formState.errors
  React.useEffect(() => {
    if (open) form.reset()
  }, [open, form])

  const onSubmit = (values: StaffCreateValues) =>
    create.mutate(values, {
      onSuccess: (staff) => {
        toast.success(`Akun ${staff.name} dibuat`, { description: `Bagikan email dan password ini kepada ${staff.name} secara langsung.` })
        onClose()
      },
      onError: (e) => {
        if (!applyServerErrors<StaffCreateValues>(e, form.setError)) toast.error('Akun gagal dibuat', { description: errorMessage(e) })
      },
    })

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tambah Akun Staf</DialogTitle>
          <DialogDescription>Staf masuk lewat halaman login admin dengan email dan password di bawah.</DialogDescription>
        </DialogHeader>
        <form id="create-staff" onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Field id="staff-name" label="Nama" required error={errors.name?.message}>
            <Input {...form.register('name')} autoComplete="off" icon={<User aria-hidden="true" />} placeholder="Rina Kasir" />
          </Field>
          <Field id="staff-email" label="Email" required error={errors.email?.message}>
            <Input {...form.register('email')} type="email" inputMode="email" autoComplete="off" icon={<Mail aria-hidden="true" />} placeholder="rina@syamflorist.id" />
          </Field>
          <Field id="staff-password" label="Password awal" required hint="Minimal 8 karakter." error={errors.password?.message}>
            <Input {...form.register('password')} type="text" autoComplete="new-password" icon={<Lock aria-hidden="true" />} />
          </Field>
          <Field id="staff-role" label="Peran" required error={errors.role?.message}>
            {(p) => (
              <Controller
                control={form.control}
                name="role"
                render={({ field }) => <SelectField {...p} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} options={ROLE_OPTIONS} />}
              />
            )}
          </Field>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="create-staff" loading={create.isPending} loadingText="Menyimpan...">
            <UserPlus aria-hidden="true" />
            Buat Akun
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function EditStaffDialog({ staff, isSelf, onClose }: { staff: StaffAccount | null; isSelf: boolean; onClose: () => void }) {
  const { update } = useStaffMutations()
  const form = useForm<StaffEditValues>({ resolver: zodResolver(staffEditSchema), mode: 'onTouched' })
  const errors = form.formState.errors
  React.useEffect(() => {
    if (staff) form.reset({ name: staff.name, role: staff.role })
  }, [staff, form])

  const onSubmit = (values: StaffEditValues) =>
    staff &&
    update.mutate(
      { id: staff.id, ...values },
      {
        onSuccess: () => {
          toast.success('Data akun disimpan')
          onClose()
        },
        onError: (e) => {
          if (!applyServerErrors<StaffEditValues>(e, form.setError)) toast.error('Data akun gagal disimpan', { description: errorMessage(e) })
        },
      },
    )

  return (
    <Dialog open={!!staff} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ubah Akun {staff?.name}</DialogTitle>
          <DialogDescription>{staff?.email}</DialogDescription>
        </DialogHeader>
        <form id="edit-staff" onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          <Field id="edit-name" label="Nama" required error={errors.name?.message}>
            <Input {...form.register('name')} autoComplete="off" icon={<User aria-hidden="true" />} />
          </Field>
          <Field
            id="edit-role"
            label="Peran"
            required
            hint={isSelf ? 'Peran akun Anda sendiri tidak bisa diturunkan agar selalu ada Superadmin.' : undefined}
            error={errors.role?.message}
          >
            {(p) => (
              <Controller
                control={form.control}
                name="role"
                render={({ field }) => (
                  <SelectField {...p} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} options={ROLE_OPTIONS} disabled={isSelf} />
                )}
              />
            )}
          </Field>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="edit-staff" loading={update.isPending} loadingText="Menyimpan...">
            Simpan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ResetPasswordDialog({ staff, onClose }: { staff: StaffAccount | null; onClose: () => void }) {
  const { resetPassword } = useStaffMutations()
  const form = useForm<{ password: string }>({ resolver: zodResolver(staffPasswordSchema), mode: 'onTouched', defaultValues: { password: '' } })
  const errors = form.formState.errors
  React.useEffect(() => {
    if (staff) form.reset({ password: '' })
  }, [staff, form])

  const onSubmit = ({ password }: { password: string }) =>
    staff &&
    resetPassword.mutate(
      { id: staff.id, password },
      {
        onSuccess: () => {
          toast.success(`Password ${staff.name} diganti`, { description: 'Password lama tidak berlaku lagi.' })
          onClose()
        },
        onError: (e) => toast.error('Password gagal diganti', { description: errorMessage(e) }),
      },
    )

  return (
    <Dialog open={!!staff} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Atur Ulang Password</DialogTitle>
          <DialogDescription>
            Password baru untuk {staff?.name} ({staff?.email}). Sampaikan kepada yang bersangkutan secara langsung.
          </DialogDescription>
        </DialogHeader>
        <form id="reset-password" onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <Field id="new-password" label="Password baru" required hint="Minimal 8 karakter." error={errors.password?.message}>
            <Input {...form.register('password')} type="text" autoComplete="new-password" icon={<Lock aria-hidden="true" />} />
          </Field>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="reset-password" loading={resetPassword.isPending} loadingText="Menyimpan...">
            <KeyRound aria-hidden="true" />
            Ganti Password
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ActiveSwitch({ staff, isSelf }: { staff: StaffAccount; isSelf: boolean }) {
  const { update } = useStaffMutations()
  const [optimistic, setOptimistic] = React.useState<boolean | null>(null)
  const checked = optimistic ?? staff.isActive
  const onChange = (value: boolean) => {
    setOptimistic(value)
    update.mutate(
      { id: staff.id, isActive: value },
      {
        onSuccess: () => toast.success(value ? `${staff.name} bisa masuk kembali` : `${staff.name} dinonaktifkan`, value ? undefined : { description: 'Sesi yang sedang berjalan langsung berakhir.' }),
        onError: (e) => toast.error('Status akun gagal diubah', { description: errorMessage(e) }),
        onSettled: () => setOptimistic(null),
      },
    )
  }
  return (
    <label className="flex items-center gap-2" title={isSelf ? 'Akun Anda sendiri tidak bisa dinonaktifkan' : undefined}>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        disabled={isSelf || (update.isPending && update.variables?.id === staff.id)}
        aria-label={`Akun ${staff.name} aktif`}
      />
      <span className={cn('text-label-md', checked ? 'text-available' : 'text-on-surface-variant')}>{checked ? 'Aktif' : 'Nonaktif'}</span>
    </label>
  )
}

function Forbidden() {
  return (
    <EmptyState
      icon={<ShieldAlert aria-hidden="true" />}
      title="Halaman khusus Superadmin"
      description="Hanya Superadmin yang bisa mengelola akun staf. Hubungi pemilik toko bila Anda memerlukan akses ini."
      action={
        <Button asChild variant="outline">
          <Link to="/admin/dashboard">Kembali ke Dashboard</Link>
        </Button>
      }
    />
  )
}

export default function Staf() {
  const session = useSession()
  const isSuperadmin = session.data?.role === 'SUPERADMIN'
  if (!isSuperadmin) return <Forbidden />
  return <StaffManager selfId={session.data!.id} />
}

function StaffManager({ selfId }: { selfId: string }) {
  const query = useStaff()
  const { remove } = useStaffMutations()
  const [creating, setCreating] = React.useState(false)
  const [editing, setEditing] = React.useState<StaffAccount | null>(null)
  const [resetting, setResetting] = React.useState<StaffAccount | null>(null)
  const [toDelete, setToDelete] = React.useState<StaffAccount | null>(null)
  const inactive = (query.data ?? []).filter((s) => !s.isActive).length

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-headline-md">Kelola Staf</h1>
          <p className="max-w-2xl text-body-md text-on-surface-variant">
            Admin bisa mengelola pesanan, produk, ulasan, dan laporan. Superadmin memiliki akses yang sama ditambah halaman ini. Akun yang
            dinonaktifkan tidak bisa masuk dan sesinya langsung berakhir.
          </p>
        </div>
        <Button onClick={() => setCreating(true)} className="shrink-0">
          <UserPlus aria-hidden="true" />
          Tambah Staf
        </Button>
      </div>

      {query.isPending ? (
        <div className="flex flex-col gap-3" aria-busy="true" aria-label="Memuat akun staf">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-2xl" />
          ))}
        </div>
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} retrying={query.isFetching} title="Akun staf belum bisa dimuat" />
      ) : query.data.length === 0 ? (
        <EmptyState icon={<Users aria-hidden="true" />} title="Belum ada akun staf" description="Tambahkan akun untuk karyawan yang membantu mengelola toko." />
      ) : (
        <>
          <p className="text-body-sm text-on-surface-variant" aria-live="polite">
            {query.data.length} akun{inactive > 0 && `, ${inactive} nonaktif`}
          </p>
          <ul className="flex flex-col gap-3">
            {query.data.map((s) => {
              const isSelf = s.id === selfId
              return (
                <li
                  key={s.id}
                  className={cn(
                    'flex flex-col gap-3 rounded-2xl border bg-surface-container-lowest p-4 shadow-card md:flex-row md:items-center md:gap-6 md:p-5',
                    s.isActive ? 'border-outline-variant' : 'border-outline-variant opacity-75',
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-full',
                        s.role === 'SUPERADMIN' ? 'bg-primary text-on-primary' : 'bg-surface-container-high text-on-surface',
                      )}
                    >
                      {s.role === 'SUPERADMIN' ? <ShieldCheck className="size-5" aria-hidden="true" /> : <User className="size-5" aria-hidden="true" />}
                    </span>
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-title-md">{s.name}</span>
                        <Badge variant={s.role === 'SUPERADMIN' ? 'accent' : 'neutral'}>{ROLE_LABEL[s.role]}</Badge>
                        {isSelf && <Badge variant="outline">Akun Anda</Badge>}
                      </div>
                      <p className="truncate text-body-md text-on-surface-variant">{s.email}</p>
                      <p className="text-body-sm text-on-surface-variant">Dibuat {formatDateTime(s.createdAt)}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 md:justify-end">
                    <ActiveSwitch staff={s} isSelf={isSelf} />
                    <div className="flex flex-wrap gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setEditing(s)}>
                        <Pencil aria-hidden="true" />
                        Ubah
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setResetting(s)}>
                        <KeyRound aria-hidden="true" />
                        Password
                      </Button>
                      {!isSelf && (
                        <Button variant="ghost" size="sm" className="text-error hover:bg-error-container" onClick={() => setToDelete(s)}>
                          <Trash2 aria-hidden="true" />
                          Hapus
                        </Button>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <CreateStaffDialog open={creating} onClose={() => setCreating(false)} />
      <EditStaffDialog staff={editing} isSelf={editing?.id === selfId} onClose={() => setEditing(null)} />
      <ResetPasswordDialog staff={resetting} onClose={() => setResetting(null)} />

      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hapus akun {toDelete?.name}?</DialogTitle>
            <DialogDescription>
              Akun dihapus permanen dan sesinya langsung berakhir. Riwayat pesanan yang pernah ditangani tetap tersimpan. Untuk sekadar
              mencabut akses sementara, matikan sakelar Aktif.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>
              Batal
            </Button>
            <Button
              variant="danger"
              loading={remove.isPending}
              loadingText="Menghapus..."
              onClick={() =>
                toDelete &&
                remove.mutate(toDelete.id, {
                  onSuccess: () => {
                    toast.success(`Akun ${toDelete.name} dihapus`)
                    setToDelete(null)
                  },
                  onError: (e) => toast.error('Akun gagal dihapus', { description: errorMessage(e) }),
                })
              }
            >
              Hapus Akun
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
