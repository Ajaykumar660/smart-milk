import * as XLSX from 'xlsx'
import { exportDatabase, importDatabase } from '../db/database'
import { customerService } from './customerService'
import { calculateDailyCost, getCurrentDate } from '../utils/calculations'
import type { Customer } from '../types'

export const backupService = {
  async exportBackup(): Promise<string> {
    const data = await exportDatabase()
    const json = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2)
    const fileName = `MilkBusiness_Backup_${getCurrentDate()}.json`
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    return fileName
  },

  async importBackup(file: File): Promise<Record<string, number>> {
    const text = await file.text()
    const parsed = JSON.parse(text)
    if (!parsed.data || typeof parsed.data !== 'object') {
      throw new Error('Invalid backup file format')
    }
    await importDatabase(parsed.data)
    const counts: Record<string, number> = {}
    for (const [k, v] of Object.entries(parsed.data)) {
      if (Array.isArray(v)) counts[k] = v.length
    }
    return counts
  },

  async importCustomersFromSpreadsheet(file: File): Promise<{ imported: number; skipped: number }> {
    const buffer = await file.arrayBuffer()
    const wb = XLSX.read(buffer, { type: 'array' })
    const sheetName = wb.SheetNames[0]
    if (!sheetName) throw new Error('No sheets found in file')
    const rows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[sheetName])
    const existing = await customerService.getAll()
    const existingMobiles = new Set(existing.map(c => c.mobile.trim()))

    let imported = 0
    let skipped = 0

    for (const row of rows) {
      const name = String(row['Name'] ?? row['Customer Name'] ?? row['name'] ?? '').trim()
      const mobile = String(row['Mobile'] ?? row['Phone'] ?? row['mobile'] ?? '').trim()
      const address = String(row['Address'] ?? row['address'] ?? '').trim()
      const qtyRaw = Number(row['Daily Quantity (L)'] ?? row['Quantity'] ?? row['dailyQuantity'] ?? 1)
      const priceRaw = Number(row['Price/Litre (₹)'] ?? row['Price'] ?? row['pricePerLitre'] ?? 50)
      const joiningDate = String(row['Joining Date'] ?? row['joiningDate'] ?? getCurrentDate()).trim()
      const statusStr = String(row['Status'] ?? row['isActive'] ?? 'Active').toLowerCase()

      if (!name || !mobile || Number.isNaN(qtyRaw) || qtyRaw <= 0 || Number.isNaN(priceRaw) || priceRaw <= 0) {
        skipped++
        continue
      }
      if (existingMobiles.has(mobile)) {
        skipped++
        continue
      }
      existingMobiles.add(mobile)

      // Normalize DD/MM/YYYY to YYYY-MM-DD if exported from our Excel sheet
      let normalizedDate = getCurrentDate()
      if (/^\d{4}-\d{2}-\d{2}$/.test(joiningDate)) {
        normalizedDate = joiningDate
      } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(joiningDate)) {
        const [d, m, y] = joiningDate.split('/')
        normalizedDate = `${y}-${m}-${d}`
      }

      const payload: Omit<Customer, 'id' | 'dailyCost' | 'createdAt' | 'updatedAt'> = {
        name,
        mobile,
        address,
        dailyQuantity: qtyRaw,
        pricePerLitre: priceRaw,
        joiningDate: normalizedDate,
        isActive: statusStr !== 'inactive' && statusStr !== 'false' && statusStr !== '0',
      }
      // Validate dailyCost helper is aligned
      calculateDailyCost(payload.dailyQuantity, payload.pricePerLitre)
      await customerService.add(payload)
      imported++
    }

    return { imported, skipped }
  },
}
