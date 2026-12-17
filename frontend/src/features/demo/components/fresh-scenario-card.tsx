"use client";

import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined";

import { Button } from "@/components/primitives/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/primitives/card";
import { usePrefillCreationForm } from "@/features/demo/hooks/use-prefill-creation-form";
import { CSV_HREF } from "@/features/demo/constants";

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
          Prefill the creation form; its fencers are registered on Continue.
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
