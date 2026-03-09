"use client";

import Link from "next/link";
import * as React from "react";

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

            {leads === null ? (
              <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
                Loading leads…
              </div>
            ) : leads.length === 0 ? (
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
                  Showing <span className="font-medium">{leads.length}</span>{" "}
                  lead(s).
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Last Contact Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leads.map((lead, idx) => (
                      <TableRow key={`${lead.email}-${idx}`}>
                        <TableCell className="font-medium">
                          {lead.name}
                        </TableCell>
                        <TableCell>{lead.email}</TableCell>
                        <TableCell>{lead.phone || "—"}</TableCell>
                        <TableCell>{formatDate(lead.last_contact_date)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

