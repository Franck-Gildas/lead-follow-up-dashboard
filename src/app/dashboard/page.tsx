"use client";

import Link from "next/link";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Lead } from "@/lib/leads";

type UrgencyLevel = "High" | "Medium" | "Low";

type LeadWithIntelligence = Lead & {
  daysSinceLastContact: number;
  urgencyLevel: UrgencyLevel;
  suggestedAction: string;
};

function getLeadIntelligence(
  lead: Lead,
): Omit<LeadWithIntelligence, keyof Lead> {
  const timestamp = Date.parse(lead.last_contact_date);
  const now = Date.now();

  let daysSinceLastContact = Number.isFinite(timestamp)
    ? Math.floor((now - timestamp) / (1000 * 60 * 60 * 24))
    : 0;

  if (!Number.isFinite(daysSinceLastContact) || daysSinceLastContact < 0) {
    daysSinceLastContact = 0;
  }

  let urgencyLevel: UrgencyLevel = "Low";
  if (daysSinceLastContact >= 14) {
    urgencyLevel = "High";
  } else if (daysSinceLastContact >= 7) {
    urgencyLevel = "Medium";
  }

  const suggestedAction =
    urgencyLevel === "High"
      ? "Send follow-up email and schedule a call"
      : urgencyLevel === "Medium"
        ? "Send a follow-up email"
        : "No immediate action needed";

  return {
    daysSinceLastContact,
    urgencyLevel,
    suggestedAction,
  };
}

const urgencyOrder: Record<UrgencyLevel, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

function escapeCsvValue(value: unknown): string {
  const str =
    value === null || value === undefined
      ? ""
      : typeof value === "string"
        ? value
        : String(value);

  let escaped = str.replace(/"/g, '""');

  if (/[",\n\r]/.test(escaped)) {
    escaped = `"${escaped}"`;
  }

  return escaped;
}

function downloadTextFile(
  filename: string,
  mimeType: string,
  content: string,
  withBom = false,
) {
  const parts = withBom ? ["\uFEFF", content] : [content];
  const blob = new Blob(parts, { type: mimeType });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);

  URL.revokeObjectURL(url);
}

export default function DashboardPage() {
  const [leads, setLeads] = React.useState<Lead[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [selectedLead, setSelectedLead] =
    React.useState<LeadWithIntelligence | null>(null);
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [hasCopied, setHasCopied] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [urgencyFilter, setUrgencyFilter] = React.useState<
    UrgencyLevel | "All"
  >("All");
  const [sortColumn, setSortColumn] = React.useState<
    "name" | "daysSinceLastContact" | "urgency" | null
  >(null);
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">(
    "asc",
  );

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem("parsedLeads");
      if (!raw) {
        setLeads([]);
        return;
      }

      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        setError("Stored lead data is not a list. Please re-process your CSV.");
        setLeads([]);
        return;
      }

      const safe = parsed
        .map((x): Lead | null => {
          if (!x || typeof x !== "object") return null;
          const obj = x as Record<string, unknown>;
          const name = typeof obj.name === "string" ? obj.name : "";
          const email = typeof obj.email === "string" ? obj.email : "";
          const phone = typeof obj.phone === "string" ? obj.phone : "";
          const last_contact_date =
            typeof obj.last_contact_date === "string"
              ? obj.last_contact_date
              : "";

          if (!name || !email || !last_contact_date) return null;
          return { name, email, phone, last_contact_date };
        })
        .filter((x): x is Lead => Boolean(x));

      setLeads(safe);
    } catch {
      setError(
        "Unable to read lead data from localStorage. Please re-process.",
      );
      setLeads([]);
    }
  }, []);

  const formatDate = React.useCallback((value: string) => {
    const t = Date.parse(value);
    if (!Number.isFinite(t)) return value;
    return new Date(t).toLocaleDateString();
  }, []);

  const enrichedLeads = React.useMemo<LeadWithIntelligence[] | null>(() => {
    if (leads === null) return null;

    return leads
      .map((lead) => ({
        ...lead,
        ...getLeadIntelligence(lead),
      }))
      .sort(
        (a, b) => urgencyOrder[a.urgencyLevel] - urgencyOrder[b.urgencyLevel],
      );
  }, [leads]);

  const filteredAndSortedLeads = React.useMemo<
    LeadWithIntelligence[] | null
  >(() => {
    if (!enrichedLeads) return null;

    const q = searchQuery.trim().toLowerCase();
    let result = enrichedLeads.filter((lead) => {
      if (urgencyFilter !== "All" && lead.urgencyLevel !== urgencyFilter) {
        return false;
      }
      if (q) {
        const matchesName = lead.name.toLowerCase().includes(q);
        const matchesEmail = lead.email.toLowerCase().includes(q);
        const matchesPhone = (lead.phone ?? "").toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesPhone) return false;
      }
      return true;
    });

    if (sortColumn) {
      result = [...result].sort((a, b) => {
        if (sortColumn === "name") {
          const cmp = a.name.localeCompare(b.name);
          return sortDirection === "asc" ? cmp : -cmp;
        }
        if (sortColumn === "daysSinceLastContact") {
          const cmp = a.daysSinceLastContact - b.daysSinceLastContact;
          return sortDirection === "asc" ? cmp : -cmp;
        }
        if (sortColumn === "urgency") {
          const cmp =
            urgencyOrder[a.urgencyLevel] - urgencyOrder[b.urgencyLevel];
          return sortDirection === "asc" ? cmp : -cmp;
        }
        return 0;
      });
    }

    return result;
  }, [enrichedLeads, searchQuery, urgencyFilter, sortColumn, sortDirection]);

  const handleSortClick = React.useCallback(
    (column: "name" | "daysSinceLastContact" | "urgency") => {
      if (sortColumn === column) {
        if (sortDirection === "asc") {
          setSortDirection("desc");
        } else {
          setSortColumn(null);
          setSortDirection("asc");
        }
      } else {
        setSortColumn(column);
        setSortDirection("asc");
      }
    },
    [sortColumn, sortDirection],
  );

  const getFollowupMessage = React.useCallback((lead: LeadWithIntelligence) => {
    let base: string;

    if (lead.urgencyLevel === "High") {
      base = `Hi ${lead.name}, I wanted to follow up since it's been ${lead.daysSinceLastContact} days since we last connected. I’d love to help you move forward — let’s schedule a quick call.`;
    } else if (lead.urgencyLevel === "Medium") {
      base = `Hi ${lead.name}, just checking in — it's been ${lead.daysSinceLastContact} days since our last conversation. Let me know if you’d like more details or next steps.`;
    } else {
      base = `Hi ${lead.name}, hope you're doing well! Just touching base — let me know if you need anything.`;
    }

    // No more "Suggested next step" inside the email body.
    return base;
  }, []);

  const selectedMessage = React.useMemo(() => {
    if (!selectedLead) return "";
    return getFollowupMessage(selectedLead);
  }, [selectedLead, getFollowupMessage]);

  const getUrgencyBadgeVariant = (urgency: UrgencyLevel) => {
    if (urgency === "High") return "destructive" as const;
    if (urgency === "Medium") return "warning" as const;
    return "success" as const;
  };

  const handleExportCsv = (mode: "raw" | "intelligence" | "full") => {
    if (!leads || leads.length === 0) return;

    if (mode === "raw") {
      const headers = ["Name", "Email", "Phone", "Last Contact Date"];
      const rows = leads.map((lead) => [
        lead.name,
        lead.email,
        lead.phone,
        lead.last_contact_date,
      ]);

      const csv =
        [headers, ...rows]
          .map((row) => row.map(escapeCsvValue).join(","))
          .join("\r\n") + "\r\n";

      downloadTextFile("leads-raw.csv", "text/csv;charset=utf-8;", csv, true);
      return;
    }

    if (!enrichedLeads || enrichedLeads.length === 0) return;

    const headers =
      mode === "intelligence"
        ? [
            "Name",
            "Email",
            "Phone",
            "Last Contact Date",
            "Days Since Last Contact",
            "Urgency",
            "Suggested Action",
          ]
        : [
            "Name",
            "Email",
            "Phone",
            "Last Contact Date",
            "Days Since Last Contact",
            "Urgency",
            "Suggested Action",
            "Follow-up Message",
          ];

    const rows = enrichedLeads.map((lead) => {
      const base = [
        lead.name,
        lead.email,
        lead.phone,
        lead.last_contact_date,
        lead.daysSinceLastContact,
        lead.urgencyLevel,
        lead.suggestedAction,
      ];

      if (mode === "intelligence") {
        return base;
      }

      const message = getFollowupMessage(lead);
      return [...base, message];
    });

    const csv =
      [headers, ...rows]
        .map((row) => row.map(escapeCsvValue).join(","))
        .join("\r\n") + "\r\n";

    const filename =
      mode === "intelligence"
        ? "leads-with-intelligence.csv"
        : "leads-with-intelligence-and-messages.csv";

    downloadTextFile(filename, "text/csv;charset=utf-8;", csv, true);
  };

  const handleExportJson = () => {
    if (!enrichedLeads || enrichedLeads.length === 0) return;

    const payload = enrichedLeads.map((lead) => ({
      ...lead,
      followup_message: getFollowupMessage(lead),
    }));

    const json = JSON.stringify(payload, null, 2);

    downloadTextFile(
      "leads-export.json",
      "application/json;charset=utf-8;",
      json,
    );
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <main className="w-full max-w-5xl">
        <Card className="shadow-sm">
          <CardHeader className="gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <CardTitle className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Dashboard
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Leads parsed from your CSV input.
              </p>
            </div>
            <Button asChild variant="outline" className="w-full sm:w-auto">
              <Link href="/">Back</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {error ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            ) : null}

            {enrichedLeads === null ? (
              <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
                Loading leads…
              </div>
            ) : enrichedLeads.length === 0 ? (
              <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center">
                <p className="text-sm font-medium">No leads to display.</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Go back and process a CSV to populate the dashboard.
                </p>
                <div className="mt-4 flex justify-center">
                  <Button asChild>
                    <Link href="/">Process CSV</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
                    <Input
                      type="search"
                      placeholder="Search by name, email, or phone…"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="h-8 w-full sm:max-w-[240px]"
                    />
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-muted-foreground sm:mr-1">
                        Urgency:
                      </span>
                      {(["All", "High", "Medium", "Low"] as const).map(
                        (opt) => (
                          <Button
                            key={opt}
                            variant={
                              urgencyFilter === opt ? "default" : "outline"
                            }
                            size="xs"
                            onClick={() => setUrgencyFilter(opt)}
                          >
                            {opt}
                          </Button>
                        ),
                      )}
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="self-start sm:self-auto"
                      >
                        Export
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-64">
                      <DropdownMenuItem onClick={() => handleExportCsv("raw")}>
                        Export Leads (raw)
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handleExportCsv("intelligence")}
                      >
                        Export Leads + Intelligence
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleExportCsv("full")}>
                        Export Leads + Intelligence + Generated Messages
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleExportJson}>
                        Export JSON (pretty-printed)
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <div className="text-xs text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium">
                    {filteredAndSortedLeads?.length ?? 0}
                  </span>{" "}
                  lead(s).
                </div>
                <div className="overflow-x-auto rounded-lg border border-border/80">
                  {(filteredAndSortedLeads?.length ?? 0) === 0 ? (
                    <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                      No leads match your search or filters.
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead
                            className="min-w-[160px] cursor-pointer select-none hover:bg-muted/50"
                            onClick={() => handleSortClick("name")}
                          >
                            <span className="inline-flex items-center gap-1">
                              Name
                              {sortColumn === "name" && (
                                <span className="text-muted-foreground">
                                  {sortDirection === "asc" ? "▲" : "▼"}
                                </span>
                              )}
                            </span>
                          </TableHead>
                          <TableHead className="min-w-[200px]">Email</TableHead>
                          <TableHead className="min-w-[120px]">Phone</TableHead>
                          <TableHead className="min-w-[140px]">
                            Last Contact Date
                          </TableHead>
                          <TableHead
                            className="min-w-[80px] cursor-pointer select-none text-right hover:bg-muted/50"
                            onClick={() =>
                              handleSortClick("daysSinceLastContact")
                            }
                          >
                            <span className="inline-flex items-center justify-end gap-1">
                              Days Since Last Contact
                              {sortColumn === "daysSinceLastContact" && (
                                <span className="text-muted-foreground">
                                  {sortDirection === "asc" ? "▲" : "▼"}
                                </span>
                              )}
                            </span>
                          </TableHead>
                          <TableHead
                            className="min-w-[110px] cursor-pointer select-none hover:bg-muted/50"
                            onClick={() => handleSortClick("urgency")}
                          >
                            <span className="inline-flex items-center gap-1">
                              Urgency
                              {sortColumn === "urgency" && (
                                <span className="text-muted-foreground">
                                  {sortDirection === "asc" ? "▲" : "▼"}
                                </span>
                              )}
                            </span>
                          </TableHead>
                          <TableHead className="min-w-[220px]">
                            Suggested Action
                          </TableHead>
                          <TableHead className="min-w-[140px] text-right">
                            Actions
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(filteredAndSortedLeads ?? []).map((lead, idx) => (
                          <TableRow key={`${lead.email}-${idx}`}>
                            <TableCell className="font-medium">
                              {lead.name}
                            </TableCell>
                            <TableCell className="truncate">
                              <span className="block max-w-[220px] truncate">
                                {lead.email}
                              </span>
                            </TableCell>
                            <TableCell>{lead.phone || "—"}</TableCell>
                            <TableCell>
                              {formatDate(lead.last_contact_date)}
                            </TableCell>
                            <TableCell className="text-right tabular-nums">
                              {lead.daysSinceLastContact}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={getUrgencyBadgeVariant(
                                  lead.urgencyLevel,
                                )}
                              >
                                {lead.urgencyLevel}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {lead.suggestedAction}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedLead(lead);
                                  setHasCopied(false);
                                  setIsDialogOpen(true);
                                }}
                              >
                                Generate Message
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
      <Dialog
        open={isDialogOpen && Boolean(selectedLead)}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) {
            setSelectedLead(null);
            setHasCopied(false);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Personalized follow-up message</DialogTitle>
            <DialogDescription>
              Review and copy a tailored follow-up message for this lead.
            </DialogDescription>
          </DialogHeader>
          {selectedLead ? (
            <div className="space-y-3">
              <div className="rounded-md border border-border/80 bg-muted/40 p-3 text-sm text-foreground">
                {selectedMessage}
              </div>
              <p className="text-xs text-muted-foreground">
                <span className="font-medium">{selectedLead.name}</span> ·{" "}
                Urgency:{" "}
                <span className="font-medium">{selectedLead.urgencyLevel}</span>{" "}
                · Suggested action:{" "}
                <span className="font-medium">
                  {selectedLead.suggestedAction}
                </span>
              </p>
            </div>
          ) : null}
          <DialogFooter className="mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setIsDialogOpen(false);
              }}
            >
              Close
            </Button>
            <Button
              onClick={async () => {
                if (!selectedMessage) return;
                try {
                  await navigator.clipboard.writeText(selectedMessage);
                  setHasCopied(true);
                  window.setTimeout(() => setHasCopied(false), 2000);
                } catch {
                  setHasCopied(false);
                }
              }}
            >
              {hasCopied ? "Copied" : "Copy to Clipboard"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
