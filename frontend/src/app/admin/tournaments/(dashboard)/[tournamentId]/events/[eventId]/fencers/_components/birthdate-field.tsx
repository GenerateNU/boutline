"use client";

import { format, parse } from "date-fns";

import { DateField } from "@/components/primitives/date-field";

const API_DATE = "yyyy-MM-dd";

interface BirthdateFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
}

function BirthdateField({ value, onValueChange, required }: BirthdateFieldProps) {
  return (
    <DateField
      label="Birth date"
      presentation="modal"
      value={value ? parse(value, API_DATE, new Date()) : undefined}
      onValueChange={(date) => onValueChange(format(date, API_DATE))}
      required={required}
    />
  );
}

export { BirthdateField };
