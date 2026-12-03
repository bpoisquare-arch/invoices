import fs from 'fs'
import path from 'path'
import prisma from '@/lib/prisma'
import type { ReportSlip } from '@/types/report-slip.types'

export interface CommissionInvoiceItem {
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

export interface CommissionInvoice {
  id: string
  referenceNumber: string // e.g. CAP-001
  invoiceDate: string // e.g. 2026-11-13 or 13 Nov 2026
  dueDate?: string
  agencyName: string
  totalAmount: number
  currency: string // "AUD"
  description: string
  items: CommissionInvoiceItem[]
  paymentMethod?: 'Cash' | 'Bank'
  bankTransactionId?: string
  abn?: string
  bsb?: string
  accountNumber?: string
  slips?: ReportSlip[]
  notes?: string
  payoutLogId?: string
  allocatedStudentsCount?: number
  createdBy?: string
  createdAt: string
}

const INVOICES_FILE = path.join(
  process.cwd(),
  'data',
  'aimt_commission_invoices.json'
)

let invoiceTableEnsured = false

async function ensureCommissionInvoicesTable(): Promise<void> {
  if (invoiceTableEnsured) return
  try {
    await prisma.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS aimt_commission_invoices (
        id VARCHAR(255) NOT NULL PRIMARY KEY,
        reference_number VARCHAR(100) NOT NULL UNIQUE,
        invoice_date VARCHAR(100) NOT NULL,
        due_date VARCHAR(100) NULL,
        agency_name VARCHAR(255) NOT NULL,
        total_amount DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
        currency VARCHAR(20) NOT NULL DEFAULT 'AUD',
        description TEXT NOT NULL,
        items LONGTEXT NOT NULL,
        payment_method VARCHAR(50) NULL,
        bank_transaction_id VARCHAR(255) NULL,
        abn VARCHAR(100) NULL,
        bsb VARCHAR(100) NULL,
        account_number VARCHAR(100) NULL,
        slips LONGTEXT NULL,
        notes TEXT NULL,
        payout_log_id VARCHAR(255) NULL,
        allocated_students_count INT NULL,
        created_by VARCHAR(255) NULL,
        created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    )
    invoiceTableEnsured = true
  } catch (err) {
    console.error('Error ensuring aimt_commission_invoices table:', err)
  }
}

function readInvoicesFromFile(): CommissionInvoice[] {
  try {
    if (!fs.existsSync(INVOICES_FILE)) {
      return []
    }
    const raw = fs.readFileSync(INVOICES_FILE, 'utf-8')
    return JSON.parse(raw) || []
  } catch (error) {
    console.error('Error reading commission invoices file:', error)
    return []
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

export async function getAllCommissionInvoices(): Promise<CommissionInvoice[]> {
  try {
    await ensureCommissionInvoicesTable()
    let rows = await prisma.$queryRawUnsafe<
      Array<{
        id: string
        reference_number: string
        invoice_date: string
        due_date: string | null
        agency_name: string
        total_amount: string | number
        currency: string
        description: string
        items: string
        payment_method: string | null
        bank_transaction_id: string | null
        abn: string | null
        bsb: string | null
        account_number: string | null
        slips: string | null
        notes: string | null
        payout_log_id: string | null
        allocated_students_count: number | null
        created_by: string | null
        created_at: Date | string
      }>
    >('SELECT * FROM aimt_commission_invoices ORDER BY created_at DESC')

    if (!rows || rows.length === 0) {
      const fileInvoices = readInvoicesFromFile()
      if (fileInvoices.length > 0) {
        for (const inv of fileInvoices) {
          try {
            await prisma.$executeRawUnsafe(
              `INSERT IGNORE INTO aimt_commission_invoices
               (id, reference_number, invoice_date, due_date, agency_name, total_amount, currency, description, items, payment_method, bank_transaction_id, slips, notes, payout_log_id, allocated_students_count, created_by, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              inv.id,
              inv.referenceNumber,
              inv.invoiceDate,
              inv.dueDate || null,
              inv.agencyName,
              Number(inv.totalAmount) || 0,
              inv.currency || 'AUD',
              inv.description || '',
              JSON.stringify(inv.items || []),
              inv.paymentMethod || 'Cash',
              inv.bankTransactionId || '',
              JSON.stringify(inv.slips || []),
              inv.notes || '',
              inv.payoutLogId || null,
              inv.allocatedStudentsCount ?? null,
              inv.createdBy || 'AIMT Finance',
              inv.createdAt ? new Date(inv.createdAt) : new Date()
            )
          } catch {}
        }
        rows = await prisma.$queryRawUnsafe<any[]>('SELECT * FROM aimt_commission_invoices ORDER BY created_at DESC')
      }
    }

    return (rows || []).map((r) => {
      const createdDate = r.created_at instanceof Date ? r.created_at : new Date(r.created_at)
      return {
        id: r.id,
        referenceNumber: r.reference_number,
        invoiceDate: r.invoice_date,
        dueDate: r.due_date || undefined,
        agencyName: r.agency_name,
        totalAmount: Number(r.total_amount) || 0,
        currency: r.currency || 'AUD',
        description: r.description,
        items: parseJsonSafe<CommissionInvoiceItem[]>(r.items, []),
        paymentMethod: (r.payment_method as 'Cash' | 'Bank') || undefined,
        bankTransactionId: r.bank_transaction_id || '',
        abn: r.abn || '',
        bsb: r.bsb || '',
        accountNumber: r.account_number || '',
        slips: parseJsonSafe<ReportSlip[]>(r.slips, []),
        notes: r.notes || '',
        payoutLogId: r.payout_log_id || undefined,
        allocatedStudentsCount: r.allocated_students_count ?? undefined,
        createdBy: r.created_by || undefined,
        createdAt: isNaN(createdDate.getTime()) ? new Date().toISOString() : createdDate.toISOString(),
      }
    })
  } catch (error) {
    console.error('MySQL getAllCommissionInvoices failed, falling back to local file:', error)
    return readInvoicesFromFile()
  }
}

export async function clearAllCommissionInvoices(): Promise<void> {
  try {
    await ensureCommissionInvoicesTable()
    await prisma.$executeRawUnsafe('DELETE FROM aimt_commission_invoices')
  } catch (error) {
    console.error('MySQL clearAllCommissionInvoices failed:', error)
  }
}

/**
 * Generates the next sequential unique reference number starting from CAP-001.
 * Increments by 1: CAP-001, CAP-002, CAP-003, etc.
 */
export async function getNextInvoiceReference(): Promise<string> {
  const invoices = await getAllCommissionInvoices()
  let maxSeq = 0

  invoices.forEach((inv) => {
    if (inv.referenceNumber) {
      const match = inv.referenceNumber.match(/^CAP-(\d+)$/i)
      if (match) {
        const num = parseInt(match[1], 10)
        if (!isNaN(num) && num > maxSeq) {
          maxSeq = num
        }
      }
    }
  })

  const nextSeq = maxSeq + 1
  return `CAP-${String(nextSeq).padStart(3, '0')}`
}

/**
 * Creates and saves a new commission disbursement invoice
 */
export async function createCommissionInvoice(params: {
  referenceNumber?: string
  agencyName: string
  totalAmount: number
  invoiceDate?: string
  dueDate?: string
  description?: string
  paymentMethod?: 'Cash' | 'Bank'
  bankTransactionId?: string
  abn?: string
  bsb?: string
  accountNumber?: string
  slips?: ReportSlip[]
  notes?: string
  payoutLogId?: string
  allocatedStudentsCount?: number
  createdBy?: string
}): Promise<CommissionInvoice> {
  const invoices = await getAllCommissionInvoices()

  const referenceNumber = params.referenceNumber?.trim() || (await getNextInvoiceReference())
  const invoiceDate = params.invoiceDate || new Date().toISOString().split('T')[0]
  const dueDate = params.dueDate || invoiceDate
  const totalAmount = Math.max(0, Number(params.totalAmount) || 0)
  const description = params.description || `${params.agencyName} - Paid by AIMT`

  const now = new Date()
  const newInvoice: CommissionInvoice = {
    id: `inv-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    referenceNumber,
    invoiceDate,
    dueDate,
    agencyName: params.agencyName.trim(),
    totalAmount,
    currency: 'AUD',
    description,
    items: [
      {
        description,
        quantity: 1.0,
        unitPrice: totalAmount,
        amount: totalAmount,
      },
    ],
    paymentMethod: params.paymentMethod || 'Cash',
    bankTransactionId: params.bankTransactionId?.trim() || '',
    abn: params.abn?.trim() || '',
    bsb: params.bsb?.trim() || '',
    accountNumber: params.accountNumber?.trim() || '',
    slips: params.slips || [],
    notes: params.notes?.trim() || '',
    payoutLogId: params.payoutLogId,
    allocatedStudentsCount: params.allocatedStudentsCount,
    createdBy: params.createdBy || 'AIMT Finance',
    createdAt: now.toISOString(),
  }

  try {
    await ensureCommissionInvoicesTable()
    await prisma.$executeRawUnsafe(
      `INSERT INTO aimt_commission_invoices
       (id, reference_number, invoice_date, due_date, agency_name, total_amount, currency, description, items, payment_method, bank_transaction_id, abn, bsb, account_number, slips, notes, payout_log_id, allocated_students_count, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         invoice_date = VALUES(invoice_date),
         due_date = VALUES(due_date),
         agency_name = VALUES(agency_name),
         total_amount = VALUES(total_amount),
         currency = VALUES(currency),
         description = VALUES(description),
         items = VALUES(items),
         payment_method = VALUES(payment_method),
         bank_transaction_id = VALUES(bank_transaction_id),
         abn = VALUES(abn),
         bsb = VALUES(bsb),
         account_number = VALUES(account_number),
         slips = VALUES(slips),
         notes = VALUES(notes),
         payout_log_id = VALUES(payout_log_id),
         allocated_students_count = VALUES(allocated_students_count),
         created_by = VALUES(created_by)`,
      newInvoice.id,
      newInvoice.referenceNumber,
      newInvoice.invoiceDate,
      newInvoice.dueDate || null,
      newInvoice.agencyName,
      newInvoice.totalAmount,
      newInvoice.currency,
      newInvoice.description,
      JSON.stringify(newInvoice.items),
      newInvoice.paymentMethod || 'Cash',
      newInvoice.bankTransactionId || '',
      newInvoice.abn || '',
      newInvoice.bsb || '',
      newInvoice.accountNumber || '',
      JSON.stringify(newInvoice.slips || []),
      newInvoice.notes || '',
      newInvoice.payoutLogId || null,
      newInvoice.allocatedStudentsCount ?? null,
      newInvoice.createdBy || 'AIMT Finance',
      now
    )
  } catch (error) {
    console.error('MySQL createCommissionInvoice failed:', error)
    throw error
  }

  return newInvoice
}
