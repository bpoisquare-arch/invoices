'use client'

import React, { useState, useMemo } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Search,
  ChevronDown,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  MoreHorizontal,
  Eye,
  Edit2,
  Trash2,
  Copy,
  Download,
  Filter,
  Layers,
  GraduationCap,
  Building2,
  Calendar,
  Check,
  RotateCcw,
  AlertTriangle,
  Loader2,
  PlusCircle,
  UploadCloud,
  X,
  BadgePercent,
  CheckCircle2,
} from 'lucide-react'
import type { AimtReportRecord } from '@/types/database.types'
import TablePagination from '@/components/ui/table-pagination'
import { formatToDDMMYY } from '@/lib/utils'
import { SearchableCombobox, type ComboboxOption } from '@/components/ui/combobox'
import { PREDEFINED_AGENTS } from '@/lib/constants/aimt-agents'

export { PREDEFINED_AGENTS }

export const AGENT_OPTIONS: ComboboxOption[] = [
  { value: 'all', label: 'All' },
  { value: 'blank', label: 'Blanks' },
  ...PREDEFINED_AGENTS.map((agent) => ({ value: agent, label: agent })),
  { value: 'others', label: 'Others' },
]

function normalizeAgent(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function isAgentBlank(agent: string | null | undefined): boolean {
  if (!agent) return true
  const trimmed = agent.trim().toLowerCase()
  return (
    trimmed === '' ||
    trimmed === '-' ||
    trimmed === 'null' ||
    trimmed === 'undefined' ||
    trimmed === 'n/a'
  )
}

function matchSpecificAgent(recordAgent: string, targetAgent: string): boolean {
  const rNorm = normalizeAgent(recordAgent)
  const tNorm = normalizeAgent(targetAgent)

  if (rNorm === tNorm) return true

  switch (targetAgent) {
    case 'ABC Overseas Consultants':
      return rNorm.includes('abcoverseas') || (rNorm.includes('abc') && rNorm.includes('overseas'))
    case 'Abdul Education':
      return rNorm.includes('abduledu') || rNorm.includes('abdul')
    case 'Brightpath Consultancy Group':
      return rNorm.includes('brightpath') || (rNorm.includes('bright') && rNorm.includes('path'))
    case 'Dream Education':
      return rNorm.includes('dreamedu') || rNorm.includes('dream')
    case 'Edlink Australia':
      return rNorm.includes('edlink') && rNorm.includes('australia')
    case 'Edlink Pakistan':
      return rNorm.includes('edlink') && rNorm.includes('pakistan')
    case 'Grace International Education':
      return rNorm.includes('graceintern') || (rNorm.includes('grace') && rNorm.includes('international')) || rNorm.includes('grace')
    case 'Marriott Education':
      return rNorm.includes('marriott') || rNorm.includes('marriot')
    case 'Muskan Consultants':
      return rNorm.includes('muskan')
    case 'NexGen Consultants':
      return rNorm.includes('nexgen')
    case 'Oceanian Migration And Education Consultants':
      return rNorm.includes('oceanian') || rNorm.includes('omec')
    case 'Rashi (Study Directions)':
      return rNorm.includes('rashi')
    case 'Sanguine Migration':
      return rNorm.includes('sanguine')
    case 'Simran Consultant':
      return rNorm.includes('simran')
    case 'Student Pro Education Consultancy':
      return rNorm.includes('studentpro') || (rNorm.includes('student') && rNorm.includes('pro'))
    case 'Study Directions':
      return rNorm.includes('studydirection')
    case 'Ubaid Raza':
      return rNorm.includes('ubaid')
    case 'Umais Ahmed':
      return rNorm.includes('umais')
    case 'VicPak Education Migration':
      return rNorm.includes('vicpak')
    case 'World Class Consultant':
      return rNorm.includes('worldclass') || (rNorm.includes('world') && rNorm.includes('class'))
    case 'ZEN Migration & Education Services':
      return rNorm.includes('zen')
    case 'Zunair Imtiaz':
      return rNorm.includes('zunair')
    case 'Solve Education & Migration':
      return rNorm.includes('solve')
    case 'Suzzie Dollie':
      return rNorm.includes('suzzie') || rNorm.includes('dollie')
    case 'IEXCEL Group':
    case 'IEXCEL GROUP':
      return rNorm.includes('iexcel')
    case 'AI Global Education & Migration':
      return rNorm.includes('aiglobal') || (rNorm.includes('ai') && rNorm.includes('global'))
    case 'Asees Ur Rehman':
    case 'ASEES UR REHMAN':
      return rNorm.includes('asees') && (rNorm.includes('rehman') || rNorm.includes('rahman'))
    case 'Optimistic Education':
      return rNorm.includes('optimistic')
    case 'UniKey Global':
      return rNorm.includes('unikey')
    case 'Expert Education':
      return rNorm.includes('expertedu') || (rNorm.includes('expert') && rNorm.includes('education')) || rNorm === 'expert'
    case 'Divya Makkar (Direct Agent)':
      return rNorm.includes('divya') || rNorm.includes('makkar')
    case 'Nishi Goyal (Direct Agent)':
      return rNorm.includes('nishi') || rNorm.includes('goyal')
    case 'Kartik (Direct Agent)':
      return rNorm.includes('kartik')
    case 'Merit Consultancy':
      return rNorm.includes('merit')
    case 'AEG Study and Travel & Aussy Education Group':
      return rNorm.includes('aeg') || rNorm.includes('aussy')
    case 'Atlas Education':
      return rNorm.includes('atlasedu') || rNorm === 'atlas' || (rNorm.includes('atlas') && rNorm.includes('education'))
    case 'Australia Study PTY LTD':
      return rNorm.includes('australiastudy')
    case 'YES Education':
      return rNorm.includes('yesedu') || rNorm === 'yes' || (rNorm.includes('yes') && rNorm.includes('education'))
    case 'Balance Education':
      return rNorm.includes('balanceedu') || rNorm === 'balance' || (rNorm.includes('balance') && rNorm.includes('education'))
    case 'Danfe International':
      return rNorm.includes('danfe')
    case 'Discover Education':
      return rNorm.includes('discoveredu') || rNorm === 'discover' || (rNorm.includes('discover') && rNorm.includes('education'))
    case 'Down Under Education Pty Ltd':
      return rNorm.includes('downunder')
    case 'Education Aware':
      return rNorm.includes('educationaware') || rNorm.includes('eduaware')
    case 'First One Education Migration':
      return rNorm.includes('firstone')
    case 'HOPE EDUCATION AND VISA CENTRE':
      return rNorm.includes('hopeedu') || (rNorm.includes('hope') && (rNorm.includes('education') || rNorm.includes('visa')))
    case 'IAE Edu Net':
      return rNorm.includes('iaeedunet') || rNorm.includes('iaeeducation') || rNorm.startsWith('iae')
    case 'NZAVI CONSULTING':
      return rNorm.includes('nzavi')
    case 'RACC International':
      return rNorm.includes('racc')
    case 'Sparkle Plus Consulting':
      return rNorm.includes('sparkle')
    case 'Star Smile Education':
      return rNorm.includes('starsmile')
    case 'Stellar Education & Visa Centre':
      return rNorm.includes('stellar')
    case 'Think Higher Consultants':
      return rNorm.includes('thinkhigher')
    case 'Tycoon Education':
      return rNorm.includes('tycoon')
    case 'U&I Global':
      return rNorm.includes('uiglobal') || rNorm.includes('uandi')
    case 'Universal Study & Visa Services':
      return rNorm.includes('universalstudy') || (rNorm.includes('universal') && (rNorm.includes('study') || rNorm.includes('visa')))
    case 'Victory Education':
      return rNorm.includes('victoryedu') || rNorm === 'victory' || (rNorm.includes('victory') && rNorm.includes('education'))
    case 'Xuan Education & Migration Services (XMES':
      return rNorm.includes('xuan') || rNorm.includes('xmes')
    case 'Prominence Employment':
      return rNorm.includes('prominence')
    case 'Shade Zubaidah':
      return rNorm.includes('Shade')
    case 'Nexa consultants':
      return rNorm.includes('Nexa consultants')
    default:
      return rNorm.includes(tNorm) || tNorm.includes(rNorm)
  }
}

function matchAgentFilter(recordAgent: string | null | undefined, filterValue: string): boolean {
  if (filterValue === 'all') return true

  const isBlank = isAgentBlank(recordAgent)

  if (filterValue === 'blank') {
    return isBlank
  }

  if (isBlank) return false

  const agentStr = recordAgent!.trim()

  if (filterValue === 'others') {
    return !PREDEFINED_AGENTS.some((definedAgent) => matchSpecificAgent(agentStr, definedAgent))
  }

  return matchSpecificAgent(agentStr, filterValue)
}

function extractDateMonth(val: string | null | undefined): number | null {
  if (!val || typeof val !== 'string') return null
  const s = val.trim()
  if (!s || s === '-' || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined') return null

  // 1. YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss
  const ymd = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (ymd) {
    const m = parseInt(ymd[2], 10)
    return m >= 1 && m <= 12 ? m : null
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const dmy = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/)
  if (dmy) {
    const m = parseInt(dmy[2], 10)
    return m >= 1 && m <= 12 ? m : null
  }

  // 3. Excel serial number (5 digits)
  if (/^\d{5}$/.test(s)) {
    const num = parseInt(s, 10)
    const d = new Date((num - 25569) * 86400 * 1000)
    if (!isNaN(d.getTime())) {
      return d.getUTCMonth() + 1
    }
  }

  // 4. Date.parse
  const d = new Date(s)
  if (!isNaN(d.getTime())) {
    return d.getMonth() + 1
  }

  return null
}

interface ReportDataTableProps {
  records: AimtReportRecord[]
  isLoading?: boolean
  selectedIds: string[]
  onSelectChange: (ids: string[]) => void
  onViewRecord: (record: AimtReportRecord) => void
  onAddEntry?: () => void
  onImportExcel?: () => void
  onEditRecord?: (record: AimtReportRecord) => void
  onDeleteRecord?: (record: AimtReportRecord) => Promise<void>
  onDeleteSelected?: (ids: string[]) => Promise<void>
  onClearStatusSelected?: (ids: string[]) => Promise<void>
  onSetCommissionEligibility?: (ids: string[], eligible: boolean) => Promise<void>
  availableAgents?: string[]
  availableIntakes?: string[]
  onExportFiltered?: (exportRows: AimtReportRecord[]) => void
  onFilteredRecordsChange?: (filtered: AimtReportRecord[]) => void
  onStatusUpdate?: (record: AimtReportRecord, status: string) => Promise<void>
}

type SortField = 'student_name' | 'pending_invoice' | 'pending_amount' | 'yet_to_raised' | 'course' | 'intake' | 'end_date' | 'coe_issued_date'
type SortOrder = 'asc' | 'desc'

function parseDateValue(val: string | null | undefined): number {
  if (!val || typeof val !== 'string') return 0
  const trimmed = val.trim()
  if (!trimmed || trimmed === '-') return 0

  // 5-digit Excel serial number
  if (/^\d{5}$/.test(trimmed)) {
    const num = parseInt(trimmed, 10)
    return (num - 25569) * 86400 * 1000
  }

  // match DD/MM/YYYY or DD-MM-YYYY or DD.MM.YYYY
  const ddmmyyyy = trimmed.match(/^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/)
  if (ddmmyyyy) {
    const d = parseInt(ddmmyyyy[1], 10)
    const m = parseInt(ddmmyyyy[2], 10) - 1
    const y = parseInt(ddmmyyyy[3], 10)
    return new Date(y, m, d).getTime() || 0
  }

  // match YYYY-MM-DD
  const yyyymmdd = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/)
  if (yyyymmdd) {
    const y = parseInt(yyyymmdd[1], 10)
    const m = parseInt(yyyymmdd[2], 10) - 1
    const d = parseInt(yyyymmdd[3], 10)
    return new Date(y, m, d).getTime() || 0
  }

  const parsed = Date.parse(trimmed)
  return isNaN(parsed) ? 0 : parsed
}

export default function ReportDataTable({
  records,
  isLoading = false,
  selectedIds,
  onSelectChange,
  onViewRecord,
  onAddEntry,
  onImportExcel,
  onEditRecord,
  onDeleteRecord,
  onDeleteSelected,
  onClearStatusSelected,
  onSetCommissionEligibility,
  onExportFiltered,
  onFilteredRecordsChange,
  onStatusUpdate,
}: ReportDataTableProps) {
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string>('all')
  const [selectedMarkStatus, setSelectedMarkStatus] = useState<string>('all')
  const [selectedDocument, setSelectedDocument] = useState<string>('all')
  const [selectedAgent, setSelectedAgent] = useState<string>('all')
  const [selectedCoeMonth, setSelectedCoeMonth] = useState<string>('all')

  // Sorting State
  const [sortField, setSortField] = useState<SortField>('student_name')
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState<number>(10)

  // Delete Confirmation State
  const [recordToDelete, setRecordToDelete] = useState<AimtReportRecord | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Bulk Delete State
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false)
  const [isBulkDeleting, setIsBulkDeleting] = useState(false)

  // Bulk Clear Status State
  const [isBulkClearStatusOpen, setIsBulkClearStatusOpen] = useState(false)
  const [isBulkClearingStatus, setIsBulkClearingStatus] = useState(false)

  // Bulk Commission Eligibility State
  const [isBulkEligibleOpen, setIsBulkEligibleOpen] = useState(false)
  const [isBulkSettingEligible, setIsBulkSettingEligible] = useState(false)

  // Compute available document types dynamically
  const availableDocuments = useMemo(() => {
    const set = new Set<string>(['CoE', 'VoE', 'Offer Letter'])
    records.forEach((r) => {
      if (r.document && r.document.trim()) {
        set.add(r.document.trim())
      }
    })
    return Array.from(set)
  }, [records])

  // Format Currency
  const formatAUD = (amount: number | null | undefined) => {
    return new Intl.NumberFormat('en-AU', {
      style: 'currency',
      currency: 'AUD',
      maximumFractionDigits: 0,
    }).format(amount || 0)
  }

  // Filter & Sort Pipeline
  const filteredRecords = useMemo(() => {
    let list = [...records]

    // 1. Text Search Filter
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim()
      list = list.filter((r) => {
        return (
          r.student_name?.toLowerCase().includes(q) ||
          r.course?.toLowerCase().includes(q) ||
          r.student_id?.toLowerCase().includes(q) ||
          r.document?.toLowerCase().includes(q) ||
          r.status?.toLowerCase().includes(q) ||
          r.agent?.toLowerCase().includes(q) ||
          r.email_id?.toLowerCase().includes(q) ||
          r.phone_no?.toLowerCase().includes(q) ||
          r.remarks?.toLowerCase().includes(q) ||
          ((r as any).calculation_breakup && String((r as any).calculation_breakup).toLowerCase().includes(q)) ||
          ((r.extra_data as any)?.calculation_breakup && String((r.extra_data as any).calculation_breakup).toLowerCase().includes(q)) ||
          ((r as any).follow_up && String((r as any).follow_up).toLowerCase().includes(q)) ||
          ((r.extra_data as any)?.follow_up && String((r.extra_data as any).follow_up).toLowerCase().includes(q)) ||
          ((r as any).admin_comments && String((r as any).admin_comments).toLowerCase().includes(q)) ||
          ((r.extra_data as any)?.admin_comments && String((r.extra_data as any).admin_comments).toLowerCase().includes(q))
        )
      })
    }

    // 2. Student ID Status Filter
    if (selectedStatus !== 'all') {
      const targetStatus = selectedStatus.toLowerCase().trim()
      list = list.filter((r) => {
        const normStatus = (r.status || '').toLowerCase().trim()
        if (targetStatus === 'current') {
          return normStatus === 'current' || ['invoice raised', 'need advise', 'need advice', 'course end', 'payment received', 'partial paid', 'defaulter', 'paid to agent', 'paid agent', 'invoice in future'].includes(normStatus)
        }
        return normStatus === targetStatus
      })
    }

    // 2b. Mark Status Filter (Invoice Raised / Need Advise / Course End / Payment Received / Partial Paid / Defaulter / Paid to Agent / Invoice in Future / Blank)
    if (selectedMarkStatus !== 'all') {
      if (selectedMarkStatus === 'blank') {
        list = list.filter((r) => {
          const norm = (r.status || '').toLowerCase().trim()
          return (
            !norm.includes('invoice raised') &&
            !norm.includes('need advise') &&
            !norm.includes('need advice') &&
            !norm.includes('course end') &&
            !norm.includes('payment received') &&
            !norm.includes('partial paid') &&
            !norm.includes('defaulter') &&
            !norm.includes('paid to agent') &&
            !norm.includes('paid agent') &&
            !norm.includes('invoice in future')
          )
        })
      } else {
        const targetMark = selectedMarkStatus.toLowerCase().trim()
        list = list.filter((r) => {
          const norm = (r.status || '').toLowerCase().trim()
          return norm === targetMark || norm.includes(targetMark)
        })
      }
    }

    // 3. Document Type Filter
    if (selectedDocument !== 'all') {
      list = list.filter((r) => {
        const doc = (r.document || '').toLowerCase().trim()
        if (selectedDocument === 'CoE') return doc.includes('coe')
        if (selectedDocument === 'VoE') return doc.includes('voe')
        if (selectedDocument === 'Offer Letter') return doc.includes('offer')
        return doc === selectedDocument.toLowerCase().trim()
      })
    }

    // 4. Agent / Consultant Filter
    if (selectedAgent !== 'all') {
      list = list.filter((r) => matchAgentFilter(r.agent, selectedAgent))
    }

    // 5. COE Month Filter
    if (selectedCoeMonth !== 'all') {
      if (selectedCoeMonth === 'blank') {
        list = list.filter((r) => extractDateMonth(r.coe_issued_date) === null)
      } else {
        const targetMonthNum = parseInt(selectedCoeMonth, 10)
        list = list.filter((r) => extractDateMonth(r.coe_issued_date) === targetMonthNum)
      }
    }

    // 6. Sorting
    list.sort((a, b) => {
      if (sortField === 'intake' || sortField === 'end_date' || sortField === 'coe_issued_date') {
        const aDate = parseDateValue(a[sortField])
        const bDate = parseDateValue(b[sortField])
        if (aDate && bDate) {
          return sortOrder === 'asc' ? aDate - bDate : bDate - aDate
        }
        if (aDate && !bDate) return sortOrder === 'asc' ? -1 : 1
        if (!aDate && bDate) return sortOrder === 'asc' ? 1 : -1
        const aStr = String(a[sortField] || '').toLowerCase()
        const bStr = String(b[sortField] || '').toLowerCase()
        return sortOrder === 'asc' ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr)
      }

      let aVal: any = a[sortField] ?? ''
      let bVal: any = b[sortField] ?? ''

      if (sortField === 'pending_amount') {
        aVal = Number(aVal) || 0
        bVal = Number(bVal) || 0
        return sortOrder === 'asc' ? aVal - bVal : bVal - aVal
      }

      if (typeof aVal === 'string') aVal = aVal.toLowerCase()
      if (typeof bVal === 'string') bVal = bVal.toLowerCase()

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

    return list
  }, [records, searchTerm, selectedStatus, selectedMarkStatus, selectedDocument, selectedAgent, selectedCoeMonth, sortField, sortOrder])

  // Notify parent of filtered records
  React.useEffect(() => {
    onFilteredRecordsChange?.(filteredRecords)
  }, [filteredRecords, onFilteredRecordsChange])

  // Pagination calculation
  const totalRows = filteredRecords.length
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return filteredRecords.slice(start, start + pageSize)
  }, [filteredRecords, currentPage, pageSize])

  // Selection Logic
  const allCurrentPageSelected =
    paginatedRecords.length > 0 && paginatedRecords.every((r) => selectedIds.includes(r.id))

  function handleSelectAll(checked: boolean) {
    if (checked) {
      const pageIds = paginatedRecords.map((r) => r.id)
      const merged = Array.from(new Set([...selectedIds, ...pageIds]))
      onSelectChange(merged)
    } else {
      const pageIds = paginatedRecords.map((r) => r.id)
      const remaining = selectedIds.filter((id) => !pageIds.includes(id))
      onSelectChange(remaining)
    }
  }

  function handleSelectRow(id: string, checked: boolean) {
    if (checked) {
      onSelectChange([...selectedIds, id])
    } else {
      onSelectChange(selectedIds.filter((item) => item !== id))
    }
  }

  function toggleSort(field: SortField) {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
  }

  const handleConfirmDelete = async () => {
    if (!recordToDelete || !onDeleteRecord) return
    setIsDeleting(true)
    try {
      await onDeleteRecord(recordToDelete)
      setRecordToDelete(null)
    } catch (err: any) {
      alert(err.message || 'Failed to delete record.')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0 || !onDeleteSelected) return
    setIsBulkDeleting(true)
    try {
      await onDeleteSelected(selectedIds)
      setIsBulkDeleteOpen(false)
    } catch (err: any) {
      alert(err.message || 'Failed to delete selected records.')
    } finally {
      setIsBulkDeleting(false)
    }
  }

  const handleConfirmBulkClearStatus = async () => {
    if (selectedIds.length === 0 || !onClearStatusSelected) return
    setIsBulkClearingStatus(true)
    try {
      await onClearStatusSelected(selectedIds)
      setIsBulkClearStatusOpen(false)
    } catch (err: any) {
      alert(err.message || 'Failed to clear status for selected records.')
    } finally {
      setIsBulkClearingStatus(false)
    }
  }

  const handleConfirmBulkEligible = async (eligible: boolean) => {
    if (selectedIds.length === 0 || !onSetCommissionEligibility) return
    setIsBulkSettingEligible(true)
    try {
      await onSetCommissionEligibility(selectedIds, eligible)
      setIsBulkEligibleOpen(false)
    } catch (err: any) {
      alert(err.message || 'Failed to update commission eligibility.')
    } finally {
      setIsBulkSettingEligible(false)
    }
  }

  const hasActiveFilters = Boolean(
    searchTerm.trim() ||
    selectedStatus !== 'all' ||
    selectedMarkStatus !== 'all' ||
    selectedDocument !== 'all' ||
    selectedAgent !== 'all' ||
    selectedCoeMonth !== 'all'
  )

  return (
    <div className="w-full space-y-4">
      {/* Top Controls & Filters Card */}
      <div className="bg-gradient-to-r from-white via-slate-50/70 to-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-xs space-y-3.5">
        {/* Tier 1: Search Bar (Generous Width) + Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Left: Search filter input with full remaining width */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-[#009D9E]" />
            <Input
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search student name, ID, agent, course, document, remarks..."
              className="w-full pl-10 pr-9 bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 rounded-xl text-xs h-10 focus-visible:ring-2 focus-visible:ring-[#009D9E]/30 focus-visible:border-[#009D9E] shadow-2xs font-medium transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('')
                  setCurrentPage(1)
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 size-5 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
                title="Clear search"
              >
                <X className="size-3" />
              </button>
            )}
          </div>

          {/* Right: Actions (Bulk selection buttons & Add Entry) */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap sm:flex-nowrap">
            {/* Bulk Clear Status Button */}
            {selectedIds.length > 0 && onClearStatusSelected && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsBulkClearStatusOpen(true)}
                className="border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 hover:border-amber-400 h-10 px-3.5 rounded-xl text-xs gap-1.5 shadow-2xs font-bold cursor-pointer shrink-0 animate-in fade-in"
                title="Remove monthly status marks from selected records"
              >
                <RotateCcw className="size-3.5 text-amber-600" />
                <span>Clear Status ({selectedIds.length})</span>
              </Button>
            )}

            {/* Bulk Delete Selected Button */}
            {selectedIds.length > 0 && onDeleteSelected && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsBulkDeleteOpen(true)}
                className="border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:border-rose-400 h-10 px-3.5 rounded-xl text-xs gap-1.5 shadow-2xs font-bold cursor-pointer shrink-0 animate-in fade-in"
                title="Delete all selected student records directly from live database"
              >
                <Trash2 className="size-3.5 text-rose-600" />
                <span>Delete ({selectedIds.length})</span>
              </Button>
            )}

            {/* Add Entry Button */}
            {onAddEntry && (
              <Button
                size="sm"
                onClick={onAddEntry}
                className="bg-gradient-to-r from-[#003D5C] to-[#002b42] hover:from-[#002b42] hover:to-[#001f30] text-white h-10 px-5 rounded-xl text-xs font-bold gap-2 shadow-sm transition-all cursor-pointer shrink-0 border border-cyan-500/20"
              >
                <PlusCircle className="size-4 text-cyan-300" />
                <span>Add Entry</span>
              </Button>
            )}
          </div>
        </div>

        {/* Tier 2: Filter Toolbar (5 Dropdowns + Reset + Live Result Counter) */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pt-3 border-t border-slate-200/70">
          {/* Left: Filter dropdowns group */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-slate-500 font-bold text-[11px] uppercase tracking-wider mr-1 select-none">
              <Filter className="size-3.5 text-[#009D9E]" />
              <span>Filters:</span>
            </span>

            {/* 1. Mark Status */}
            <div className="relative flex items-center min-w-[145px]">
              <select
                value={selectedMarkStatus}
                onChange={(e) => {
                  setSelectedMarkStatus(e.target.value)
                  setCurrentPage(1)
                }}
                className={`w-full h-9.5 pl-3.5 pr-8 text-xs font-semibold rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#009D9E]/30 shadow-2xs transition-all appearance-none border ${
                  selectedMarkStatus !== 'all'
                    ? 'border-[#009D9E] bg-cyan-100/90 text-[#003D5C] font-extrabold shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <option value="all">Mark Status: All</option>
                <option value="blank">Blank</option>
                <option value="Invoice Raised">Invoice Raised</option>
                <option value="Need Advise">Need Advise</option>
                <option value="Course End">Course End</option>
                <option value="Payment Received">Payment Received</option>
                <option value="Partial Paid">Partial Paid</option>
                <option value="Defaulter">Defaulter</option>
                <option value="Paid to Agent">Paid to Agent</option>
                <option value="Invoice in Future">Invoice in Future</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
            </div>

            {/* 2. Status */}
            <div className="relative flex items-center min-w-[125px]">
              <select
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value)
                  setCurrentPage(1)
                }}
                className={`w-full h-9.5 pl-3.5 pr-8 text-xs font-semibold rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#009D9E]/30 shadow-2xs transition-all appearance-none border ${
                  selectedStatus !== 'all'
                    ? 'border-[#009D9E] bg-cyan-50/80 text-[#003D5C] font-bold'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <option value="all">Status: All</option>
                <option value="Current">Status: Current</option>
                <option value="Future">Status: Future</option>
                <option value="Cancelled">Status: Cancelled</option>
                <option value="Completed">Status: Completed</option>
                <option value="Deferred">Status: Deferred</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
            </div>

            {/* 3. Document */}
            <div className="relative flex items-center min-w-[135px]">
              <select
                value={selectedDocument}
                onChange={(e) => {
                  setSelectedDocument(e.target.value)
                  setCurrentPage(1)
                }}
                className={`w-full h-9.5 pl-3.5 pr-8 text-xs font-semibold rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#009D9E]/30 shadow-2xs transition-all appearance-none border ${
                  selectedDocument !== 'all'
                    ? 'border-[#009D9E] bg-cyan-50/80 text-[#003D5C] font-bold'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <option value="all">Document: All</option>
                <option value="CoE">Document: CoE</option>
                <option value="VoE">Document: VoE</option>
                <option value="Offer Letter">Document: Offer Letter</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
            </div>

            {/* 4. Agent */}
            <div className="relative flex items-center min-w-[170px] max-w-[220px]">
              <SearchableCombobox
                options={AGENT_OPTIONS}
                value={selectedAgent}
                onSelect={(val) => {
                  setSelectedAgent(val)
                  setCurrentPage(1)
                }}
                placeholder="Agent: All"
                searchPlaceholder="Search agent..."
                emptyText="No agents found."
                popoverWidth="w-[280px]"
                prefix="Agent: "
                triggerClassName={`w-full h-9.5 text-xs font-semibold rounded-xl cursor-pointer shadow-2xs transition-all border ${
                  selectedAgent !== 'all'
                    ? 'border-[#009D9E] bg-cyan-100/90 text-[#003D5C] font-extrabold shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              />
            </div>

            {/* 5. COE Month */}
            <div className="relative flex items-center min-w-[145px]">
              <select
                value={selectedCoeMonth}
                onChange={(e) => {
                  setSelectedCoeMonth(e.target.value)
                  setCurrentPage(1)
                }}
                className={`w-full h-9.5 pl-3.5 pr-8 text-xs font-semibold rounded-xl cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#009D9E]/30 shadow-2xs transition-all appearance-none border ${
                  selectedCoeMonth !== 'all'
                    ? 'border-[#009D9E] bg-cyan-100/90 text-[#003D5C] font-extrabold shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <option value="all">COE Month: All</option>
                <option value="blank">Blank</option>
                <option value="1">January</option>
                <option value="2">February</option>
                <option value="3">March</option>
                <option value="4">April</option>
                <option value="5">May</option>
                <option value="6">June</option>
                <option value="7">July</option>
                <option value="8">August</option>
                <option value="9">September</option>
                <option value="10">October</option>
                <option value="11">November</option>
                <option value="12">December</option>
              </select>
              <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
            </div>

            {/* Reset Filters button */}
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm('')
                  setSelectedStatus('all')
                  setSelectedMarkStatus('all')
                  setSelectedDocument('all')
                  setSelectedAgent('all')
                  setSelectedCoeMonth('all')
                  setCurrentPage(1)
                }}
                className="h-9.5 px-3 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl cursor-pointer font-bold shrink-0 transition-colors"
                title="Reset search & filters"
              >
                <RotateCcw className="size-3.5 mr-1 text-rose-500" />
                <span>Reset</span>
              </Button>
            )}
          </div>

          {/* Right: Record count indicator */}
          <div className="text-xs font-medium text-slate-500 shrink-0 self-center hidden sm:block">
            Showing <span className="font-extrabold text-[#003D5C]">{filteredRecords.length}</span> of{' '}
            <span className="font-bold text-slate-700">{records.length}</span> students
          </div>
        </div>
      </div>

      {/* Selection Action Banner */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 bg-gradient-to-r from-cyan-50 via-teal-50/60 to-cyan-50 border border-cyan-200/80 rounded-2xl text-xs text-slate-800 animate-in fade-in shadow-2xs">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center size-5 rounded-full bg-[#003D5C] text-white text-[10px] font-bold">
              {selectedIds.length}
            </span>
            <span className="font-semibold text-[#003D5C]">
              student record(s) selected
            </span>
            {selectedIds.length < filteredRecords.length && (
              <button
                type="button"
                onClick={() => onSelectChange(filteredRecords.map((r) => r.id))}
                className="ml-2 font-bold text-[#009D9E] hover:text-[#007A7A] hover:underline cursor-pointer transition-colors"
              >
                Select all {filteredRecords.length} records in this view
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => onSelectChange([])}
              className="font-bold text-slate-500 hover:text-slate-800 cursor-pointer transition-colors"
            >
              Clear selection
            </button>
            {onSetCommissionEligibility && (
              <Button
                size="sm"
                onClick={() => setIsBulkEligibleOpen(true)}
                className="h-8 px-3.5 text-xs font-bold bg-[#003D5C] hover:bg-[#002b40] text-cyan-200 rounded-xl gap-1.5 shadow-2xs cursor-pointer transition-all border border-cyan-500/30"
                title="Mark selected student records as eligible for Agent Commission & Payouts"
              >
                <BadgePercent className="size-3.5 text-cyan-300" />
                <span>Eligible for Commission Payout ({selectedIds.length})</span>
              </Button>
            )}
            {onClearStatusSelected && (
              <Button
                size="sm"
                onClick={() => setIsBulkClearStatusOpen(true)}
                className="h-8 px-3.5 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white rounded-xl gap-1.5 shadow-2xs cursor-pointer transition-all border border-amber-600/20"
                title="Remove monthly status from selected entries"
              >
                <RotateCcw className="size-3.5" />
                <span>Clear Status ({selectedIds.length})</span>
              </Button>
            )}
            {onDeleteSelected && (
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setIsBulkDeleteOpen(true)}
                className="h-8 px-3.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl gap-1.5 shadow-2xs cursor-pointer"
              >
                <Trash2 className="size-3.5" />
                <span>Delete Selected ({selectedIds.length})</span>
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Main Table Card (Classic Deep Navy Header & Polished Rows) */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            {/* Table Header: Exactly STUDENT NAME, PENDING INV, PENDING AMOUNT, YET TO RAISED, COURSE, INTAKE DATE, END DATE, Actions */}
            <thead>
              <tr className="bg-[#002D42] text-white text-[11px] font-bold uppercase tracking-wider select-none border-b border-[#002D42]">
                {/* Checkbox Header */}
                <th className="p-3.5 w-10 text-center">
                  <Checkbox
                    checked={allCurrentPageSelected}
                    onCheckedChange={(checked) => handleSelectAll(Boolean(checked))}
                    aria-label="Select all"
                    className="border-slate-400/80 data-[state=checked]:bg-cyan-400 data-[state=checked]:text-[#002D42] data-[state=checked]:border-cyan-400"
                  />
                </th>

                {/* 1. Student Name */}
                <th
                  onClick={() => toggleSort('student_name')}
                  className="p-3.5 min-w-[200px] cursor-pointer hover:text-cyan-300 transition-colors group select-none"
                  title="Sort by Student Name"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Student Name</span>
                    {sortField === 'student_name' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      ) : (
                        <ArrowDown className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      )
                    ) : (
                      <ArrowUpDown className="size-3 text-cyan-400/40 group-hover:text-cyan-300" />
                    )}
                  </div>
                </th>

                {/* 2. Pending Invoice */}
                <th
                  onClick={() => toggleSort('pending_invoice')}
                  className="p-3.5 w-28 text-center cursor-pointer hover:text-cyan-300 transition-colors group select-none"
                  title="Sort by Pending Invoice"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span>Pending Inv</span>
                    {sortField === 'pending_invoice' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      ) : (
                        <ArrowDown className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      )
                    ) : (
                      <ArrowUpDown className="size-3 text-cyan-400/40 group-hover:text-cyan-300" />
                    )}
                  </div>
                </th>

                {/* 3. Pending Amount */}
                <th
                  onClick={() => toggleSort('pending_amount')}
                  className="p-3.5 min-w-[130px] text-right cursor-pointer hover:text-cyan-300 transition-colors group select-none font-mono"
                  title="Sort by Pending Amount"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>Pending Amount</span>
                    {sortField === 'pending_amount' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      ) : (
                        <ArrowDown className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      )
                    ) : (
                      <ArrowUpDown className="size-3 text-cyan-400/40 group-hover:text-cyan-300" />
                    )}
                  </div>
                </th>

                {/* 4. Yet to Raised */}
                <th
                  onClick={() => toggleSort('yet_to_raised')}
                  className="p-3.5 min-w-[120px] text-center cursor-pointer hover:text-cyan-300 transition-colors group select-none"
                  title="Sort by Yet to Raised"
                >
                  <div className="flex items-center justify-center gap-1.5">
                    <span>Yet to Raised</span>
                    {sortField === 'yet_to_raised' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      ) : (
                        <ArrowDown className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      )
                    ) : (
                      <ArrowUpDown className="size-3 text-cyan-400/40 group-hover:text-cyan-300" />
                    )}
                  </div>
                </th>

                {/* 5. Course */}
                <th
                  onClick={() => toggleSort('course')}
                  className="p-3.5 min-w-[220px] cursor-pointer hover:text-cyan-300 transition-colors group select-none"
                  title="Sort by Course"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Course</span>
                    {sortField === 'course' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      ) : (
                        <ArrowDown className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      )
                    ) : (
                      <ArrowUpDown className="size-3 text-cyan-400/40 group-hover:text-cyan-300" />
                    )}
                  </div>
                </th>

                {/* 6. Intake Date */}
                <th
                  onClick={() => toggleSort('intake')}
                  className="p-3.5 min-w-[120px] cursor-pointer hover:text-cyan-300 transition-colors group select-none"
                  title="Sort by Intake Date"
                >
                  <div className="flex items-center gap-1.5">
                    <span>Intake Date</span>
                    {sortField === 'intake' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      ) : (
                        <ArrowDown className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      )
                    ) : (
                      <ArrowUpDown className="size-3 text-cyan-400/40 group-hover:text-cyan-300" />
                    )}
                  </div>
                </th>

                {/* 7. Course End Date */}
                <th
                  onClick={() => toggleSort('end_date')}
                  className="p-3.5 min-w-[130px] cursor-pointer hover:text-cyan-300 transition-colors group select-none"
                  title="Sort by Course End Date"
                >
                  <div className="flex items-center gap-1.5">
                    <span>End Date</span>
                    {sortField === 'end_date' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      ) : (
                        <ArrowDown className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      )
                    ) : (
                      <ArrowUpDown className="size-3 text-cyan-400/40 group-hover:text-cyan-300" />
                    )}
                  </div>
                </th>

                {/* 8. COE Date (COE Issue Date) */}
                <th
                  onClick={() => toggleSort('coe_issued_date')}
                  className="p-3.5 min-w-[130px] cursor-pointer hover:text-cyan-300 transition-colors group select-none"
                  title="Sort by COE Date"
                >
                  <div className="flex items-center gap-1.5">
                    <span>COE Date</span>
                    {sortField === 'coe_issued_date' ? (
                      sortOrder === 'asc' ? (
                        <ArrowUp className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      ) : (
                        <ArrowDown className="size-3.5 text-cyan-300 stroke-[2.5]" />
                      )
                    ) : (
                      <ArrowUpDown className="size-3 text-cyan-400/40 group-hover:text-cyan-300" />
                    )}
                  </div>
                </th>

                {/* Actions column */}
                <th className="p-3.5 w-12 text-center"></th>
              </tr>
            </thead>

            {/* Table Body */}
            <tbody className="divide-y divide-slate-200/70 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="text-center py-16 text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="size-7 border-3 border-[#009D9E] border-t-transparent rounded-full animate-spin" />
                      <span className="font-semibold text-slate-700">Loading student report records...</span>
                    </div>
                  </td>
                </tr>
              ) : paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={10} className="text-center py-16 text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2.5">
                      <div className="size-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                        <GraduationCap className="size-7" />
                      </div>
                      <span className="font-extrabold text-slate-800 text-sm">No student records found</span>
                      <span className="text-xs text-slate-500 max-w-sm">
                        {searchTerm || selectedStatus !== 'all' || selectedDocument !== 'all' || selectedAgent !== 'all' || selectedCoeMonth !== 'all'
                          ? 'Try adjusting your search query or filters.'
                          : 'Use "+ Add Entry" to create a new student record.'}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((record, index) => {
                  const isSelected = selectedIds.includes(record.id)
                  const normStatus = record.status?.trim() || ''

                  const rowColorClass = isSelected
                    ? 'bg-cyan-100/90 hover:bg-cyan-100 text-slate-900'
                    : index % 2 === 1
                    ? 'bg-slate-50/70 hover:bg-cyan-50/40'
                    : 'bg-white hover:bg-cyan-50/40'

                  return (
                    <tr
                      key={record.id}
                      className={`transition-colors cursor-pointer border-b border-slate-200/70 ${rowColorClass}`}
                      onClick={() => onViewRecord(record)}
                    >
                      {/* Checkbox */}
                      <td
                        className="p-3.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) => handleSelectRow(record.id, Boolean(checked))}
                          aria-label={`Select student ${record.student_name}`}
                          className="border-slate-300 data-[state=checked]:bg-[#003D5C] data-[state=checked]:text-white"
                        />
                      </td>

                      {/* 1. Student Name */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="size-8 rounded-full bg-gradient-to-br from-[#003D5C]/15 to-[#009D9E]/25 text-[#003D5C] font-extrabold text-xs flex items-center justify-center shrink-0 border border-cyan-500/20 shadow-2xs">
                            {record.student_name?.charAt(0) || 'S'}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                              <span>{record.student_name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              {record.student_id && (
                                <span className="text-[10px] font-mono text-[#003D5C] font-extrabold bg-cyan-50 px-1.5 py-0.2 rounded border border-cyan-200">
                                  {record.student_id}
                                </span>
                              )}
                              {record.status && (
                                <span className={`text-[9.5px] font-extrabold uppercase px-1.5 py-0.2 rounded ${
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
                                    : record.status.toLowerCase() === 'current'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : record.status.toLowerCase() === 'future'
                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                    : record.status.toLowerCase() === 'cancelled'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                    : 'bg-amber-50 text-amber-700 border border-amber-200'
                                }`}>
                                  {record.status}
                                </span>
                              )}
                                {record.eligible_for_commission && (
                                  <span className='inline-flex items-center gap-0.5 text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded bg-cyan-100 text-[#003D5C] border border-cyan-300 shadow-2xs' title='Eligible for Commission Payout'>
                                    <BadgePercent className='size-2.5 text-[#009D9E]' />
                                    <span>Commission</span>
                                  </span>
                                )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 3. Pending Invoice */}
                      <td className="p-3.5 text-center">
                        {record.pending_invoice && record.pending_invoice !== '-' && record.pending_invoice !== '0' ? (
                          <span className="inline-flex items-center justify-center min-w-[28px] h-6 px-1.5 rounded-md bg-rose-50 text-rose-700 font-extrabold border border-rose-200 text-xs font-mono shadow-2xs">
                            {record.pending_invoice}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-bold">-</span>
                        )}
                      </td>

                      {/* 4. Pending Amount */}
                      <td className="p-3.5 text-right font-mono font-extrabold text-amber-600 text-[13px]">
                        {record.pending_amount > 0 ? (
                          formatAUD(record.pending_amount)
                        ) : (
                          <span className="text-slate-400 font-normal">$0</span>
                        )}
                      </td>

                      {/* 5. Yet to Raised */}
                      <td className="p-3.5 text-center">
                        {record.yet_to_raised && record.yet_to_raised !== '-' ? (
                          <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[11px] font-mono font-bold px-2 py-0.5 shadow-2xs">
                            {record.yet_to_raised}
                          </Badge>
                        ) : (
                          <span className="text-slate-400 font-bold">-</span>
                        )}
                      </td>

                      {/* 6. Course */}
                      <td className="p-3.5 max-w-[260px]">
                        <span className="truncate block font-semibold text-slate-800" title={record.course || ''}>
                          {record.course || '-'}
                        </span>
                        {record.agent && (
                          <span className="text-[10px] text-slate-500 truncate block mt-0.5">
                            Agent: {record.agent}
                          </span>
                        )}
                      </td>

                      {/* 7. Intake Date */}
                      <td className="p-3.5 whitespace-nowrap">
                        {record.intake && record.intake !== '-' ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-slate-700 font-bold text-xs bg-slate-200/60 px-2 py-0.5 rounded border border-slate-300/60">
                            <Calendar className="size-3 text-[#009D9E] shrink-0" />
                            <span>{formatToDDMMYY(record.intake)}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">-</span>
                        )}
                      </td>

                      {/* 8. Course End Date */}
                      <td className="p-3.5 whitespace-nowrap">
                        {record.end_date && record.end_date !== '-' ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-slate-700 font-bold text-xs bg-slate-200/60 px-2 py-0.5 rounded border border-slate-300/60">
                            <Calendar className="size-3 text-amber-600 shrink-0" />
                            <span>{formatToDDMMYY(record.end_date)}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">-</span>
                        )}
                      </td>

                      {/* 9. COE Date */}
                      <td className="p-3.5 whitespace-nowrap">
                        {record.coe_issued_date && record.coe_issued_date !== '-' ? (
                          <span className="inline-flex items-center gap-1.5 font-mono text-slate-700 font-bold text-xs bg-slate-200/60 px-2 py-0.5 rounded border border-slate-300/60">
                            <Calendar className="size-3 text-[#009D9E] shrink-0" />
                            <span>{formatToDDMMYY(record.coe_issued_date)}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">-</span>
                        )}
                      </td>

                      {/* Row Actions Menu (3 Dots) */}
                      <td
                        className="p-3.5 text-center"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <DropdownMenu>
                          <DropdownMenuTrigger className="size-8 rounded-lg hover:bg-slate-200/70 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors focus:outline-none cursor-pointer border border-transparent hover:border-slate-200">
                            <MoreHorizontal className="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="w-48 bg-white border border-slate-200 text-slate-800 p-1.5 rounded-xl shadow-xl z-50 animate-in fade-in-0 zoom-in-95"
                          >
                            {/* Option 1: View All Details */}
                            <DropdownMenuItem
                              onClick={() => onViewRecord(record)}
                              className="text-xs flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer hover:bg-cyan-50 hover:text-[#003D5C] text-slate-800 font-semibold transition-colors"
                            >
                              <Eye className="size-4 text-[#009D9E]" />
                              <span>View All Details</span>
                            </DropdownMenuItem>

                            {/* Option 2: Edit Record */}
                            {onEditRecord && (
                              <DropdownMenuItem
                                onClick={() => onEditRecord(record)}
                                className="text-xs flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer hover:bg-blue-50 hover:text-blue-700 text-slate-800 font-semibold transition-colors"
                              >
                                <Edit2 className="size-4 text-blue-600" />
                                <span>Edit Entry</span>
                              </DropdownMenuItem>
                            )}

                            {/* Status Mark Options */}
                            {onStatusUpdate && (
                              <>
                                <DropdownMenuSeparator className="bg-slate-100 my-1" />
                                <DropdownMenuLabel className="text-[10px] uppercase font-bold text-slate-400 px-2 py-1">
                                  Mark Status
                                </DropdownMenuLabel>
                                <DropdownMenuCheckboxItem
                                  checked={normStatus === 'Invoice Raised'}
                                  onCheckedChange={() => onStatusUpdate(record, normStatus === 'Invoice Raised' ? 'Current' : 'Invoice Raised')}
                                  className="gap-2 cursor-pointer text-blue-700 focus:bg-blue-50 focus:text-blue-900 font-semibold text-xs"
                                >
                                  <span className="size-2 rounded-full bg-[#2563EB] shrink-0" />
                                  <span>1 Invoice Raised</span>
                                </DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem
                                  checked={normStatus === 'Need Advise' || normStatus === 'Need Advice'}
                                  onCheckedChange={() => onStatusUpdate(record, (normStatus === 'Need Advise' || normStatus === 'Need Advice') ? 'Current' : 'Need Advise')}
                                  className="gap-2 cursor-pointer text-amber-700 focus:bg-amber-50 focus:text-amber-900 font-semibold text-xs"
                                >
                                  <span className="size-2 rounded-full bg-[#D97706] shrink-0" />
                                  <span>2 Need Advise</span>
                                </DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem
                                  checked={normStatus === 'Course End'}
                                  onCheckedChange={() => onStatusUpdate(record, normStatus === 'Course End' ? 'Current' : 'Course End')}
                                  className="gap-2 cursor-pointer text-purple-700 focus:bg-purple-50 focus:text-purple-900 font-semibold text-xs"
                                >
                                  <span className="size-2 rounded-full bg-[#9333EA] shrink-0" />
                                  <span>3 Course End</span>
                                </DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem
                                  checked={normStatus === 'Payment Received'}
                                  onCheckedChange={() => onStatusUpdate(record, normStatus === 'Payment Received' ? 'Current' : 'Payment Received')}
                                  className="gap-2 cursor-pointer text-emerald-700 focus:bg-emerald-50 focus:text-emerald-900 font-semibold text-xs"
                                >
                                  <span className="size-2 rounded-full bg-[#059669] shrink-0" />
                                  <span>4 Payment Received</span>
                                </DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem
                                  checked={normStatus === 'Partial Paid' || normStatus.toLowerCase() === 'partial paid'}
                                  onCheckedChange={() => onStatusUpdate(record, (normStatus === 'Partial Paid' || normStatus.toLowerCase() === 'partial paid') ? 'Current' : 'Partial Paid')}
                                  className="gap-2 cursor-pointer text-yellow-800 focus:bg-yellow-50 focus:text-yellow-950 font-semibold text-xs"
                                >
                                  <span className="size-2 rounded-full bg-[#EAB308] shrink-0" />
                                  <span>5 Partial Paid</span>
                                </DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem
                                  checked={normStatus === 'Defaulter'}
                                  onCheckedChange={() => onStatusUpdate(record, normStatus === 'Defaulter' ? 'Current' : 'Defaulter')}
                                  className="gap-2 cursor-pointer text-red-700 focus:bg-red-50 focus:text-red-900 font-semibold text-xs"
                                >
                                  <span className="size-2 rounded-full bg-[#DC2626] shrink-0" />
                                  <span>6 Defaulter</span>
                                </DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem
                                  checked={normStatus === 'Paid to Agent' || normStatus?.toLowerCase() === 'paid to agent' || normStatus === 'Paid Agent' || normStatus?.toLowerCase() === 'paid agent'}
                                  onCheckedChange={() => onStatusUpdate(record, (normStatus === 'Paid to Agent' || normStatus?.toLowerCase() === 'paid to agent' || normStatus === 'Paid Agent' || normStatus?.toLowerCase() === 'paid agent') ? 'Current' : 'Paid to Agent')}
                                  className="gap-2 cursor-pointer text-[#002D42] focus:bg-[#002D42]/10 focus:text-[#002D42] font-semibold text-xs"
                                >
                                  <span className="size-2 rounded-full bg-[#002D42] shrink-0" />
                                  <span>7 Paid to Agent</span>
                                </DropdownMenuCheckboxItem>
                                <DropdownMenuCheckboxItem
                                  checked={normStatus === 'Invoice in Future' || normStatus?.toLowerCase() === 'invoice in future'}
                                  onCheckedChange={() => onStatusUpdate(record, (normStatus === 'Invoice in Future' || normStatus?.toLowerCase() === 'invoice in future') ? 'Current' : 'Invoice in Future')}
                                  className="gap-2 cursor-pointer text-pink-700 focus:bg-pink-50 focus:text-pink-900 font-semibold text-xs"
                                >
                                  <span className="size-2 rounded-full bg-[#DB2777] shrink-0" />
                                  <span>8 Invoice in Future</span>
                                </DropdownMenuCheckboxItem>
                              </>
                            )}

                            {/* Option 4: Delete Record */}
                            {onDeleteRecord && (
                              <>
                                <DropdownMenuSeparator className="bg-slate-100 my-1" />
                                <DropdownMenuItem
                                  onClick={() => setRecordToDelete(record)}
                                  className="text-xs flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer hover:bg-rose-50 text-rose-600 font-bold transition-colors"
                                >
                                  <Trash2 className="size-4 text-rose-600" />
                                  <span>Delete Entry</span>
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Selected Rows Ribbon (if any selected) */}
        {selectedIds.length > 0 && (
          <div className="px-5 py-2.5 bg-cyan-50/80 border-t border-cyan-100 flex items-center justify-between text-xs text-cyan-900 font-medium">
            <div className="flex items-center gap-2">
              <span className="font-bold">{selectedIds.length}</span> of {totalRows} row(s) selected
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onSelectChange([])}
              className="h-6.5 px-2.5 text-[11px] text-cyan-800 hover:text-cyan-950 hover:bg-cyan-100 font-bold cursor-pointer rounded-lg"
            >
              Deselect all
            </Button>
          </div>
        )}

        <TablePagination
          totalEntries={totalRows}
          currentPage={currentPage}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
          theme="light"
        />
      </div>

      {/* Commission Eligibility Confirmation Dialog */}
      <Dialog
        open={isBulkEligibleOpen}
        onOpenChange={(open) => !open && !isBulkSettingEligible && setIsBulkEligibleOpen(false)}
      >
        <DialogContent className="w-[95vw] max-w-md bg-white border border-slate-200 text-slate-900 p-6 shadow-2xl rounded-2xl">
          <DialogHeader className="space-y-2">
            <div className="size-11 rounded-2xl bg-cyan-50 text-[#003D5C] flex items-center justify-center border border-cyan-200">
              <BadgePercent className="size-6 text-[#009D9E]" />
            </div>
            <DialogTitle className="text-base font-bold text-slate-900">
              Commission Payout Eligibility
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 leading-relaxed">
              You have selected <strong className="text-slate-800">{selectedIds.length}</strong> student record(s).
              Do you want to mark these specific course admissions as <strong>Eligible for Commission & Payout</strong>?
              Only eligible courses will appear in the Agent Commissions ledger and be calculated for payout disbursement.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex items-center justify-between sm:justify-between gap-2.5 pt-4 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBulkSettingEligible}
              onClick={() => handleConfirmBulkEligible(false)}
              className="h-9 px-3.5 text-xs font-semibold rounded-xl border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              Remove Eligibility
            </Button>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isBulkSettingEligible}
                onClick={() => setIsBulkEligibleOpen(false)}
                className="h-9 px-3.5 text-xs font-semibold rounded-xl border-slate-200 cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isBulkSettingEligible}
                onClick={() => handleConfirmBulkEligible(true)}
                className="h-9 px-4 text-xs font-bold rounded-xl bg-[#003D5C] hover:bg-[#002b40] text-cyan-200 gap-1.5 shadow-sm cursor-pointer border border-cyan-500/20"
              >
                {isBulkSettingEligible ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Applying...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-3.5 text-cyan-300" />
                    <span>Confirm Eligible ({selectedIds.length})</span>
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Clear Status Confirmation Dialog */}
      <Dialog
        open={isBulkClearStatusOpen}
        onOpenChange={(open) => !open && !isBulkClearingStatus && setIsBulkClearStatusOpen(false)}
      >
        <DialogContent className="w-[95vw] max-w-md bg-white border border-slate-200 text-slate-900 p-6 shadow-2xl rounded-2xl">
          <DialogHeader className="space-y-2">
            <div className="size-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
              <RotateCcw className="size-6" />
            </div>
            <DialogTitle className="text-base font-bold text-slate-900">
              Clear Status for {selectedIds.length} Student Record(s)?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 leading-relaxed">
              Selected student entries will have their monthly status marks removed and set back to <strong>Current</strong>.
              This allows you to mark new statuses freshly for the upcoming month.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="flex items-center justify-end gap-2.5 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isBulkClearingStatus}
              onClick={() => setIsBulkClearStatusOpen(false)}
              className="h-9 px-4 text-xs font-semibold rounded-xl border-slate-200 cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isBulkClearingStatus}
              onClick={handleConfirmBulkClearStatus}
              className="h-9 px-4 text-xs font-bold rounded-xl bg-amber-500 hover:bg-amber-600 text-white gap-1.5 shadow-sm cursor-pointer"
            >
              {isBulkClearingStatus ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Clearing...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="size-3.5" />
                  <span>Yes, Clear Status</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Record Confirmation Dialog */}
      <Dialog
        open={Boolean(recordToDelete)}
        onOpenChange={(open) => !open && !isDeleting && setRecordToDelete(null)}
      >
        <DialogContent className="w-[95vw] max-w-md bg-white border border-slate-200 text-slate-900 p-6 shadow-2xl rounded-2xl">
          <DialogHeader className="space-y-2">
            <div className="size-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
              <AlertTriangle className="size-6" />
            </div>
            <DialogTitle className="text-base font-bold text-slate-900">
              Delete Student Entry?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Are you sure you want to delete the record for{' '}
              <span className="font-bold text-slate-800">
                {recordToDelete?.student_name}
              </span>{' '}
              {recordToDelete?.student_id && `(${recordToDelete?.student_id})`} from the database? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setRecordToDelete(null)}
              className="border-slate-200 bg-white text-slate-700 hover:bg-slate-100 rounded-xl text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 shadow-xs"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Deleting from Database...</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-3.5" />
                  <span>Delete Record</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Delete Records Confirmation Dialog */}
      <Dialog
        open={isBulkDeleteOpen}
        onOpenChange={(open) => !open && !isBulkDeleting && setIsBulkDeleteOpen(false)}
      >
        <DialogContent className="w-[95vw] max-w-md bg-white border border-slate-200 text-slate-900 p-6 shadow-2xl rounded-2xl">
          <DialogHeader className="space-y-2">
            <div className="size-11 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200">
              <AlertTriangle className="size-6" />
            </div>
            <DialogTitle className="text-base font-bold text-slate-900">
              Delete {selectedIds.length} Selected Entries?
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 leading-relaxed">
              Are you sure you want to permanently delete all{' '}
              <span className="font-bold text-rose-700">{selectedIds.length}</span> selected student
              record(s) from the live database server? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="mt-4 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isBulkDeleting}
              onClick={() => setIsBulkDeleteOpen(false)}
              className="border-slate-200 bg-white text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-medium cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isBulkDeleting}
              onClick={handleConfirmBulkDelete}
              className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold gap-1.5 shadow-xs cursor-pointer"
            >
              {isBulkDeleting ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Deleting from Database...</span>
                </>
              ) : (
                <>
                  <Trash2 className="size-3.5" />
                  <span>Delete {selectedIds.length} Records</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
