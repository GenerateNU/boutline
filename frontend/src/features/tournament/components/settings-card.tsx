import CloseOutlined from "@mui/icons-material/CloseOutlined";

import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Text } from "@/components/primitives/text";

import type { SettingsDraftControls } from "@/features/tournament/hooks/use-settings-draft";
import { EMD_FORM_FIELDS } from "@/features/competitor/constants";

interface SettingsCardProps {
  title: string;
  draft: SettingsDraftControls;
  canManage: boolean;
  editable: boolean;
  lockedNote: string;
  children: React.ReactNode;
}

export function SettingsCard({
  title,
  draft: { editing, pending, edit, cancel, save },
  canManage,
  editable,
  lockedNote,
  children,
}: SettingsCardProps) {
  return (
    <Card className="rounded-[20px] p-5 font-manrope">
      <div className="flex items-center justify-between gap-2">
        <Text as="h2" variant="title">
          {title}
        </Text>
        {editing && (
          <Button
            variant="text"
            size="icon"
            className="-my-1.5"
            aria-label="Cancel editing"
            onClick={cancel}
            disabled={pending}
          >
            <CloseOutlined aria-hidden />
          </Button>
        )}
      </div>

      <fieldset disabled={!editing || pending} className={`min-w-0 ${EMD_FORM_FIELDS}`}>
        {children}
      </fieldset>

      {canManage && (
        <>
          <Button
            className="w-full"
            onClick={editing ? save : edit}
            disabled={editing ? pending : !editable}
          >
            {editing ? "Save" : "Edit"}
          </Button>
          {!editable && <Text variant="caption">{lockedNote}</Text>}
        </>
      )}
    </Card>
  );
}
