import fs from 'fs'
import path from 'path'
import prisma from '@/lib/prisma'
import { PREDEFINED_AGENTS } from '@/lib/constants/aimt-agents'

export type CommissionType = 'percentage' | 'fixed' | 'net_remainder'

export interface AgentCommissionRule {
  agentName: string
  type: CommissionType
  rate: number // If percentage: e.g. 35 for 35%. If fixed: e.g. 4000 for $4,000 AUD. If net_remainder: e.g. 4000 for College Retention Base ($ AUD)
  notes?: string
  updatedAt: string
}

const COMMISSION_SETTINGS_FILE = path.join(
  process.cwd(),
  'data',
  'aimt_agent_commissions.json'
)

// Initial predefined rules as requested from Excel sheet
export const DEFAULT_AGENT_COMMISSION_RULES: Record<string, AgentCommissionRule> = {
  'ABC Overseas Consultants': { agentName: 'ABC Overseas Consultants', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Abdul Education': { agentName: 'Abdul Education', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Brightpath Consultancy Group': { agentName: 'Brightpath Consultancy Group', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Dream Education': { agentName: 'Dream Education', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Edlink Australia': { agentName: 'Edlink Australia', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Edlink Pakistan': { agentName: 'Edlink Pakistan', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Grace International Education': { agentName: 'Grace International Education', type: 'fixed', rate: 4500, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Marriott Education': { agentName: 'Marriott Education', type: 'fixed', rate: 4500, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Muskan Consultants': { agentName: 'Muskan Consultants', type: 'fixed', rate: 4500, updatedAt: '2026-11-10T12:00:00.000Z' },
  'NexGen Consultants': { agentName: 'NexGen Consultants', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Oceanian Migration And Education Consultants': { agentName: 'Oceanian Migration And Education Consultants', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Rashi (Study Directions)': { agentName: 'Rashi (Study Directions)', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Sanguine Migration': { agentName: 'Sanguine Migration', type: 'fixed', rate: 4500, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Simran Consultant': { agentName: 'Simran Consultant', type: 'fixed', rate: 2000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Student Pro Education Consultancy': { agentName: 'Student Pro Education Consultancy', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Study Directions': { agentName: 'Study Directions', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'VicPak Education Migration': { agentName: 'VicPak Education Migration', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'World Class Consultant': { agentName: 'World Class Consultant', type: 'fixed', rate: 4000, updatedAt: '2026-11-10T12:00:00.000Z' },
  'ZEN Migration & Education Services': { agentName: 'ZEN Migration & Education Services', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Zunair Imtiaz': { agentName: 'Zunair Imtiaz', type: 'fixed', rate: 500, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Asees Ahmed': { agentName: 'Asees Ahmed', type: 'fixed', rate: 500, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Solve Education & Migration': { agentName: 'Solve Education & Migration', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Suzzie Dollie': { agentName: 'Suzzie Dollie', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'AI Global Education & Migration': { agentName: 'AI Global Education & Migration', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'Optimistic Education': { agentName: 'Optimistic Education', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
  'UniKey Global': { agentName: 'UniKey Global', type: 'percentage', rate: 35, updatedAt: '2026-11-10T12:00:00.000Z' },
}

let tableEnsured = false

async function ensureCommissionTable(): Promise<void> {
  if (tableEnsured) return
  try {
    await prisma.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS aimt_agent_commission_rules (
        agent_name VARCHAR(255) NOT NULL PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        rate DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
        notes TEXT NULL,
        updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    )
    tableEnsured = true
  } catch (err) {
    console.error('Error ensuring aimt_agent_commission_rules table:', err)
  }
}

function readLocalFallbackFile(): Record<string, AgentCommissionRule> {
  try {
    if (fs.existsSync(COMMISSION_SETTINGS_FILE)) {
      const raw = fs.readFileSync(COMMISSION_SETTINGS_FILE, 'utf-8')
      const parsed = JSON.parse(raw) || {}
      return parsed
    }
  } catch (error) {
    console.error('Error reading local agent commission rules file:', error)
  }
  return { ...DEFAULT_AGENT_COMMISSION_RULES }
}

function writeLocalCacheBestEffort(rules: Record<string, AgentCommissionRule>): void {
  try {
    const dir = path.dirname(COMMISSION_SETTINGS_FILE)
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true })
    }
    fs.writeFileSync(COMMISSION_SETTINGS_FILE, JSON.stringify(rules, null, 2), 'utf-8')
  } catch {
    // Ignore on read-only/ephemeral deployment filesystems
  }
}

/**
 * Get all configured agent commission rules mapped by agent name.
 * Persisted in MySQL so deployments/code pushes never reset or overwrite live settings.
 */
export async function getAllAgentCommissionRules(): Promise<Record<string, AgentCommissionRule>> {
  try {
    await ensureCommissionTable()
    let rows = await prisma.$queryRawUnsafe<
      Array<{
        agent_name: string
        type: string
        rate: string | number
        notes: string | null
        updated_at: Date | string
      }>
    >('SELECT agent_name, type, rate, notes, updated_at FROM aimt_agent_commission_rules')

    // One-time seed ONLY if the database table is completely empty
    if (!rows || rows.length === 0) {
      const seedData = readLocalFallbackFile()
      const entries = Object.entries(seedData)
      if (entries.length > 0) {
        for (const [key, rule] of entries) {
          const name = (rule.agentName || key).trim()
          try {
            await prisma.$executeRawUnsafe(
              'INSERT IGNORE INTO aimt_agent_commission_rules (agent_name, type, rate, notes, updated_at) VALUES (?, ?, ?, ?, ?)',
              name,
              rule.type,
              Math.max(0, Number(rule.rate) || 0),
              rule.notes?.trim() || '',
              rule.updatedAt ? new Date(rule.updatedAt) : new Date()
            )
          } catch {
            // Ignore case-insensitive primary key collisions during initial seed
          }
        }
        rows = await prisma.$queryRawUnsafe<
          Array<{
            agent_name: string
            type: string
            rate: string | number
            notes: string | null
            updated_at: Date | string
          }>
        >('SELECT agent_name, type, rate, notes, updated_at FROM aimt_agent_commission_rules')
      }
    }

    const map: Record<string, AgentCommissionRule> = {}
    for (const r of rows) {
      const updatedDate = r.updated_at instanceof Date ? r.updated_at : new Date(r.updated_at)
      map[r.agent_name] = {
        agentName: r.agent_name,
        type: r.type as CommissionType,
        rate: Number(r.rate),
        notes: r.notes || '',
        updatedAt: isNaN(updatedDate.getTime()) ? new Date().toISOString() : updatedDate.toISOString(),
      }
    }
    return map
  } catch (error) {
    console.error('MySQL getAllAgentCommissionRules failed, falling back to local file:', error)
    return readLocalFallbackFile()
  }
}

/**
 * Get the commission rule for a specific agent.
 */
export async function getAgentCommissionRule(agentName: string): Promise<AgentCommissionRule | null> {
  const rules = await getAllAgentCommissionRules()
  if (rules[agentName]) return rules[agentName]
  const lower = agentName.trim().toLowerCase()
  const matchedKey = Object.keys(rules).find((k) => k.trim().toLowerCase() === lower)
  return matchedKey ? rules[matchedKey] : null
}

/**
 * Save or update the commission rule for a specific agent.
 */
export async function saveAgentCommissionRule(params: {
  agentName: string
  type: CommissionType
  rate: number
  notes?: string
}): Promise<AgentCommissionRule> {
  const cleanName = params.agentName.trim()
  const cleanRate = Math.max(0, Number(params.rate) || 0)
  const cleanNotes = params.notes?.trim() || ''
  const now = new Date()

  try {
    await ensureCommissionTable()
    await prisma.$executeRawUnsafe(
      `INSERT INTO aimt_agent_commission_rules (agent_name, type, rate, notes, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         agent_name = VALUES(agent_name),
         type = VALUES(type),
         rate = VALUES(rate),
         notes = VALUES(notes),
         updated_at = VALUES(updated_at)`,
      cleanName,
      params.type,
      cleanRate,
      cleanNotes,
      now
    )

    const updatedRule: AgentCommissionRule = {
      agentName: cleanName,
      type: params.type,
      rate: cleanRate,
      notes: cleanNotes,
      updatedAt: now.toISOString(),
    }

    // Best-effort sync to local JSON file for convenience
    const local = readLocalFallbackFile()
    local[cleanName] = updatedRule
    writeLocalCacheBestEffort(local)

    return updatedRule
  } catch (error) {
    console.error('MySQL saveAgentCommissionRule failed, saving locally:', error)
    const local = readLocalFallbackFile()
    const updatedRule: AgentCommissionRule = {
      agentName: cleanName,
      type: params.type,
      rate: cleanRate,
      notes: cleanNotes,
      updatedAt: now.toISOString(),
    }
    local[cleanName] = updatedRule
    writeLocalCacheBestEffort(local)
    return updatedRule
  }
}

/**
 * Reset / delete commission rule for a specific agent.
 */
export async function deleteAgentCommissionRule(agentName: string): Promise<boolean> {
  const cleanName = agentName.trim()
  try {
    await ensureCommissionTable()
    const affected = await prisma.$executeRawUnsafe(
      'DELETE FROM aimt_agent_commission_rules WHERE agent_name = ?',
      cleanName
    )

    const local = readLocalFallbackFile()
    if (local[cleanName]) {
      delete local[cleanName]
      writeLocalCacheBestEffort(local)
    }

    return Number(affected) > 0
  } catch (error) {
    console.error('MySQL deleteAgentCommissionRule failed:', error)
    const local = readLocalFallbackFile()
    if (local[cleanName]) {
      delete local[cleanName]
      writeLocalCacheBestEffort(local)
      return true
    }
    return false
  }
}
