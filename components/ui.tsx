"use client";
import { STATES } from "@/lib/states.ts";

type InputProps = {
  label: string;
  value: string | number;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  className?: string;
  id?: string;
  min?: number;
  step?: string;
};

export function Text({ label, value, onChange, type = "text", placeholder, className, id, min, step }: InputProps) {
  return (
    <label className={`field ${className ?? ""}`}>
      <span>{label}</span>
      <input
        id={id}
        className="input"
        type={type}
        value={value}
        min={min}
        step={step}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

export function Area({ label, value, onChange, rows = 3, placeholder, className }: InputProps & { rows?: number }) {
  return (
    <label className={`field ${className ?? ""}`}>
      <span>{label}</span>
      <textarea className="input" rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

export function Num({ label, value, onChange, className, step = "any", min = 0 }: {
  label: string; value: number; onChange: (n: number) => void; className?: string; step?: string; min?: number;
}) {
  return (
    <label className={`field ${className ?? ""}`}>
      <span>{label}</span>
      <input
        className="input"
        type="number"
        inputMode="decimal"
        min={min}
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(e.target.value === "" ? 0 : Number(e.target.value))}
      />
    </label>
  );
}

export function Select({ label, value, onChange, options, className }: {
  label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string;
}) {
  return (
    <label className={`field ${className ?? ""}`}>
      <span>{label}</span>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}

export function StateSelect({ label, value, onChange, className }: {
  label: string; value: string; onChange: (v: string) => void; className?: string;
}) {
  return (
    <Select
      label={label}
      value={value}
      onChange={onChange}
      className={className}
      options={[{ value: "", label: "Select state" }, ...STATES.map((s) => ({ value: s.code, label: `${s.name} (${s.code})` }))]}
    />
  );
}

export function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm cursor-pointer select-none min-h-[32px]">
      <input type="checkbox" className="size-4 accent-[#1f8a5b]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
