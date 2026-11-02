import type { Request, Response } from 'express'
import { parse } from '../lib/errors'
import { ok } from '../lib/http'
import { reportCsv, reportSummary } from '../services/report.service'
import { reportQuerySchema } from '../validators'

// GET /api/admin/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD&granularity=day|month
export async function summary(req: Request, res: Response) {
  const q = parse(reportQuerySchema, req.query)
  ok(res, await reportSummary(q.from, q.to, q.granularity))
}

// GET /api/admin/reports/export — CSV
export async function exportCsv(req: Request, res: Response) {
  const q = parse(reportQuerySchema, req.query)
  const csv = await reportCsv(q.from, q.to)
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', `attachment; filename="laporan-syam-florist-${q.from}-sd-${q.to}.csv"`)
  // BOM agar Excel membaca karakter dengan benar
  res.send('﻿' + csv)
}
