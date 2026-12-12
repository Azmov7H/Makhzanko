"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";

/**
 * A date the shopkeeper types the way he reads it: day, month, year.
 *
 * The browser's own date input prints its placeholder in the browser's language,
 * which on an Arabic screen shows mm/dd/yyyy and invites 12/25/2026 - a date no
 * shop here writes. This field shows dd/mm/yyyy and hands back an ISO date for
 * the API, so what he types and what the shop prints agree.
 */
export function isoToDisplay(iso: string) {
    const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : "";
}

export function displayToIso(text: string) {
    const match = text.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!match) return "";
    const day = Number(match[1]);
    const month = Number(match[2]);
    if (day < 1 || day > 31 || month < 1 || month > 12) return "";
    return `${match[3]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function DateField({
    value,
    onChange,
    placeholder = "يوم/شهر/سنة",
    id,
}: {
    /** ISO date (yyyy-mm-dd) or an empty string. */
    value: string;
    onChange: (iso: string) => void;
    placeholder?: string;
    id?: string;
}) {
    const [text, setText] = useState(isoToDisplay(value));

    useEffect(() => {
        setText(isoToDisplay(value));
    }, [value]);

    return (
        <Input
            id={id}
            inputMode="numeric"
            dir="ltr"
            placeholder={placeholder}
            value={text}
            onChange={(event) => {
                const next = event.target.value;
                setText(next);
                const iso = displayToIso(next);
                if (iso) onChange(iso);
                else if (next.trim() === "") onChange("");
            }}
        />
    );
}
