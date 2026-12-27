import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LANGUAGES } from "./languages";

interface Props {
  value: string;
  onChange: (code: string) => void;
  disabled: boolean;
}

export function LanguageSelect({ value, onChange, disabled }: Props) {
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger aria-label="Language" className="w-full min-w-36">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {LANGUAGES.map(([code, name]) => (
          <SelectItem key={code} value={code}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
