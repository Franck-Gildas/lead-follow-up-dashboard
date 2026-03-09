"use client";

import Link from "next/link";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

function getLeadIntelligence(lead: Lead): Omit<
  LeadWithIntelligence,
  keyof Lead
> {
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

export default function DashboardPage() {
  const [leads, setLeads] = React.useState<Lead[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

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
      setError("Unable to read lead data from localStorage. Please re-process.");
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

  const getUrgencyBadgeVariant = (urgency: UrgencyLevel) => {
    if (urgency === "High") return "destructive" as const;
    if (urgency === "Medium") return "warning" as const;
    return "success" as const;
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
              <div className="space-y-2">
                <div className="text-xs text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium">{enrichedLeads.length}</span>{" "}
                  lead(s).
                </div>
                <div className="overflow-x-auto rounded-lg border border-border/80">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="min-w-[160px]">Name</TableHead>
                        <TableHead className="min-w-[200px]">Email</TableHead>
                        <TableHead className="min-w-[120px]">Phone</TableHead>
                        <TableHead className="min-w-[140px]">
                          Last Contact Date
                        </TableHead>
                        <TableHead className="min-w-[80px] text-right">
                          Days Since Last Contact
                        </TableHead>
                        <TableHead className="min-w-[110px]">Urgency</TableHead>
                        <TableHead className="min-w-[220px]">
                          Suggested Action
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {enrichedLeads.map((lead, idx) => (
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
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
