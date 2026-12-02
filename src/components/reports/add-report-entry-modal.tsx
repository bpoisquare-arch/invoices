'use client'

import React, { useState, useEffect } from 'react'
import { format } from 'date-fns'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { DatePicker } from '@/components/ui/date-picker'
import { AIMT_COURSES } from '@/lib/services/installment.service'
import {
  User,
  GraduationCap,
  DollarSign,
  Calendar,
  Mail,
  Phone,
  FileText,
  Building2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Calculator,
  Layers,
  Save,
  PlusCircle,
  Edit,
  Sparkles,
  BookOpen,
  MessageSquare,
  MessageSquareQuote,
} from 'lucide-react'
import { useAuthRole } from '@/lib/hooks/use-auth-role'
import type { AimtReportRecord } from '@/types/database.types'
import type { ReportSlip } from '@/types/report-slip.types'
import ManageSlipsSection from '@/components/reports/manage-slips-section'
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox'
import { PREDEFINED_AGENTS } from '@/components/reports/report-data-table'

interface AddReportEntryModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (savedRecord: AimtReportRecord, isEdit: boolean) => void
  editRecord?: AimtReportRecord | null
  activeImportId?: string | null
}

/**
 * Helper to safely extract scholarship amount as number, ignoring dates or non-monetary strings
 */
function cleanScholarshipNumber(val: any): number {
  if (val === null || val === undefined || val === '' || val === '-') return 0
  if (typeof val === 'number') {
    if (isNaN(val) || val <= 0) return 0
    return val
  }
  const str = String(val).trim()
  if (!str) return 0
  if (
    str.includes('GMT') ||
    str.includes('T00:00') ||
    /^\d{4}-\d{2}-\d{2}/.test(str) ||
    /^\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4}/.test(str)
  ) {
    return 0
  }
  const cleaned = str.replace(/[^0-9.-]/g, '')
  const num = parseFloat(cleaned)
  if (isNaN(num) || num <= 0) return 0
  if (num > 100000) return 0
  return num
}

/**
 * Helper to compute yet_to_raised:
 * total_fee - (total_paid + pending_amount)
 */
function computeYetToRaised(totFeeStr: string, totPaidStr: string, pendAmtStr: string): string {
  const totFee = parseFloat(totFeeStr) || 0
  const totPaid = parseFloat(totPaidStr) || 0
  const pendAmt = parseFloat(pendAmtStr) || 0
  if (totFee > 0) {
    const diff = Math.max(0, totFee - (totPaid + pendAmt))
    return String(Math.round(diff * 100) / 100)
  }
  return ''
}

/**
 * Helper to compute the calculation breakup string:
 * - Divides yet_to_raised by divided_month
 * - If remainder is 0 (exact integer, e.g. 7000 / 4 = 1750):
 *     `${N} installments ${divided_amount}` (e.g. "4 installments 1750")
 * - If remainder is not 0 (has decimal, e.g. 5000 / 6 = 833.33...):
 *     base = Math.floor(yet_to_raised / N) = 833
 *     first (N-1) installments = 5 * 833 = 4165
 *     last installment = 5000 - 4165 = 835
 *     `${N - 1} installments ${base} - Last Installment ${last}` (e.g. "5 installments 833 - Last Installment 835")
 */
function computeCalculationBreakup(yetToRaisedStr: string, dividedMonthStr: string): string {
  const Y = parseFloat(yetToRaisedStr) || 0
  const N = parseInt(dividedMonthStr, 10) || 0

  if (Y <= 0 || N <= 0 || !Number.isFinite(Y) || !Number.isFinite(N)) {
    return ''
  }

  const roundedY = Math.round(Y)
  if (N === 1) {
    return `1 installment ${roundedY}`
  }

  // Exact division without decimals
  if (roundedY % N === 0) {
    const amount = roundedY / N
    return `${N} installments ${amount}`
  }

  // If decimal / remainder:
  // e.g. 6 divided month with 5000 -> 5000 / 6 = 833.33...
  // 5 installments 833 - Last Installment 835
  const baseAmount = Math.floor(roundedY / N)
  const firstCount = N - 1
  const firstSum = firstCount * baseAmount
  const lastAmount = roundedY - firstSum

  return `${firstCount} installments ${baseAmount} - Last Installment ${lastAmount}`
}

const MARK_STATUS_KEYS = ['invoice raised', 'need advise', 'need advice', 'course end', 'payment received', 'partial paid', 'defaulter', 'paid to agent', 'paid agent', 'invoice in future']

export default function AddReportEntryModal({
  isOpen,
  onClose,
  onSuccess,
  editRecord,
  activeImportId,
}: AddReportEntryModalProps) {
  const { isViewer } = useAuthRole()
  const isEditMode = Boolean(editRecord)

  // Form State
  const [formData, setFormData] = useState(() => {
    const now = new Date()
    const today = now.toISOString().split('T')[0]
    const nextYear = new Date(now)
    nextYear.setFullYear(now.getFullYear() + 1)
    const defaultEndDate = nextYear.toISOString().split('T')[0]
    return {
      student_name: '',
      student_id: '',
      agent: '',
      scholarship: '',
      pending_invoice: '',
      pending_amount: '',
      yet_to_raised: '',
      remarks: '',
      follow_up: '',
      admin_comments: '',
      dob: today,
      document: '',
      status: 'Current',
      intake: today,
      end_date: defaultEndDate,
      course: '',
      admin_fee: '',
      resource_fee: '',
      tuition_fee: '',
      total_fee: '',
      paid_amount: '',
      total_paid: '',
      coe_issued_date: today,
      email_id: '',
      phone_no: '',
      payment_status: 'Pending',
      divided_month: '',
      calculation_breakup: '',
    }
  })

  const [slips, setSlips] = useState<ReportSlip[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isManualTotalFee, setIsManualTotalFee] = useState(false)
  const [statusModified, setStatusModified] = useState(false)

  const agentOptions: ComboboxOption[] = React.useMemo(() => {
    const list = PREDEFINED_AGENTS.map((a) => ({ value: a, label: a }))
    if (formData.agent && !PREDEFINED_AGENTS.includes(formData.agent)) {
      return [{ value: formData.agent, label: formData.agent }, ...list]
    }
    return list
  }, [formData.agent])

  // Populate or reset form when modal opens
  useEffect(() => {
    if (isOpen) {
      setErrorMessage(null)
      setStatusModified(false)
      if (editRecord) {
        const rawSlips = Array.isArray(editRecord.slips)
          ? editRecord.slips
          : Array.isArray((editRecord.extra_data as any)?.slips)
          ? (editRecord.extra_data as any).slips
          : []
        setSlips(rawSlips)

        const totalPaidVal = (editRecord as any).total_paid !== undefined && (editRecord as any).total_paid !== null
          ? String((editRecord as any).total_paid)
          : (editRecord.extra_data as any)?.total_paid !== undefined
          ? String((editRecord.extra_data as any).total_paid)
          : ''

        const rawFollowUp = (editRecord as any).follow_up !== undefined && (editRecord as any).follow_up !== null
          ? (editRecord as any).follow_up
          : (editRecord.extra_data as any)?.follow_up

        const followUpVal =
          rawFollowUp !== null &&
          rawFollowUp !== undefined &&
          String(rawFollowUp).trim() !== 'null' &&
          String(rawFollowUp).trim() !== 'undefined'
            ? String(rawFollowUp).trim()
            : ''

        const rawRemarks = editRecord.remarks
        const remarksVal =
          rawRemarks !== null &&
          rawRemarks !== undefined &&
          String(rawRemarks).trim() !== 'null' &&
          String(rawRemarks).trim() !== 'undefined'
            ? String(rawRemarks)
            : ''

        const rawDividedMonth = (editRecord as any).divided_month !== undefined && (editRecord as any).divided_month !== null
          ? String((editRecord as any).divided_month)
          : (editRecord.extra_data as any)?.divided_month !== undefined && (editRecord.extra_data as any)?.divided_month !== null
          ? String((editRecord.extra_data as any).divided_month)
          : ''

        const rawCalcBreakup = (editRecord as any).calculation_breakup !== undefined && (editRecord as any).calculation_breakup !== null
          ? String((editRecord as any).calculation_breakup)
          : (editRecord.extra_data as any)?.calculation_breakup !== undefined && (editRecord.extra_data as any)?.calculation_breakup !== null
          ? String((editRecord.extra_data as any).calculation_breakup)
          : ''

        const rawAdminComments = (editRecord as any).admin_comments !== undefined && (editRecord as any).admin_comments !== null
          ? (editRecord as any).admin_comments
          : (editRecord.extra_data as any)?.admin_comments

        const adminCommentsVal =
          rawAdminComments !== null &&
          rawAdminComments !== undefined &&
          String(rawAdminComments).trim() !== 'null' &&
          String(rawAdminComments).trim() !== 'undefined'
            ? String(rawAdminComments).trim()
            : ''

        const rawAdmin = editRecord.admin_fee ? String(editRecord.admin_fee) : ''
        const rawRes = editRecord.resource_fee ? String(editRecord.resource_fee) : ''
        const rawTui = editRecord.tuition_fee ? String(editRecord.tuition_fee) : ''
        const rawSch = editRecord.scholarship || ''

        const adminNum = parseFloat(rawAdmin) || 0
        const resNum = parseFloat(rawRes) || 0
        const tuiNum = parseFloat(rawTui) || 0
        const schNum = cleanScholarshipNumber(rawSch)
        const grossFee = adminNum + resNum + tuiNum
        const netFee = Math.max(0, grossFee - schNum)

        let initialTotFee = editRecord.total_fee ? String(editRecord.total_fee) : ''
        if (schNum > 0 && grossFee > 0) {
          const parsedTot = parseFloat(initialTotFee) || 0
          if (!initialTotFee || parsedTot === 0 || Math.abs(parsedTot - grossFee) < 0.01 || parsedTot > netFee) {
            initialTotFee = String(netFee)
          }
        } else if (!initialTotFee && grossFee > 0) {
          initialTotFee = String(grossFee)
        }

        let initialYetToRaised = editRecord.yet_to_raised || ''
        if (initialTotFee) {
          const autoYet = computeYetToRaised(initialTotFee, totalPaidVal, editRecord.pending_amount ? String(editRecord.pending_amount) : '0')
          if (autoYet !== '') {
            const parsedYet = parseFloat(initialYetToRaised) || 0
            const oldGrossYet = Math.max(0, grossFee - (parseFloat(totalPaidVal) || 0) - (Number(editRecord.pending_amount) || 0))
            if (!initialYetToRaised || (schNum > 0 && Math.abs(parsedYet - oldGrossYet) < 0.01)) {
              initialYetToRaised = autoYet
            }
          }
        }

        setFormData({
          student_name: editRecord.student_name || '',
          student_id: editRecord.student_id || '',
          agent: editRecord.agent || '',
          scholarship: editRecord.scholarship || '',
          pending_invoice: editRecord.pending_invoice || '',
          pending_amount: editRecord.pending_amount ? String(editRecord.pending_amount) : '',
          yet_to_raised: initialYetToRaised,
          remarks: remarksVal,
          follow_up: followUpVal,
          admin_comments: adminCommentsVal,
          dob: editRecord.dob || '',
          document: editRecord.document ? (editRecord.document.toLowerCase().includes('coe') ? 'CoE' : editRecord.document.toLowerCase().includes('voe') ? 'VoE' : editRecord.document.toLowerCase().includes('offer') ? 'Offer Letter' : editRecord.document) : '',
          status: MARK_STATUS_KEYS.includes((editRecord.status || '').toLowerCase().trim()) ? 'Current' : (editRecord.status || 'Current'),
          intake: editRecord.intake || '',
          end_date: editRecord.end_date || '',
          course: editRecord.course || '',
          admin_fee: rawAdmin,
          resource_fee: rawRes,
          tuition_fee: rawTui,
          total_fee: initialTotFee,
          paid_amount: editRecord.paid_amount ? String(editRecord.paid_amount) : '',
          total_paid: totalPaidVal,
          coe_issued_date: editRecord.coe_issued_date || '',
          email_id: editRecord.email_id || '',
          phone_no: editRecord.phone_no || '',
          payment_status: editRecord.payment_status || 'Pending',
          divided_month: rawDividedMonth,
          calculation_breakup: rawCalcBreakup,
        })
        setIsManualTotalFee(false)
      } else {
        const now = new Date()
        const today = now.toISOString().split('T')[0]
        const nextYear = new Date(now)
        nextYear.setFullYear(now.getFullYear() + 1)
        const defaultEndDate = nextYear.toISOString().split('T')[0]
        setFormData({
          student_name: '',
          student_id: '',
          agent: '',
          scholarship: '',
          pending_invoice: '',
          pending_amount: '',
          yet_to_raised: '',
          remarks: '',
          follow_up: '',
          admin_comments: '',
          dob: today,
          document: '',
          status: 'Current',
          intake: today,
          end_date: defaultEndDate,
          course: '',
          admin_fee: '',
          resource_fee: '',
          tuition_fee: '',
          total_fee: '',
          paid_amount: '',
          total_paid: '',
          coe_issued_date: today,
          email_id: '',
          phone_no: '',
          payment_status: 'Pending',
          divided_month: '',
          calculation_breakup: '',
        })
        setSlips([])
        setIsManualTotalFee(false)
      }
    }
  }, [isOpen, editRecord])

  // Real-time auto-calculation of Total Fee: Admin + Resource + Tuition - Scholarship
  const handleFeeChange = (
    field: 'admin_fee' | 'resource_fee' | 'tuition_fee' | 'scholarship',
    value: string
  ) => {
    const updated = { ...formData, [field]: value }
    const admin = parseFloat(updated.admin_fee) || 0
    const resource = parseFloat(updated.resource_fee) || 0
    const tuition = parseFloat(updated.tuition_fee) || 0
    const scholarship = cleanScholarshipNumber(updated.scholarship)
    const sum = Math.max(0, admin + resource + tuition - scholarship)

    setIsManualTotalFee(false)
    updated.total_fee = sum > 0 ? String(sum) : (sum === 0 && (admin > 0 || resource > 0 || tuition > 0 || scholarship > 0) ? '0' : '')

    // Auto-recalculate yet_to_raised and calculation_breakup
    const autoYet = computeYetToRaised(updated.total_fee, updated.total_paid, updated.pending_amount)
    if (autoYet !== '') {
      updated.yet_to_raised = autoYet
      if (updated.divided_month) {
        updated.calculation_breakup = computeCalculationBreakup(autoYet, updated.divided_month)
      }
    }
    setFormData(updated)
  }

  // Recalculate auto total fee on demand
  const handleRecalculateTotalFee = () => {
    const admin = parseFloat(formData.admin_fee) || 0
    const resource = parseFloat(formData.resource_fee) || 0
    const tuition = parseFloat(formData.tuition_fee) || 0
    const scholarship = cleanScholarshipNumber(formData.scholarship)
    const sum = Math.max(0, admin + resource + tuition - scholarship)

    setIsManualTotalFee(false)
    const newTotal = sum > 0 ? String(sum) : '0'
    const updated = { ...formData, total_fee: newTotal }

    const autoYet = computeYetToRaised(newTotal, updated.total_paid, updated.pending_amount)
    if (autoYet !== '') {
      updated.yet_to_raised = autoYet
      if (updated.divided_month) {
        updated.calculation_breakup = computeCalculationBreakup(autoYet, updated.divided_month)
      }
    }
    setFormData(updated)
  }

  const handleChange = (field: string, value: string) => {
    if (field === 'status') {
      setStatusModified(true)
    }
    setFormData((prev) => {
      const updated = { ...prev, [field]: value }

      // When total_fee, total_paid, or pending_amount change, auto-calculate yet_to_raised
      if (field === 'total_fee' || field === 'total_paid' || field === 'pending_amount') {
        const autoYet = computeYetToRaised(updated.total_fee, updated.total_paid, updated.pending_amount)
        if (autoYet !== '') {
          updated.yet_to_raised = autoYet
          if (updated.divided_month) {
            updated.calculation_breakup = computeCalculationBreakup(autoYet, updated.divided_month)
          }
        }
      }

      // If user directly edits yet_to_raised
      if (field === 'yet_to_raised') {
        if (updated.divided_month) {
          updated.calculation_breakup = computeCalculationBreakup(value, updated.divided_month)
        }
      }

      // If user edits divided_month
      if (field === 'divided_month') {
        updated.calculation_breakup = computeCalculationBreakup(updated.yet_to_raised, value)
      }

      return updated
    })
  }

  // Validate email format
  const isValidEmail = (email: string) => {
    if (!email.trim()) return true
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (isViewer && !isEditMode) {
      setErrorMessage('Viewer accounts cannot create new entries.')
      return
    }

    // Validation 1: Student Name is mandatory for admin
    if (!isViewer && !formData.student_name.trim()) {
      setErrorMessage('Please enter the Student Name.')
      return
    }

    // Validation 2: Email format check
    if (!isViewer && formData.email_id && !isValidEmail(formData.email_id)) {
      setErrorMessage('Please enter a valid Email ID (e.g. student@example.com).')
      return
    }

    setIsSubmitting(true)

    // Ensure scholarship is properly applied to total_fee and yet_to_raised
    const submitData = { ...formData }
    const aNum = parseFloat(submitData.admin_fee) || 0
    const rNum = parseFloat(submitData.resource_fee) || 0
    const tNum = parseFloat(submitData.tuition_fee) || 0
    const sNum = cleanScholarshipNumber(submitData.scholarship)
    const grossNum = aNum + rNum + tNum
    if (sNum > 0 && grossNum > 0) {
      const netNum = Math.max(0, grossNum - sNum)
      const currentTot = parseFloat(submitData.total_fee) || 0
      if (!submitData.total_fee || currentTot === 0 || Math.abs(currentTot - grossNum) < 0.01 || currentTot > netNum) {
        submitData.total_fee = String(netNum)
        const autoYet = computeYetToRaised(String(netNum), submitData.total_paid, submitData.pending_amount)
        if (autoYet !== '') {
          submitData.yet_to_raised = autoYet
          if (submitData.divided_month) {
            submitData.calculation_breakup = computeCalculationBreakup(autoYet, submitData.divided_month)
          }
        }
      }
    }

    // If the record originally had a mark status (like 'Invoice Raised') and user didn't explicitly touch the status dropdown, preserve the mark status
    const rawEditStatus = editRecord?.status || 'Current'
    const hadMarkStatus = MARK_STATUS_KEYS.includes(rawEditStatus.toLowerCase().trim())
    if (isEditMode && editRecord && hadMarkStatus && !statusModified) {
      submitData.status = editRecord.status || 'Current'
    }

    try {
      if (isEditMode && editRecord) {
        // Viewers only update admin_comments
        const updatePayload = isViewer
          ? { id: editRecord.id, admin_comments: submitData.admin_comments }
          : { id: editRecord.id, ...submitData, slips }

        // Update existing record
        const res = await fetch('/api/reports/records', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updatePayload),
        })

        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to update student record.')
        }

        onSuccess(data.record, true)
        onClose()
      } else {
        // Create new record (Admin only)
        const res = await fetch('/api/reports/records', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            importId: activeImportId,
            ...submitData,
            slips,
          }),
        })

        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Failed to save student record.')
        }

        onSuccess(data.record, false)
        onClose()
      }
    } catch (err: any) {
      console.error('Error saving student record:', err)
      setErrorMessage(err.message || 'An error occurred while saving record to database.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !isSubmitting) onClose()
      }}
    >
      <DialogContent className="w-[96vw] max-w-5xl lg:max-w-6xl max-h-[92vh] bg-white border border-slate-200/90 text-slate-900 p-0 overflow-hidden shadow-2xl rounded-2xl flex flex-col font-sans">
        {/* Modal Header */}
        <div className="relative bg-gradient-to-r from-[#002D42] via-[#003D5C] to-[#00283d] p-5 sm:p-6 text-white flex items-center justify-between shrink-0 border-b border-[#002D42]">
          <div className="flex items-center gap-3.5">
            <div className="size-11 rounded-2xl bg-white/10 backdrop-blur-md text-cyan-300 flex items-center justify-center border border-cyan-400/20 shadow-inner shrink-0">
              {isEditMode ? <Edit className="size-5" /> : <PlusCircle className="size-5" />}
            </div>
            <div>
              <DialogTitle className="text-lg sm:text-xl font-extrabold text-white tracking-tight font-['Montserrat']">
                {isViewer ? 'Student Record & Comments' : isEditMode ? 'Edit Student Record' : 'Add New Student Entry'}
              </DialogTitle>
              <DialogDescription className="text-xs text-cyan-200/80 mt-0.5">
                {isViewer
                  ? 'Viewer access: View full student information and edit Admin Comments below.'
                  : isEditMode
                  ? 'Update details in database. Changes will reflect across all metrics and reports.'
                  : 'Add a new student invoice record directly to the database.'}
              </DialogDescription>
            </div>
          </div>

          <span className="bg-cyan-500/20 text-cyan-200 border border-cyan-400/30 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
            AIMT Entity
          </span>
        </div>

        {/* Modal Body Form: 2-Column Wide Grid on Desktop */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden bg-slate-50/50">
          <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4 text-xs">
            {/* Viewer Mode Banner */}
            {isViewer && (
              <div className="p-3.5 rounded-xl bg-cyan-50 border border-cyan-200 text-[#003D5C] text-xs flex items-center gap-2.5 shadow-2xs font-medium">
                <AlertCircle className="size-4.5 shrink-0 text-[#009D9E]" />
                <span>
                  <strong>Viewer Access Mode:</strong> You can view all student details and edit, update, or remove notes in the <strong>Admin Comments</strong> section. All other fields are read-only.
                </span>
              </div>
            )}

            {/* Error banner */}
            {errorMessage && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2.5 shadow-2xs">
                <AlertCircle className="size-4.5 shrink-0 text-rose-600" />
                <span className="font-semibold">{errorMessage}</span>
              </div>
            )}

            {/* 2-Column Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
              {/* LEFT COLUMN: Student, Personal, Course & Agency Info */}
              <fieldset disabled={isViewer} className="space-y-4 disabled:opacity-85">
                {/* 1. Student & Personal Details */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#003D5C] uppercase tracking-wider border-b border-slate-100 pb-2.5">
                    <User className="size-4 text-[#009D9E]" />
                    <span>1. Student & Personal Details</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Student Name */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-bold text-slate-700">
                        Student Name <span className="text-rose-500">*</span>
                      </Label>
                      <Input
                        value={formData.student_name}
                        onChange={(e) => handleChange('student_name', e.target.value)}
                        placeholder="e.g. Abdul Rehman"
                        required
                        className="h-9 text-xs bg-white border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl shadow-2xs font-semibold"
                      />
                    </div>

                    {/* Student ID */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Student ID</Label>
                      <Input
                        value={formData.student_id}
                        onChange={(e) => handleChange('student_id', e.target.value)}
                        placeholder="e.g. AIMT00195"
                        className="h-9 text-xs bg-white border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl font-mono font-bold text-[#003D5C] shadow-2xs"
                      />
                    </div>

                    {/* Status */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Student ID Status</Label>
                      <select
                        value={formData.status}
                        onChange={(e) => handleChange('status', e.target.value)}
                        className="w-full h-9 text-xs bg-white border border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl px-3 font-semibold shadow-2xs"
                      >
                        <option value="Current">Current</option>
                        <option value="Future">Future</option>
                        <option value="Cancelled">Cancelled</option>
                        <option value="Completed">Completed</option>
                        <option value="Deferred">Deferred</option>
                      </select>
                    </div>

                    {/* DOB */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Date of Birth (DOB)</Label>
                      <DatePicker
                        value={formData.dob}
                        onChange={(val) => handleChange('dob', val)}
                        placeholder="DD/MM/YY"
                        disabled={isViewer}
                      />
                    </div>

                    {/* Document Type Dropdown */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Document Type</Label>
                      <select
                        value={formData.document}
                        onChange={(e) => handleChange('document', e.target.value)}
                        className="w-full h-9 text-xs bg-white border border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl px-3 font-semibold shadow-2xs cursor-pointer"
                      >
                        <option value="">Select document type...</option>
                        <option value="CoE">CoE</option>
                        <option value="VoE">VoE</option>
                        <option value="Offer Letter">Offer Letter</option>
                      </select>
                    </div>

                    {/* Email ID */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Email ID</Label>
                      <Input
                        type="email"
                        value={formData.email_id}
                        onChange={(e) => handleChange('email_id', e.target.value)}
                        placeholder="student@example.com"
                        className="h-9 text-xs bg-white border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl shadow-2xs"
                      />
                    </div>

                    {/* Phone No */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Phone No</Label>
                      <Input
                        value={formData.phone_no}
                        onChange={(e) => handleChange('phone_no', e.target.value)}
                        placeholder="+61 400 123 456"
                        className="h-9 text-xs bg-white border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl font-mono shadow-2xs"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Course & Agency Details */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#003D5C] uppercase tracking-wider border-b border-slate-100 pb-2.5">
                    <GraduationCap className="size-4 text-[#009D9E]" />
                    <span>2. Course & Agency Details</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {/* Course Name Dropdown (Populated with AIMT Schedule Plans Courses) */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-bold text-slate-700">Course Name</Label>
                      <select
                        value={formData.course}
                        onChange={(e) => handleChange('course', e.target.value)}
                        className="w-full h-9 text-xs bg-white border border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl px-3 font-semibold shadow-2xs"
                      >
                        <option value="">Select a course...</option>
                        {AIMT_COURSES.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name} ({c.duration})
                          </option>
                        ))}
                        {formData.course &&
                          !AIMT_COURSES.some((c) => c.name === formData.course) && (
                            <option value={formData.course}>{formData.course}</option>
                          )}
                      </select>
                    </div>

                    {/* Agent */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-bold text-slate-700">Agent / Agency</Label>
                      <SearchableCombobox
                        options={agentOptions}
                        value={formData.agent}
                        onSelect={(val) => handleChange('agent', val)}
                        placeholder="Select agent / agency..."
                        searchPlaceholder="Search agent..."
                        emptyText="No agents found in list."
                        popoverWidth="w-full sm:w-[420px]"
                        triggerClassName="w-full h-9 text-xs bg-white border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl shadow-2xs font-medium"
                      />
                    </div>

                    {/* Intake Date */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Intake Date</Label>
                      <DatePicker
                        value={formData.intake}
                        onChange={(val) => handleChange('intake', val)}
                        placeholder="DD/MM/YY"
                        disabled={isViewer}
                      />
                    </div>

                    {/* Course End Date */}
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-slate-700">Course End Date</Label>
                      <DatePicker
                        value={formData.end_date}
                        onChange={(val) => handleChange('end_date', val)}
                        placeholder="DD/MM/YY"
                        disabled={isViewer}
                      />
                    </div>

                    {/* COE Issue Date */}
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label className="text-xs font-bold text-slate-700">COE Issue Date</Label>
                      <DatePicker
                        value={formData.coe_issued_date}
                        onChange={(val) => handleChange('coe_issued_date', val)}
                        placeholder="DD/MM/YY"
                        disabled={isViewer}
                      />
                    </div>
                  </div>
                </div>

                {/* 2b. Supporting Slips & Receipts Upload Section (Attachment 1 / 3) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <ManageSlipsSection
                    slips={slips}
                    onChange={setSlips}
                    maxSlips={10}
                    disabled={isViewer}
                    entityLabel="AIMT"
                  />
                </div>
              </fieldset>

              {/* RIGHT COLUMN: Fees, Invoicing & Remarks */}
              <div className="space-y-4">
                <fieldset disabled={isViewer} className="space-y-4 disabled:opacity-85">
                  {/* 3. Invoicing, Fees & Financials */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 uppercase tracking-wider">
                      <DollarSign className="size-4 text-emerald-600" />
                      <span>3. Invoicing & Fee Breakdown</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleRecalculateTotalFee}
                      title="Click to recalculate Total Fee from Admin, Resource, Tuition, and Scholarship"
                      className="flex items-center gap-1.5 text-[10.5px] text-[#003D5C] bg-cyan-50 hover:bg-cyan-100 active:scale-95 px-2.5 py-1 rounded-lg font-bold border border-cyan-200 transition-all cursor-pointer shadow-2xs"
                    >
                      <Calculator className="size-3 text-[#009D9E]" />
                      <span>Auto Total Fee</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {/* Admin Fee */}
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-700">Admin Fee ($)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.admin_fee}
                        onChange={(e) => handleFeeChange('admin_fee', e.target.value)}
                        placeholder="0.00"
                        className="h-9 text-xs bg-white border-slate-200 text-slate-900 rounded-xl font-mono shadow-2xs"
                      />
                    </div>

                    {/* Resource Fee */}
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-700">Resource Fee ($)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.resource_fee}
                        onChange={(e) => handleFeeChange('resource_fee', e.target.value)}
                        placeholder="0.00"
                        className="h-9 text-xs bg-white border-slate-200 text-slate-900 rounded-xl font-mono shadow-2xs"
                      />
                    </div>

                    {/* Tuition Fee */}
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-700">Tuition Fee ($)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.tuition_fee}
                        onChange={(e) => handleFeeChange('tuition_fee', e.target.value)}
                        placeholder="0.00"
                        className="h-9 text-xs bg-white border-slate-200 text-slate-900 rounded-xl font-mono shadow-2xs"
                      />
                    </div>

                    {/* Scholarship */}
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-700">Scholarship ($)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.scholarship}
                        onChange={(e) => handleFeeChange('scholarship', e.target.value)}
                        placeholder="0.00"
                        className="h-9 text-xs bg-white border-slate-200 text-indigo-700 font-bold rounded-xl font-mono shadow-2xs"
                      />
                    </div>

                    {/* Total Fee (Auto-Calculated) */}
                    <div className="space-y-1 sm:col-span-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-[11px] font-extrabold text-emerald-900">Total Fee ($)</Label>
                        <span className="text-[9.5px] text-emerald-700 font-extrabold">Auto calculated</span>
                      </div>
                      <Input
                        type="number"
                        step="any"
                        value={formData.total_fee}
                        onChange={(e) => {
                          setIsManualTotalFee(true)
                          handleChange('total_fee', e.target.value)
                        }}
                        placeholder="0.00"
                        className="h-9 text-xs bg-emerald-50/80 border-emerald-300 text-emerald-950 font-extrabold rounded-xl font-mono shadow-2xs"
                      />
                    </div>

                    {/* Initial Payment ($) - previously Paid Amount */}
                    <div className="space-y-1 sm:col-span-1">
                      <Label className="text-[11px] font-bold text-slate-700">Initial Payment ($)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.paid_amount}
                        onChange={(e) => handleChange('paid_amount', e.target.value)}
                        placeholder="0.00"
                        className="h-9 text-xs bg-white border-slate-200 text-emerald-700 font-extrabold rounded-xl font-mono shadow-2xs"
                      />
                    </div>

                    {/* Total Paid ($) - New Field */}
                    <div className="space-y-1 sm:col-span-1">
                      <Label className="text-[11px] font-bold text-slate-700">Total Paid ($)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.total_paid}
                        onChange={(e) => handleChange('total_paid', e.target.value)}
                        placeholder="0.00"
                        className="h-9 text-xs bg-white border-slate-200 text-teal-700 font-extrabold rounded-xl font-mono shadow-2xs"
                      />
                    </div>

                    {/* Pending Invoice */}
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-700">Pending Inv</Label>
                      <Input
                        value={formData.pending_invoice}
                        onChange={(e) => handleChange('pending_invoice', e.target.value)}
                        placeholder="e.g. 1"
                        className="h-9 text-xs bg-white border-slate-200 text-rose-700 font-bold rounded-xl shadow-2xs"
                      />
                    </div>

                    {/* Pending Amount */}
                    <div className="space-y-1">
                      <Label className="text-[11px] font-bold text-slate-700">Pending Amt ($)</Label>
                      <Input
                        type="number"
                        step="any"
                        value={formData.pending_amount}
                        onChange={(e) => handleChange('pending_amount', e.target.value)}
                        placeholder="0.00"
                        className="h-9 text-xs bg-white border-slate-200 text-amber-600 font-extrabold rounded-xl font-mono shadow-2xs"
                      />
                    </div>

                    {/* Yet to Raised */}
                    <div className="space-y-1 sm:col-span-2">
                      <Label className="text-[11px] font-bold text-slate-700">Yet to Raised</Label>
                      <Input
                        value={formData.yet_to_raised}
                        onChange={(e) => handleChange('yet_to_raised', e.target.value)}
                        placeholder="e.g. 8100"
                        className="h-9 text-xs bg-white border-slate-200 text-emerald-800 font-bold rounded-xl font-mono shadow-2xs"
                      />
                    </div>
                  </div>

                  {/* Payment Plan Status: Pending & Raised */}
                  <div className="pt-3 border-t border-slate-100">
                    <Label className="text-xs font-bold text-slate-700">Payment Plan Status</Label>
                    <div className="grid grid-cols-2 gap-2 mt-1.5">
                      {['Pending', 'Raised'].map((st) => (
                        <button
                          type="button"
                          key={st}
                          onClick={() => handleChange('payment_status', st)}
                          className={`py-2 px-3 rounded-xl border text-xs font-extrabold transition-all cursor-pointer ${
                            formData.payment_status === st
                              ? 'bg-[#003D5C] text-white border-[#003D5C] shadow-sm'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Divided Month */}
                  <div className="pt-3 border-t border-slate-100 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <Calendar className="size-3.5 text-[#009D9E]" />
                        <span>Divided Month</span>
                      </Label>
                      <span className="text-[10px] text-slate-400 font-medium">Installments count (e.g. 4)</span>
                    </div>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      value={formData.divided_month}
                      onChange={(e) => handleChange('divided_month', e.target.value)}
                      placeholder="e.g. 4"
                      className="h-9 text-xs bg-white border-slate-200 text-[#003D5C] font-extrabold rounded-xl font-mono shadow-2xs focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E]"
                    />
                  </div>
                </div>

                {/* 4. Calculation BreakUp */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Calculator className="size-4 text-[#009D9E]" />
                      <span>Calculation BreakUp</span>
                    </Label>
                    {formData.calculation_breakup && (
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-bold border border-emerald-200/60">
                        Auto-Calculated
                      </span>
                    )}
                  </div>
                  <textarea
                    value={formData.calculation_breakup}
                    onChange={(e) => handleChange('calculation_breakup', e.target.value)}
                    placeholder="Auto-calculated (e.g. 4 installments 1750 or 5 installments 833 - Last Installment 835)"
                    rows={2}
                    className="w-full text-xs p-3 bg-white border border-slate-200 text-[#003D5C] font-mono font-bold focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl resize-none shadow-2xs"
                  />
                </div>

                {/* 5. Installment BreakUp */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
                  <Label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <FileText className="size-4 text-slate-500" />
                    <span>Installment BreakUp</span>
                  </Label>
                  <textarea
                    value={formData.remarks}
                    onChange={(e) => handleChange('remarks', e.target.value)}
                    placeholder="Enter notes, payment installments breakdown or schedule..."
                    rows={3}
                    className="w-full text-xs p-3 bg-white border border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl resize-none shadow-2xs font-medium"
                  />
                </div>

                {/* 6. Follow-up */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
                  <Label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <MessageSquare className="size-4 text-[#009D9E]" />
                    <span>Follow-up</span>
                  </Label>
                  <textarea
                    value={formData.follow_up}
                    onChange={(e) => handleChange('follow_up', e.target.value)}
                    placeholder="Enter follow-up notes, student call history, discussion updates or reminders..."
                    rows={3}
                    className="w-full text-xs p-3 bg-white border border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl resize-none shadow-2xs font-medium"
                  />
                </div>
              </fieldset>

              {/* 7. Admin Comments */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <MessageSquareQuote className="size-4 text-[#003D5C]" />
                    <span>Admin Comments</span>
                  </Label>
                  {isViewer ? (
                    <span className="text-[10px] text-cyan-800 bg-cyan-50 px-2.5 py-0.5 rounded-full font-bold border border-cyan-200 shadow-2xs">
                      Editable by Viewer
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-500 bg-slate-50 px-2 py-0.5 rounded-full font-bold border border-slate-200">
                      Full Access
                    </span>
                  )}
                </div>
                <textarea
                  value={formData.admin_comments}
                  onChange={(e) => handleChange('admin_comments', e.target.value)}
                  placeholder="Enter admin comments, review remarks, notes or instructions..."
                  rows={3}
                  className="w-full text-xs p-3 bg-white border border-slate-200 text-slate-900 focus:border-[#009D9E] focus:ring-1 focus:ring-[#009D9E] rounded-xl resize-none shadow-2xs font-medium"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100 h-10 px-5 rounded-xl text-xs font-bold cursor-pointer"
          >
            Cancel
          </Button>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="bg-[#003D5C] hover:bg-[#002b42] text-white font-bold h-10 px-6 rounded-xl text-xs gap-2 shadow-sm transition-all cursor-pointer border border-cyan-500/20"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>{isViewer ? 'Saving Comments...' : 'Saving to Database...'}</span>
              </>
            ) : isViewer ? (
              <>
                <Save className="size-4" />
                <span>Save Admin Comments</span>
              </>
            ) : isEditMode ? (
              <>
                <Save className="size-4" />
                <span>Update Student Record</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4" />
                <span>Save Student Entry</span>
              </>
            )}
          </Button>
        </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
