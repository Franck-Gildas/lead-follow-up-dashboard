export type Lead = {
  name: string
  email: string
  phone: string
  last_contact_date: string
}

type ParseIssue = {
  line: number
  message: string
}

type ParseResult =
  | {
      ok: true
      leads: Lead[]
      skipped: ParseIssue[]
      detectedHeader: boolean
    }
  | {
      ok: false
      error: string
      skipped?: ParseIssue[]
    }

function splitCsvLine(line: string): string[] {
  const out: string[] = []
  let cur = ""
  let inQuotes = false

  for (let i = 0; i < line.length; i++) {
    const ch = line[i]

    if (ch === '"') {
      // Handle doubled quotes inside quoted fields ("")
      if (inQuotes && line[i + 1] === '"') {
        cur += '"'
        i++
        continue
      }
      inQuotes = !inQuotes
      continue
    }

    if (!inQuotes && ch === ",") {
      out.push(cur.trim())
      cur = ""
      continue
    }

    cur += ch
  }

  out.push(cur.trim())
  return out
}

function normalizeHeaderKey(raw: string) {
  return raw.trim().toLowerCase().replace(/\s+/g, "_")
}

function isValidDate(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return false
  const t = Date.parse(trimmed)
  return Number.isFinite(t)
}

export function parseLeadsFromText(text: string): ParseResult {
  const rawLines = text.split(/\r?\n/)
  const nonEmptyLines = rawLines
    .map((l, idx) => ({ l: l.trim(), idx }))
    .filter((x) => x.l.length > 0)

  if (nonEmptyLines.length === 0) {
    return { ok: false, error: "Please paste CSV data before processing." }
  }

  const firstLine = nonEmptyLines[0]!.l
  const firstCells = splitCsvLine(firstLine).map((c) => c.trim())
  const headerKeys = firstCells.map(normalizeHeaderKey)

  const required = ["name", "email", "phone", "last_contact_date"] as const
  const headerLooksValid = required.every((k) => headerKeys.includes(k))

  const indexByKey: Record<(typeof required)[number], number> = {
    name: -1,
    email: -1,
    phone: -1,
    last_contact_date: -1,
  }

  let startRow = 0
  let detectedHeader = false

  if (headerLooksValid) {
    detectedHeader = true
    for (const k of required) indexByKey[k] = headerKeys.indexOf(k)
    startRow = 1
  } else {
    if (firstCells.length < 4) {
      return {
        ok: false,
        error:
          'Expected either a header row with "name,email,phone,last_contact_date" or rows with 4 columns.',
      }
    }
    indexByKey.name = 0
    indexByKey.email = 1
    indexByKey.phone = 2
    indexByKey.last_contact_date = 3
    startRow = 0
  }

  const leads: Lead[] = []
  const skipped: ParseIssue[] = []

  for (let row = startRow; row < nonEmptyLines.length; row++) {
    const { l: line, idx } = nonEmptyLines[row]!
    const cells = splitCsvLine(line)

    const name = (cells[indexByKey.name] ?? "").trim()
    const email = (cells[indexByKey.email] ?? "").trim()
    const phone = (cells[indexByKey.phone] ?? "").trim()
    const last_contact_date = (cells[indexByKey.last_contact_date] ?? "").trim()

    const lineNumber = idx + 1

    if (!name) {
      skipped.push({ line: lineNumber, message: "Missing name." })
      continue
    }
    if (!email || !email.includes("@")) {
      skipped.push({ line: lineNumber, message: "Invalid email." })
      continue
    }
    if (!isValidDate(last_contact_date)) {
      skipped.push({ line: lineNumber, message: "Invalid last_contact_date." })
      continue
    }

    leads.push({ name, email, phone, last_contact_date })
  }

  return { ok: true, leads, skipped, detectedHeader }
}

