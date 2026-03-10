---
# 📘 **Lead Follow‑Up Assistant (Next.js + shadcn/ui)**

A lightweight, local‑first CRM tool that helps you import leads, enrich them with actionable intelligence, generate personalized follow‑up messages, and export everything cleanly.

Built with **Next.js App Router**, **TypeScript**, **Tailwind v4**, and **shadcn/ui**.
---

## 🚀 Features (Steps 1–6 Completed)

### **1. CSV Import**

- Paste CSV data directly into the app
- Automatic parsing and validation
- Invalid rows are detected and skipped
- Leads are stored locally (no backend required)

### **2. Lead Intelligence**

Each lead is enriched with:

- Days since last contact
- Urgency level (High / Medium / Low)
- Suggested next action

### **3. Dashboard**

- Clean, responsive table
- Displays all enriched lead data
- “Generate Message” button for each lead

### **4. Personalized Follow‑Up Messages**

- Auto‑generated message based on urgency + last contact
- Modal dialog with clean formatting
- Copy‑to‑clipboard support
- Suggested action shown as metadata (not inside the email)

### **5. Export Tools**

Export your data in multiple formats:

- Raw CSV
- CSV with intelligence
- CSV with intelligence + messages
- Pretty‑printed JSON
- Proper CSV escaping + UTF‑8 BOM for Excel compatibility

### **6. Search, Filter & Sorting**

- Search by name, email, or phone
- Filter by urgency
- Sort by:
  - Name
  - Days since last contact
  - Urgency
- Sorting cycles: none → asc → desc → none

---

## 🛠️ Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open your browser at:

```
http://localhost:3000
```

---

## 📂 Project Structure

```
app/
  page.tsx            # CSV import page
  dashboard/page.tsx  # Lead dashboard + message modal
components/           # UI components (shadcn/ui)
lib/                  # CSV helpers, utilities
```

---

## 📄 CSV Format

Your CSV should include:

```
name,email,phone,last_contact_date
```

Example:

```
John Doe,john@example.com,555-1234,2024-01-10
```

---

## 📦 Tech Stack

- **Next.js 14** (App Router)
- **React 18**
- **TypeScript**
- **Tailwind CSS v4**
- **shadcn/ui**
- LocalStorage for persistence

---

## 📌 Roadmap

- Step 7: Message rewriting tools (formal, friendly, shorter, longer)
- Step 8: Bulk messaging
- Step 9: Saved templates
- Step 10: Lead notes & activity timeline
- Step 11: Pagination
- Step 12: Optional AI integrations

---
