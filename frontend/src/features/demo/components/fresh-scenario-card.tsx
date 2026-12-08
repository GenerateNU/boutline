"use client";

import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined";

import { Button } from "@/components/primitives/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/primitives/card";
import { DEMO_COMPETITORS_CSV } from "@/features/demo/lib/demo-competitors-csv";
import { usePrefillCreationForm } from "@/features/demo/hooks/use-prefill-creation-form";

// A data URI rather than a Blob URL, so there is no object URL to create and revoke.
const CSV_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent(DEMO_COMPETITORS_CSV)}`;

interface FreshScenarioCardProps {
  onNavigate: (href: string) => void;
}

export function FreshScenarioCard({ onNavigate }: FreshScenarioCardProps) {
  const prefill = usePrefillCreationForm(onNavigate);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Fresh</CardTitle>
        <CardDescription className="whitespace-normal text-sm text-neutral-secondary">
          Build the tournament live: prefill the creation form, then import the 24 fencers from the CSV.
        </CardDescription>
      </CardHeader>
      <div className="flex flex-wrap gap-3">
        <Button onClick={prefill}>Prefill creation form</Button>
        <Button asChild variant="outline">
          <a href={CSV_HREF} download="demo-fencers.csv">
            <FileDownloadOutlined aria-hidden />
            Download fencer CSV
          </a>
        </Button>
      </div>
    </Card>
  );
}
