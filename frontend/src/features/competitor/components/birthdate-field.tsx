"use client";

import { format, parse } from "date-fns";

import { DateField } from "@/components/primitives/date-field";
import { API_DATE } from "@/features/competitor/constants";

interface BirthdateFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

function BirthdateField({ value, onValueChange, required, ...aria }: BirthdateFieldProps) {
  return (
    <DateField
      label="Birth date"
      presentation="modal"
      value={value ? parse(value, API_DATE, new Date()) : undefined}
      onValueChange={(date) => onValueChange(format(date, API_DATE))}
      required={required}
      {...aria}
    />
  );
}

export { BirthdateField };
