import fs from 'fs'
import path from 'path'
import { prisma } from '@/lib/prisma'
import type { ReportSlip } from '@/types/report-slip.types'
import {
  createCommissionInvoice,
  getNextInvoiceReference,
  CommissionInvoice,
} from './commission-invoice.service'

export interface StudentCommissionPayout {
  recordId: string // Unique student report record ID
  studentId?: string | null // e.g. AIMT00196
  studentName?: string
  agentName?: string
  commissionPaid: number // Amount paid so far to the agent
  paymentDate?: string
  paymentMethod?: 'Cash' | 'Bank'
  bankTransactionId?: string
  reference?: string
  invoiceReference?: string
  abn?: string
  bsb?: string
  accountNumber?: string
  slips?: ReportSlip[]
  notes?: string
  updatedAt: string
}

export interface AgencyPayoutLog {
  id: string
  agentName: string
  amountPaid: number
  paymentDate: string
  paymentMethod?: 'Cash' | 'Bank'
  bankTransactionId?: string
  reference?: string
  invoiceReference?: string
  abn?: string
  bsb?: string
  accountNumber?: string
  slips?: ReportSlip[]
  notes?: string
  allocatedStudentCount: number
  createdAt: string
}

const PAYOUTS_FILE = path.join(
  process.cwd(),
  'data',
  'aimt_student_commission_payouts.json'
)

const AGENCY_LOGS_FILE = path.join(
  process.cwd(),
  'data',
  'aimt_agency_payout_logs.json'
)

let payoutTablesEnsured = false

async function ensurePayoutTables(): Promise<void> {
  if (payoutTablesEnsured) return
  try {
    await prisma.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS aimt_student_commission_payouts (
        record_id VARCHAR(255) NOT NULL PRIMARY KEY,
        student_id VARCHAR(100) NULL,
        student_name VARCHAR(255) NULL,
        agent_name VARCHAR(255) NULL,
        commission_paid DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
        payment_date VARCHAR(100) NULL,
        payment_method VARCHAR(50) NULL,
        bank_transaction_id VARCHAR(255) NULL,
        reference VARCHAR(255) NULL,
        invoice_reference VARCHAR(100) NULL,
        abn VARCHAR(100) NULL,
        bsb VARCHAR(100) NULL,
        account_number VARCHAR(100) NULL,
        slips LONGTEXT NULL,
        notes TEXT NULL,
        updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    )
    await prisma.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS aimt_agency_payout_logs (
        id VARCHAR(255) NOT NULL PRIMARY KEY,
        agent_name VARCHAR(255) NOT NULL,
        amount_paid DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
        payment_date VARCHAR(100) NOT NULL,
        payment_method VARCHAR(50) NULL,
        bank_transaction_id VARCHAR(255) NULL,
        reference VARCHAR(255) NULL,
        invoice_reference VARCHAR(100) NULL,
        abn VARCHAR(100) NULL,
        bsb VARCHAR(100) NULL,
        account_number VARCHAR(100) NULL,
        slips LONGTEXT NULL,
        notes TEXT NULL,
        allocated_student_count INT NOT NULL DEFAULT 0,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    )
    payoutTablesEnsured = true
  } catch (err) {
    console.error('Error ensuring payout tables:', err)
  }
}

function parseJsonSafe<T>(val: string | null | undefined, fallback: T): T {
  if (!val) return fallback
  try {
    return JSON.parse(val) as T
  } catch {
    return fallback
  }
}

function readPayoutsFromFile(): Record<string, StudentCommissionPayout> {
  try {
    if (!fs.existsSync(PAYOUTS_FILE)) {
      return {}
    }
    const raw = fs.readFileSync(PAYOUTS_FILE, 'utf-8')
    return JSON.parse(raw) || {}
  } catch (error) {
    console.error('Error reading student commission payouts file:', error)
    return {}
  }
}

function readAgencyLogsFromFile(): AgencyPayoutLog[] {
  try {
    if (!fs.existsSync(AGENCY_LOGS_FILE)) {
      return []
    }
    const raw = fs.readFileSync(AGENCY_LOGS_FILE, 'utf-8')
    return JSON.parse(raw) || []
  } catch (error) {
    console.error('Error reading agency payout logs file:', error)
    return []
  }
}

async function upsertStudentPayoutRow(p: StudentCommissionPayout): Promise<void> {
  await prisma.$executeRawUnsafe(
    `INSERT INTO aimt_student_commission_payouts
     (record_id, student_id, student_name, agent_name, commission_paid, payment_date, payment_method, bank_transaction_id, reference, invoice_reference, slips, notes, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       student_id = VALUES(student_id),
       student_name = VALUES(student_name),
       agent_name = VALUES(agent_name),
       commission_paid = VALUES(commission_paid),
       payment_date = VALUES(payment_date),
       payment_method = VALUES(payment_method),
       bank_transaction_id = VALUES(bank_transaction_id),
       reference = VALUES(reference),
       invoice_reference = VALUES(invoice_reference),
       slips = VALUES(slips),
       notes = VALUES(notes),
       updated_at = VALUES(updated_at)`,
    p.recordId,
    p.studentId || null,
    p.studentName || '',
    p.agentName || '',
    Math.max(0, Number(p.commissionPaid) || 0),
    p.paymentDate || null,
    p.paymentMethod || 'Bank',
    p.bankTransactionId || '',
    p.reference || '',
    p.invoiceReference || '',
    JSON.stringify(p.slips || []),
    p.notes || '',
    p.updatedAt ? new Date(p.updatedAt) : new Date()
  )
}

/**
 * Get all student commission payouts mapped by recordId (from live MySQL)
 */
export async function getAllCommissionPayouts(): Promise<Record<string, StudentCommissionPayout>> {
  try {
    await ensurePayoutTables()
    let rows = await prisma.$queryRawUnsafe<any[]>(
      'SELECT * FROM aimt_student_commission_payouts'
    )

    // One-time migration from local JSON or aimt_report_records.extra_data if table is empty
    if (!rows || rows.length === 0) {
      const seedMap: Record<string, StudentCommissionPayout> = { ...readPayoutsFromFile() }
      try {
        const dbRecs = await prisma.aimtReportRecord.findMany({
          select: { id: true, studentId: true, studentName: true, agent: true, extraData: true },
        })
        for (const rec of dbRecs) {
          const ex = (rec.extraData as Record<string, any>) || {}
          if (ex.commission_payout && typeof ex.commission_payout === 'object') {
            seedMap[rec.id] = {
              ...ex.commission_payout,
              recordId: rec.id,
              studentId: ex.commission_payout.studentId ?? rec.studentId ?? null,
              studentName: ex.commission_payout.studentName || rec.studentName || '',
              agentName: ex.commission_payout.agentName || rec.agent || '',
            }
          }
        }
      } catch {}

      const entries = Object.values(seedMap)
      if (entries.length > 0) {
        for (const item of entries) {
          try {
            await upsertStudentPayoutRow(item)
          } catch {}
        }
        rows = await prisma.$queryRawUnsafe<any[]>('SELECT * FROM aimt_student_commission_payouts')
      }
    }

    const map: Record<string, StudentCommissionPayout> = {}
    for (const r of rows || []) {
      const updatedDate = r.updated_at instanceof Date ? r.updated_at : new Date(r.updated_at)
      map[r.record_id] = {
        recordId: r.record_id,
        studentId: r.student_id || null,
        studentName: r.student_name || '',
        agentName: r.agent_name || '',
        commissionPaid: Number(r.commission_paid) || 0,
        paymentDate: r.payment_date || undefined,
        paymentMethod: (r.payment_method as 'Cash' | 'Bank') || 'Bank',
        bankTransactionId: r.bank_transaction_id || '',
        reference: r.reference || '',
        invoiceReference: r.invoice_reference || '',
        abn: r.abn || '',
        bsb: r.bsb || '',
        accountNumber: r.account_number || '',
        slips: parseJsonSafe<ReportSlip[]>(r.slips, []),
        notes: r.notes || '',
        updatedAt: isNaN(updatedDate.getTime()) ? new Date().toISOString() : updatedDate.toISOString(),
      }
    }
    return map
  } catch (error) {
    console.error('MySQL getAllCommissionPayouts failed, falling back to local file:', error)
    return readPayoutsFromFile()
  }
}

/**
 * Get all agency disbursement logs (from live MySQL)
 */
export async function getAllAgencyPayoutLogs(): Promise<AgencyPayoutLog[]> {
  try {
    await ensurePayoutTables()
    let rows = await prisma.$queryRawUnsafe<any[]>(
      'SELECT * FROM aimt_agency_payout_logs ORDER BY created_at DESC'
    )

    if (!rows || rows.length === 0) {
      const fileLogs = readAgencyLogsFromFile()
      if (fileLogs.length > 0) {
        for (const l of fileLogs) {
          try {
            await prisma.$executeRawUnsafe(
              `INSERT IGNORE INTO aimt_agency_payout_logs
               (id, agent_name, amount_paid, payment_date, payment_method, bank_transaction_id, reference, invoice_reference, slips, notes, allocated_student_count, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              l.id,
              l.agentName,
              Number(l.amountPaid) || 0,
              l.paymentDate,
              l.paymentMethod || 'Bank',
              l.bankTransactionId || '',
              l.reference || '',
              l.invoiceReference || '',
              JSON.stringify(l.slips || []),
              l.notes || '',
              Number(l.allocatedStudentCount) || 0,
              l.createdAt ? new Date(l.createdAt) : new Date()
            )
          } catch {}
        }
        rows = await prisma.$queryRawUnsafe<any[]>('SELECT * FROM aimt_agency_payout_logs ORDER BY created_at DESC')
      }
    }

    return (rows || []).map((r) => {
      const createdDate = r.created_at instanceof Date ? r.created_at : new Date(r.created_at)
      return {
        id: r.id,
        agentName: r.agent_name,
        amountPaid: Number(r.amount_paid) || 0,
        paymentDate: r.payment_date,
        paymentMethod: (r.payment_method as 'Cash' | 'Bank') || 'Bank',
        bankTransactionId: r.bank_transaction_id || '',
        reference: r.reference || '',
        invoiceReference: r.invoice_reference || '',
        abn: r.abn || '',
        bsb: r.bsb || '',
        accountNumber: r.account_number || '',
        slips: parseJsonSafe<ReportSlip[]>(r.slips, []),
        notes: r.notes || '',
        allocatedStudentCount: Number(r.allocated_student_count) || 0,
        createdAt: isNaN(createdDate.getTime()) ? new Date().toISOString() : createdDate.toISOString(),
      }
    })
  } catch (error) {
    console.error('MySQL getAllAgencyPayoutLogs failed, falling back to local file:', error)
    return readAgencyLogsFromFile()
  }
}

/**
 * Save or update commission payout for a specific student record in live MySQL
 */
export async function saveCommissionPayout(params: {
  recordId: string
  studentId?: string | null
  studentName?: string
  agentName?: string
  commissionPaid: number
  notes?: string
  paymentDate?: string
  paymentMethod?: 'Cash' | 'Bank'
  bankTransactionId?: string
  reference?: string
  invoiceReference?: string
  abn?: string
  bsb?: string
  accountNumber?: string
  slips?: ReportSlip[]
}): Promise<StudentCommissionPayout> {
  const now = new Date().toISOString()

  const updated: StudentCommissionPayout = {
    recordId: params.recordId,
    studentId: params.studentId || null,
    studentName: params.studentName || '',
    agentName: params.agentName || '',
    commissionPaid: Math.max(0, Number(params.commissionPaid) || 0),
    notes: params.notes?.trim() || '',
    paymentDate: params.paymentDate || now,
    paymentMethod: params.paymentMethod || 'Bank',
    bankTransactionId: params.bankTransactionId?.trim() || '',
    reference: params.reference?.trim() || params.bankTransactionId?.trim() || '',
    invoiceReference: params.invoiceReference?.trim() || '',
    slips: params.slips || [],
    updatedAt: now,
  }

  await ensurePayoutTables()
  await upsertStudentPayoutRow(updated)

  // Asynchronously sync to MySQL aimtReportRecord extra_data
  try {
    const existingDb = await prisma.aimtReportRecord.findUnique({
      where: { id: params.recordId },
      select: { id: true, extraData: true },
    })
    if (existingDb) {
      const extraData = (existingDb.extraData as Record<string, any>) || {}
      await prisma.aimtReportRecord.update({
        where: { id: params.recordId },
        data: {
          extraData: {
            ...extraData,
            commission_payout: updated,
            commission_paid: updated.commissionPaid,
            commission_slips: updated.slips || [],
          } as any,
        },
      })
    }
  } catch (err) {
    console.warn(`Could not sync payout to MySQL for student ${params.recordId}:`, err)
  }

  return updated
}

/**
 * Disburse a lump-sum payout directly to an Agency in one click!
 * Automatically allocates the disbursement across the agency's students
 * and logs the disbursement receipt.
 */
export async function saveAgencyBulkPayout(params: {
  agentName: string
  amount: number
  paymentDate?: string
  paymentMethod?: 'Cash' | 'Bank'
  bankTransactionId?: string
  reference?: string
  invoiceReference?: string
  abn?: string
  bsb?: string
  accountNumber?: string
  slips?: ReportSlip[]
  notes?: string
  students: Array<{
    recordId: string
    studentId?: string | null
    studentName?: string
    payable: number
    currentlyPaid: number
  }>
}): Promise<{
  updatedPayouts: Record<string, StudentCommissionPayout>
  payoutLog: AgencyPayoutLog
  invoice?: CommissionInvoice | null
}> {
  const payouts = await getAllCommissionPayouts()

  let remainingToDistribute = Math.max(0, Number(params.amount) || 0)
  const now = new Date().toISOString()
  const paymentDate = params.paymentDate || now
  const paymentMethod = params.paymentMethod || 'Bank'
  const bankTransactionId = params.bankTransactionId?.trim() || ''
  const invoiceReference = params.invoiceReference?.trim() || ''
  const slips = params.slips || []
  let allocatedStudentCount = 0
  const affectedRecordIds: string[] = []

  // 1. First allocate to students that have an outstanding balance
  const studentsWithBalance = params.students
    .map((s) => ({
      ...s,
      balance: Math.max(0, (Number(s.payable) || 0) - (Number(s.currentlyPaid) || 0)),
    }))
    .filter((s) => s.balance > 0)

  for (const student of studentsWithBalance) {
    if (remainingToDistribute <= 0) break

    const toAllocate = Math.min(remainingToDistribute, student.balance)
    const newTotalPaid = Math.round(((Number(student.currentlyPaid) || 0) + toAllocate) * 100) / 100

    payouts[student.recordId] = {
      recordId: student.recordId,
      studentId: student.studentId || null,
      studentName: student.studentName || '',
      agentName: params.agentName,
      commissionPaid: newTotalPaid,
      notes: params.notes ? `${params.notes} (Bulk Agency Payout)` : 'Bulk Agency Payout',
      paymentDate,
      paymentMethod,
      bankTransactionId,
      invoiceReference,
      slips,
      updatedAt: now,
    }

    affectedRecordIds.push(student.recordId)
    remainingToDistribute = Math.round((remainingToDistribute - toAllocate) * 100) / 100
    allocatedStudentCount++
  }

  // 2. If any excess remains (e.g. advance payout), allocate it to the first student
  if (remainingToDistribute > 0 && params.students.length > 0) {
    const firstStudent = params.students[0]
    const currentPaid = payouts[firstStudent.recordId]?.commissionPaid ?? firstStudent.currentlyPaid ?? 0
    payouts[firstStudent.recordId] = {
      recordId: firstStudent.recordId,
      studentId: firstStudent.studentId || null,
      studentName: firstStudent.studentName || '',
      agentName: params.agentName,
      commissionPaid: Math.round((currentPaid + remainingToDistribute) * 100) / 100,
      notes: params.notes ? `${params.notes} (Surplus Agency Payout)` : 'Surplus Agency Payout',
      paymentDate,
      paymentMethod,
      bankTransactionId,
      invoiceReference,
      slips,
      updatedAt: now,
    }
    if (!affectedRecordIds.includes(firstStudent.recordId)) {
      affectedRecordIds.push(firstStudent.recordId)
    }
  }

  await ensurePayoutTables()

  // Persist all affected student payouts to MySQL in a single multi-row query
  const affectedPayouts = affectedRecordIds
    .map((recId) => payouts[recId])
    .filter((p): p is StudentCommissionPayout => Boolean(p))

  if (affectedPayouts.length > 0) {
    const placeholders = affectedPayouts.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ')
    const values: any[] = []
    for (const p of affectedPayouts) {
      values.push(
        p.recordId,
        p.studentId || null,
        p.studentName || '',
        p.agentName || '',
        Math.max(0, Number(p.commissionPaid) || 0),
        p.paymentDate || null,
        p.paymentMethod || 'Bank',
        p.bankTransactionId || '',
        p.reference || '',
        p.invoiceReference || '',
        JSON.stringify(p.slips || []),
        p.notes || '',
        p.updatedAt ? new Date(p.updatedAt) : new Date()
      )
    }
    await prisma.$executeRawUnsafe(
      `INSERT INTO aimt_student_commission_payouts
       (record_id, student_id, student_name, agent_name, commission_paid, payment_date, payment_method, bank_transaction_id, reference, invoice_reference, slips, notes, updated_at)
       VALUES ${placeholders}
       ON DUPLICATE KEY UPDATE
         student_id = VALUES(student_id),
         student_name = VALUES(student_name),
         agent_name = VALUES(agent_name),
         commission_paid = VALUES(commission_paid),
         payment_date = VALUES(payment_date),
         payment_method = VALUES(payment_method),
         bank_transaction_id = VALUES(bank_transaction_id),
         reference = VALUES(reference),
         invoice_reference = VALUES(invoice_reference),
         slips = VALUES(slips),
         notes = VALUES(notes),
         updated_at = VALUES(updated_at)`,
      ...values
    )
  }

  // 3. Ensure a Commission Invoice is generated and persisted in MySQL for this disbursement
  let finalInvoiceRef = params.invoiceReference?.trim()
  if (!finalInvoiceRef) {
    finalInvoiceRef = await getNextInvoiceReference()
  }

  let createdInvoice: CommissionInvoice | null = null
  try {
    createdInvoice = await createCommissionInvoice({
      referenceNumber: finalInvoiceRef,
      agencyName: params.agentName,
      totalAmount: Math.max(0, Number(params.amount) || 0),
      invoiceDate: paymentDate,
      paymentMethod,
      bankTransactionId,
      abn: params.abn,
      bsb: params.bsb,
      accountNumber: params.accountNumber,
      slips,
      notes: params.notes,
      allocatedStudentsCount: allocatedStudentCount,
    })
  } catch (invErr) {
    console.warn('Could not auto-create commission invoice record:', invErr)
  }

  // 4. Create and persist the Agency Payout Log in MySQL
  const payoutLog: AgencyPayoutLog = {
    id: `agency_pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    agentName: params.agentName,
    amountPaid: Math.max(0, Number(params.amount) || 0),
    paymentDate,
    paymentMethod,
    bankTransactionId,
    reference: params.reference || bankTransactionId || finalInvoiceRef || '',
    invoiceReference: finalInvoiceRef,
    abn: params.abn?.trim() || '',
    bsb: params.bsb?.trim() || '',
    accountNumber: params.accountNumber?.trim() || '',
    slips,
    notes: params.notes || '',
    allocatedStudentCount,
    createdAt: now,
  }

  await prisma.$executeRawUnsafe(
    `INSERT INTO aimt_agency_payout_logs
     (id, agent_name, amount_paid, payment_date, payment_method, bank_transaction_id, reference, invoice_reference, abn, bsb, account_number, slips, notes, allocated_student_count, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    payoutLog.id,
    payoutLog.agentName,
    payoutLog.amountPaid,
    payoutLog.paymentDate,
    payoutLog.paymentMethod || 'Bank',
    payoutLog.bankTransactionId || '',
    payoutLog.reference || '',
    payoutLog.invoiceReference || '',
    payoutLog.abn || '',
    payoutLog.bsb || '',
    payoutLog.accountNumber || '',
    JSON.stringify(payoutLog.slips || []),
    payoutLog.notes || '',
    payoutLog.allocatedStudentCount,
    new Date(now)
  )

  // 5. Sync updated payout metadata to aimt_report_records.extra_data in small batches (prevents MySQL connection spikes)
  if (affectedRecordIds.length > 0) {
    try {
      const slipsJson = JSON.stringify(slips || [])
      const chunkSize = 5
      for (let i = 0; i < affectedRecordIds.length; i += chunkSize) {
        const chunk = affectedRecordIds.slice(i, i + chunkSize)
        await Promise.all(
          chunk.map(async (recId) => {
            const studentPayout = payouts[recId]
            if (!studentPayout) return
            const lightPayout = { ...studentPayout, slips: [] }
            await prisma.$executeRawUnsafe(
              `UPDATE aimt_report_records
               SET extra_data = JSON_SET(
                 COALESCE(extra_data, JSON_OBJECT()),
                 '$.commission_payout', CAST(? AS JSON),
                 '$.commission_paid', ?,
                 '$.commission_slips', CAST(? AS JSON)
               )
               WHERE id = ?`,
              JSON.stringify(lightPayout),
              studentPayout.commissionPaid,
              slipsJson,
              recId
            )
          })
        )
      }
    } catch (err) {
      console.warn('Could not sync bulk agency payout to MySQL aimtReportRecord:', err)
    }
  }

  return {
    updatedPayouts: payouts,
    payoutLog,
    invoice: createdInvoice,
  }
}


