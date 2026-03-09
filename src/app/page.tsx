import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export default function Home() {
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
              />
              <p className="text-xs text-muted-foreground">
                Expected columns:{" "}
                <span className="font-medium">
                  name, email, phone, last_contact_date
                </span>
                .
              </p>
            </div>

            <div className="flex flex-col items-stretch justify-between gap-3 pt-2 sm:flex-row sm:items-center">
              <Button type="button" className="w-full sm:w-auto">
                Process Leads
              </Button>
              <p className="text-xs text-muted-foreground sm:text-right">
                This is a static prototype. Processing logic will be added
                later.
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
