import { useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export interface Option {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface MultiSelectProps {
  options: Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  placeholder?: string;
  className?: string;
  maxCount?: number;
  modalPopover?: boolean;
  asChild?: boolean;
  disabled?: boolean;
}

export function MultiSelect({
  options,
  selected,
  onChange,
  placeholder = "Selecionar itens...",
  className,
  maxCount = 3,
  disabled = false,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);

  const handleToggleOption = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((s) => s !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  const handleRemoveOption = (value: string) => {
    onChange(selected.filter((s) => s !== value));
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-full justify-between text-left font-normal h-auto min-h-[40px] p-2",
            className
          )}
          disabled={disabled}
        >
          <div className="flex gap-1 flex-wrap">
            {selected.length === 0 && (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
            {selected.length <= maxCount && (
              <>
                {selected.map((value) => {
                  const option = options.find((o) => o.value === value);
                  return (
                    <Badge
                      variant="secondary"
                      key={value}
                      className="mr-1 mb-1"
                    >
                      {option?.label}
                      <span
                        className="ml-1 hover:bg-muted rounded-full cursor-pointer"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleRemoveOption(value);
                        }}
                      >
                        <X className="h-3 w-3" />
                      </span>
                    </Badge>
                  );
                })}
              </>
            )}
            {selected.length > maxCount && (
              <Badge variant="secondary" className="mr-1 mb-1">
                {selected.length} selecionados
              </Badge>
            )}
          </div>
          <ChevronDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[var(--radix-dropdown-menu-trigger-width)] max-h-64 overflow-auto">
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            className="flex items-center space-x-2 cursor-pointer"
            onClick={(e) => {
              e.preventDefault();
              handleToggleOption(option.value);
            }}
          >
            <Checkbox
              checked={selected.includes(option.value)}
              onChange={() => handleToggleOption(option.value)}
            />
            <Label className="cursor-pointer flex-1">
              {option.label}
            </Label>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}