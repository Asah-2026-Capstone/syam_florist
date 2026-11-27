// Kelola akun staf panel admin: khusus Superadmin (requireSuperadmin di admin.routes).
// Superadmin tidak bisa menurunkan peran, menonaktifkan, atau menghapus akunnya sendiri,
// sehingga selalu tersisa minimal satu Superadmin aktif yang bisa mengelola staf.
import type { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import { Prisma } from '@prisma/client'
import type { StaffAccount } from '@shared/api-types'
import { AppError, parse } from '../lib/errors'
import { ok } from '../lib/http'
import { prisma } from '../lib/prisma'
import { createStaffSchema, resetStaffPasswordSchema, updateStaffSchema } from '../validators'

const BCRYPT_ROUNDS = 12
const select = { id: true, email: true, name: true, role: true, isActive: true, createdAt: true, updatedAt: true } as const

type StaffRow = Prisma.UserGetPayload<{ select: typeof select }>

function toStaff(u: StaffRow): StaffAccount {
  return { ...u, createdAt: u.createdAt.toISOString(), updatedAt: u.updatedAt.toISOString() }
}

function idParam(req: Request) {
  return String(req.params.id).slice(0, 40)
}

const emailTaken = () =>
  new AppError('VALIDATION_ERROR', 'Email ini sudah dipakai akun lain.', { email: 'Email ini sudah dipakai akun lain.' })

function assertNotSelf(req: Request, id: string, message: string) {
  if (req.admin!.sub === id) throw new AppError('FORBIDDEN', message)
}

// GET /api/admin/staff
export async function listStaff(_req: Request, res: Response) {
  const users = await prisma.user.findMany({ select, orderBy: [{ role: 'asc' }, { createdAt: 'asc' }] })
  ok(res, users.map(toStaff))
}

// POST /api/admin/staff
export async function createStaff(req: Request, res: Response) {
  const data = parse(createStaffSchema, req.body)
  const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS)
  try {
    const user = await prisma.user.create({ data: { email: data.email, name: data.name, role: data.role, passwordHash }, select })
    ok(res, toStaff(user), 201)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw emailTaken()
    throw error
  }
}

// PATCH /api/admin/staff/:id — ubah nama, peran, atau status aktif
export async function updateStaff(req: Request, res: Response) {
  const id = idParam(req)
  const data = parse(updateStaffSchema, req.body)
  if (data.role !== undefined && data.role !== 'SUPERADMIN') assertNotSelf(req, id, 'Anda tidak bisa menurunkan peran akun Anda sendiri.')
  if (data.isActive === false) assertNotSelf(req, id, 'Anda tidak bisa menonaktifkan akun Anda sendiri.')
  const user = await prisma.user.update({ where: { id }, data, select })
  ok(res, toStaff(user))
}

// PATCH /api/admin/staff/:id/password — atur ulang password staf
export async function resetStaffPassword(req: Request, res: Response) {
  const id = idParam(req)
  const { password } = parse(resetStaffPasswordSchema, req.body)
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
  await prisma.user.update({ where: { id }, data: { passwordHash }, select: { id: true } })
  ok(res, { ok: true })
}

// DELETE /api/admin/staff/:id — riwayat status pesanan tetap utuh (nama petugas disimpan sebagai teks)
export async function deleteStaff(req: Request, res: Response) {
  const id = idParam(req)
  assertNotSelf(req, id, 'Anda tidak bisa menghapus akun Anda sendiri.')
  const { count } = await prisma.user.deleteMany({ where: { id } })
  if (count === 0) throw new AppError('NOT_FOUND', 'Akun staf tidak ditemukan.')
  ok(res, { deleted: true })
}
