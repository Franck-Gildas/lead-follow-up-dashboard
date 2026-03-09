"use client";

import Link from "next/link";
import * as React from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { parseLeadsFromText } from "@/lib/leads";

export default function Home() {
  const router = useRouter();
  const [csvText, setCsvText] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [issues, setIssues] = React.useState<Array<{ line: number; message: string }>>([]);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const onProcess = React.useCallback(() => {
    setError(null);
    setIssues([]);

    const trimmed = csvText.trim();
    if (!trimmed) {
      setError("Please paste CSV data before processing.");
      return;
    }

    setIsProcessing(true);
    try {
      const result = parseLeadsFromText(trimmed);
      if (!result.ok) {
        setError(result.error);
        return;
      }

      if (result.leads.length === 0) {
        setError("No valid leads were found. Please check your CSV rows.");
        setIssues(result.skipped.slice(0, 5));
        return;
      }

      if (result.skipped.length > 0) {
        setError(
          `Found ${result.skipped.length} invalid row(s). Please fix them and try again.`
        );
        setIssues(result.skipped.slice(0, 5));
        return;
      }

      try {
        localStorage.setItem("parsedLeads", JSON.stringify(result.leads));
      } catch {
        setError(
          "Unable to save parsed leads to localStorage. Please check browser storage settings."
        );
        return;
      }

      router.push("/dashboard");
    } finally {
      setIsProcessing(false);
    }
  }, [csvText, router]);

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <main className="w-full max-w-xl">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="space-y-1">
              <div className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                Lead Assistant
              </div>
              <div className="space-y-1">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                  Lead Follow-Up Dashboard
                </h1>
                <p className="text-sm text-muted-foreground">
                  Paste your leads in CSV format to generate follow-up actions.
                </p>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="leads"
                className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground"
              >
                CSV input
              </label>
              <Textarea
                id="leads"
                name="leads"
                rows={8}
                placeholder="name,email,phone,last_contact_date&#10;Jane Doe,jane@example.com,+1 555-123-4567,2025-12-01&#10;John Smith,john@example.com,+1 555-987-6543,2025-11-28"
                className="resize-none font-mono text-xs sm:text-sm"
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                aria-invalid={Boolean(error)}
              />
              <p className="text-xs text-muted-foreground">
                Expected columns:{" "}
                <span className="font-medium">
                  name, email, phone, last_contact_date
                </span>
                .
              </p>
            </div>

            {error ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                <div>{error}</div>
                {issues.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
                    {issues.map((i) => (
                      <li key={`${i.line}-${i.message}`}>
                        Line {i.line}: {i.message}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <div className="flex flex-col items-stretch justify-between gap-3 pt-2 sm:flex-row sm:items-center">
              <Button
                type="button"
                className="w-full sm:w-auto"
                onClick={onProcess}
                disabled={isProcessing}
              >
                {isProcessing ? "Processing..." : "Process Leads"}
              </Button>
              <p className="text-xs text-muted-foreground sm:text-right">
                Parsed leads are saved locally and shown in the dashboard.
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
              <span>Need to see the parsed data?</span>
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard">Open dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
