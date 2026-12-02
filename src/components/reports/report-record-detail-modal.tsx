'use client'

import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  User,
  GraduationCap,
  Calendar,
  BookOpen,
  DollarSign,
  Mail,
  Phone,
  FileText,
  CheckCircle2,
  Clock,
  AlertCircle,
  Edit2,
  Copy,
  Check,
  X,
  Building2,
  ShieldCheck,
  CreditCard,
  Sparkles,
  MessageSquare,
  MessageSquareQuote,
  Calculator,
} from 'lucide-react'
import type { AimtReportRecord } from '@/types/database.types'
import { formatToDDMMYY } from '@/lib/utils'
import SupportingSlipsViewer from '@/components/reports/supporting-slips-viewer'

interface ReportRecordDetailModalProps {
  isOpen: boolean
  onClose: () => void
  record: AimtReportRecord | null
  onEdit?: (record: AimtReportRecord) => void
}

function formatDisplayDate(val?: string | null): string {
  return formatToDDMMYY(val)
}

export default function ReportRecordDetailModal({
  isOpen,
  onClose,
  record,
  onEdit,
}: ReportRecordDetailModalProps) {
  if (!record) return null

  const [copiedField, setCopiedField] = useState<'name' | 'id' | 'email' | null>(null)

  const formatAUD = (amount: number | null | undefined) => {
    return new Intl.NumberFormat('en-AU', {
      style: 'currency',
      currency: 'AUD',
      maximumFractionDigits: 2,
    }).format(amount || 0)
  }

  const copyToClipboard = (text?: string | null, field?: 'name' | 'id' | 'email') => {
    if (!text) return
    navigator.clipboard.writeText(text)
    if (field) {
      setCopiedField(field)
      setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr))
      }, 1500)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent showCloseButton={false} className="w-[96vw] max-w-4xl lg:max-w-5xl max-h-[92vh] bg-white border border-slate-200/90 text-slate-900 p-0 overflow-hidden shadow-2xl rounded-2xl flex flex-col font-sans">
        {/* Header with Deep Navy & Cyan Gradient */}
        <div className="relative bg-gradient-to-r from-[#002D42] via-[#003D5C] to-[#00283d] p-5 sm:p-6 text-white flex items-center justify-between shrink-0 border-b border-[#002D42]">
          <div className="flex items-center gap-3.5">
            <div className="size-12 rounded-2xl bg-white/10 backdrop-blur-md text-cyan-300 flex items-center justify-center font-extrabold text-sm border border-cyan-400/20 shadow-inner shrink-0">
              {record.sr_no ? `#${record.sr_no}` : '#'}
            </div>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <DialogTitle className="text-xl sm:text-2xl font-extrabold text-white tracking-tight font-['Montserrat']">
                    {record.student_name}
                  </DialogTitle>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(record.student_name, 'name')}
                    className="inline-flex items-center justify-center size-7 rounded-lg bg-white/20 hover:bg-white text-white hover:text-[#002D42] border border-white/40 shadow-xs transition-all active:scale-95 cursor-pointer"
                    title={copiedField === 'name' ? 'Copied name!' : 'Copy student name'}
                  >
                    {copiedField === 'name' ? (
                      <Check className="size-3.5" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </button>
                </div>

                {record.student_id && (
                  <div className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/20 border border-white/30 px-3 py-1 rounded-xl shadow-xs transition-colors">
                    <span className="font-mono text-white font-bold text-sm sm:text-base tracking-wide">
                      ID: {record.student_id}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(record.student_id, 'id')}
                      className="inline-flex items-center justify-center size-6 rounded-md bg-white/20 hover:bg-white text-white hover:text-[#002D42] border border-white/40 shadow-2xs transition-all active:scale-95 cursor-pointer"
                      title={copiedField === 'id' ? 'Copied ID!' : 'Copy student ID'}
                    >
                      {copiedField === 'id' ? (
                        <Check className="size-3" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2.5 mt-2 flex-wrap text-xs">
                {record.email_id?.trim() && (
                  <div className="inline-flex items-center gap-1.5 bg-white/15 hover:bg-white/20 border border-white/30 px-2.5 py-0.5 rounded-lg shadow-xs transition-colors">
                    <Mail className="size-3 text-white/80 shrink-0" />
                    <span className="text-white font-medium text-xs font-mono">
                      {record.email_id}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(record.email_id, 'email')}
                      className="inline-flex items-center justify-center size-5 rounded-md bg-white/20 hover:bg-white text-white hover:text-[#002D42] border border-white/40 shadow-2xs transition-all active:scale-95 cursor-pointer ml-0.5"
                      title={copiedField === 'email' ? 'Copied email!' : 'Copy student email'}
                    >
                      {copiedField === 'email' ? (
                        <Check className="size-2.5" />
                      ) : (
                        <Copy className="size-2.5" />
                      )}
                    </button>
                  </div>
                )}
                <span className="flex items-center gap-1">
                  <span className="text-slate-300">Status:</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                    record.status === 'Invoice Raised'
                      ? 'bg-[#2563EB] text-white shadow-2xs'
                      : record.status === 'Need Advise' || record.status === 'Need Advice'
                      ? 'bg-[#D97706] text-white shadow-2xs'
                      : record.status === 'Course End'
                      ? 'bg-[#9333EA] text-white shadow-2xs'
                      : record.status === 'Payment Received'
                      ? 'bg-[#059669] text-white shadow-2xs'
                      : record.status === 'Partial Paid' || record.status?.toLowerCase() === 'partial paid'
                      ? 'bg-[#EAB308] text-slate-900 shadow-2xs font-black'
                      : record.status === 'Defaulter'
                      ? 'bg-[#DC2626] text-white shadow-2xs'
                      : record.status === 'Paid to Agent' || record.status?.toLowerCase() === 'paid to agent' || record.status === 'Paid Agent' || record.status?.toLowerCase() === 'paid agent'
                      ? 'bg-[#002D42] text-white shadow-2xs'
                      : record.status === 'Invoice in Future' || record.status?.toLowerCase() === 'invoice in future'
                      ? 'bg-[#DB2777] text-white shadow-2xs'
                      : record.status?.toLowerCase() === 'current'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                      : record.status?.toLowerCase() === 'future'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                      : record.status?.toLowerCase() === 'cancelled'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                  }`}>
                    {record.status || 'Current'}
                  </span>
                </span>
                {record.payment_status && (
                  <span className="bg-sky-500/20 text-sky-200 border border-sky-400/30 text-[10px] font-bold px-2 py-0.5 rounded-md">
                    Plan: {record.payment_status}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0 ml-4">
            {onEdit && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onClose()
                  onEdit(record)
                }}
                className="border-cyan-400/30 bg-white/10 hover:bg-white/20 text-white h-9 px-4 rounded-xl text-xs gap-1.5 font-bold backdrop-blur-xs transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <Edit2 className="size-3.5 text-cyan-300" />
                <span>Edit Entry</span>
              </Button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="size-9 rounded-xl bg-white/10 hover:bg-white/25 active:bg-white/35 text-white/90 hover:text-white border border-white/20 hover:border-white/40 flex items-center justify-center transition-all shadow-xs cursor-pointer active:scale-95"
              title="Close"
              aria-label="Close modal"
            >
              <X className="size-4.5 stroke-[2.2]" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs bg-slate-50/50">
          {/* Core Highlights 4-Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-white border border-rose-200/80 shadow-2xs relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-rose-500" />
              <span className="text-[10px] uppercase font-bold text-rose-600 block tracking-wider">
                Pending Invoice
              </span>
              <span className="text-xl font-extrabold text-rose-700 mt-1 block font-mono">
                {record.pending_invoice || '-'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-amber-200/80 shadow-2xs relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-amber-500" />
              <span className="text-[10px] uppercase font-bold text-amber-600 block tracking-wider">
                Pending Amount
              </span>
              <span className="text-xl font-extrabold text-amber-600 mt-1 block font-mono">
                {formatAUD(record.pending_amount)}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-emerald-200/80 shadow-2xs relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-emerald-500" />
              <span className="text-[10px] uppercase font-bold text-emerald-600 block tracking-wider">
                Yet to Raised
              </span>
              <span className="text-xl font-extrabold text-emerald-700 mt-1 block font-mono">
                {record.yet_to_raised || '-'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-cyan-200/80 shadow-2xs relative overflow-hidden">
              <div className="absolute top-0 inset-x-0 h-1 bg-cyan-500" />
              <span className="text-[10px] uppercase font-bold text-cyan-700 block tracking-wider">
                Intake Date
              </span>
              <span className="text-xl font-extrabold text-cyan-900 mt-1 block font-mono">
                {formatToDDMMYY(record.intake)}
              </span>
            </div>
          </div>

          {/* Academic & Agency Details */}
          <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#003D5C] flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <BookOpen className="size-4 text-[#009D9E]" /> Course & Agency Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
              <div>
                <span className="text-slate-400 block font-semibold text-[11px]">Course Name</span>
                <span className="text-slate-900 font-bold block mt-0.5">
                  {record.course || 'Not Specified'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold text-[11px]">Agent / Agency</span>
                <span className="text-slate-900 font-bold block mt-0.5">
                  {record.agent || 'Direct / None'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold text-[11px]">Intake Date</span>
                <span className="text-slate-800 font-bold block mt-0.5 font-mono">
                  {formatDisplayDate(record.intake)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold text-[11px]">Course End Date</span>
                <span className="text-slate-800 font-bold block mt-0.5 font-mono">
                  {formatDisplayDate(record.end_date)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold text-[11px]">Document Type / CoE Status</span>
                <span className="text-slate-800 font-bold block mt-0.5">
                  {record.document || '-'}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold text-[11px]">COE Issue Date</span>
                <span className="text-slate-800 font-bold block mt-0.5 font-mono">
                  {formatDisplayDate(record.coe_issued_date)}
                </span>
              </div>
            </div>
          </div>

          {/* Fee & Financial Summary */}
          <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <DollarSign className="size-4 text-emerald-600" /> Invoicing & Fees Breakdown
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                <span className="text-slate-500 block text-[10.5px] font-semibold uppercase">Admin Fee</span>
                <span className="text-slate-900 font-bold font-mono text-sm">{formatAUD(record.admin_fee)}</span>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                <span className="text-slate-500 block text-[10.5px] font-semibold uppercase">Resource Fee</span>
                <span className="text-slate-900 font-bold font-mono text-sm">{formatAUD(record.resource_fee)}</span>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                <span className="text-slate-500 block text-[10.5px] font-semibold uppercase">Tuition Fee</span>
                <span className="text-slate-900 font-bold font-mono text-sm">{formatAUD(record.tuition_fee)}</span>
              </div>
              <div className="p-3 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-300 shadow-2xs">
                <span className="text-emerald-800 block text-[10.5px] font-extrabold uppercase">Total Fee</span>
                <span className="text-emerald-900 font-extrabold font-mono text-base">
                  {formatAUD(record.total_fee)}
                </span>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                <span className="text-slate-500 block text-[10.5px] font-semibold uppercase">Initial Payment</span>
                <span className="text-emerald-600 font-bold font-mono text-sm">{formatAUD(record.paid_amount || (record as any).initial_payment)}</span>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                <span className="text-slate-500 block text-[10.5px] font-semibold uppercase">Total Paid</span>
                <span className="text-teal-700 font-bold font-mono text-sm">
                  {formatAUD((record as any).total_paid !== undefined && (record as any).total_paid !== null ? (record as any).total_paid : (record.extra_data as any)?.total_paid)}
                </span>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                <span className="text-slate-500 block text-[10.5px] font-semibold uppercase">Scholarship</span>
                <span className="text-slate-800 font-bold text-xs">{record.scholarship || '-'}</span>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                <span className="text-slate-500 block text-[10.5px] font-semibold uppercase">Payment Plan</span>
                <span className="text-slate-800 font-bold text-xs">{record.payment_status || 'Pending'}</span>
              </div>
              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200">
                <span className="text-amber-700 block text-[10.5px] font-bold uppercase">Pending Balance</span>
                <span className="text-amber-700 font-extrabold font-mono text-sm">{formatAUD(record.pending_amount)}</span>
              </div>
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                <span className="text-slate-500 block text-[10.5px] font-semibold uppercase">Divided Month</span>
                <span className="text-slate-900 font-bold font-mono text-sm">
                  {(record as any).divided_month ?? (record.extra_data as any)?.divided_month ?? '-'}
                </span>
              </div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="space-y-3 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#003D5C] flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <User className="size-4 text-[#009D9E]" /> Personal & Contact Details
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60 flex items-center gap-2.5">
                <Mail className="size-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Email</span>
                  <span className="text-slate-900 font-semibold truncate block">{record.email_id || '-'}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60 flex items-center gap-2.5">
                <Phone className="size-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Phone</span>
                  <span className="text-slate-900 font-semibold font-mono">{record.phone_no || '-'}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/60 flex items-center gap-2.5">
                <Calendar className="size-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Date of Birth</span>
                  <span className="text-slate-900 font-semibold font-mono">{formatDisplayDate(record.dob)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Calculation BreakUp */}
          {(() => {
            const calcBreakup = (record as any).calculation_breakup || (record.extra_data as any)?.calculation_breakup
            if (!calcBreakup) return null
            return (
              <div className="p-4.5 rounded-2xl bg-emerald-50/90 border border-emerald-200 text-xs text-emerald-950 space-y-1 shadow-2xs">
                <span className="font-extrabold flex items-center gap-1.5 text-emerald-800">
                  <Calculator className="size-4 text-emerald-600" /> Calculation BreakUp:
                </span>
                <p className="whitespace-pre-wrap font-bold font-mono text-emerald-900">{calcBreakup}</p>
              </div>
            )
          })()}

          {/* Installment BreakUp */}
          {record.remarks && (
            <div className="p-4.5 rounded-2xl bg-amber-50/90 border border-amber-200 text-xs text-amber-900 space-y-1 shadow-2xs">
              <span className="font-extrabold flex items-center gap-1.5 text-amber-800">
                <FileText className="size-4" /> Installment BreakUp:
              </span>
              <p className="whitespace-pre-wrap font-medium">{record.remarks}</p>
            </div>
          )}

          {/* Follow-up */}
          {(() => {
            const rawFollowUp = (record as any).follow_up ?? (record.extra_data as any)?.follow_up
            const safeFollowUp =
              rawFollowUp && String(rawFollowUp).trim() !== 'null' && String(rawFollowUp).trim() !== 'undefined'
                ? String(rawFollowUp).trim()
                : null
            if (!safeFollowUp) return null
            return (
              <div className="p-4.5 rounded-2xl bg-cyan-50/90 border border-cyan-200 text-xs text-[#003D5C] space-y-1 shadow-2xs">
                <span className="font-extrabold flex items-center gap-1.5 text-[#009D9E]">
                  <MessageSquare className="size-4" /> Follow-up:
                </span>
                <p className="whitespace-pre-wrap font-medium">{safeFollowUp}</p>
              </div>
            )
          })()}

          {/* Admin Comments */}
          {(() => {
            const rawAdminComments = (record as any).admin_comments ?? (record.extra_data as any)?.admin_comments
            const safeAdminComments =
              rawAdminComments && String(rawAdminComments).trim() !== 'null' && String(rawAdminComments).trim() !== 'undefined'
                ? String(rawAdminComments).trim()
                : null
            if (!safeAdminComments) return null
            return (
              <div className="p-4.5 rounded-2xl bg-indigo-50/90 border border-indigo-200 text-xs text-indigo-950 space-y-1 shadow-2xs">
                <span className="font-extrabold flex items-center gap-1.5 text-indigo-800">
                  <MessageSquareQuote className="size-4 text-indigo-600" /> Admin Comments:
                </span>
                <p className="whitespace-pre-wrap font-medium">{safeAdminComments}</p>
              </div>
            )
          })()}

          {/* Supporting Slips / Receipts (Attachment 2) */}
          {(() => {
            const slips = Array.isArray(record.slips)
              ? record.slips
              : Array.isArray((record.extra_data as any)?.slips)
              ? (record.extra_data as any).slips
              : []
            if (slips.length === 0) return null
            return <SupportingSlipsViewer slips={slips} title="AIMT Supporting Slips / Receipts" />
          })()}
        </div>

        {/* Footer */}
        <div className="p-4.5 bg-white border-t border-slate-200 flex justify-end shrink-0">
          <Button
            variant="outline"
            onClick={onClose}
            className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100 px-6 rounded-xl text-xs font-bold cursor-pointer"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
