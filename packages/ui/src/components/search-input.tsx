import { Search as SearchIcon, X } from "lucide-react";
import * as React from "react";

import { cn } from "../lib/utils";
import { Button } from "./button";
import { Input } from "./input";

export type SearchInputProps = Omit<React.ComponentProps<"input">, "type"> & {
  onClear?: () => void;
};

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, onClear, value, ...props }, ref) => {
    const showClear = Boolean(value) && Boolean(onClear);
    return (
      <div className={cn("relative w-full", className)}>
        <SearchIcon
          className="pointer-events-none absolute left-[var(--space-3)] top-1/2 size-5 -translate-y-1/2 text-[var(--color-fg-muted)]"
          aria-hidden
        />
        <Input
          ref={ref}
          type="search"
          value={value}
          className="pl-[var(--space-10)] pr-[var(--space-10)]"
          {...props}
        />
        {showClear ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-[var(--space-1)] top-1/2 size-[var(--control-height-sm)] min-h-[var(--control-height-sm)] min-w-[var(--control-height-sm)] -translate-y-1/2"
            onClick={onClear}
            aria-label="Clear search"
          >
            <X aria-hidden />
          </Button>
        ) : null}
      </div>
    );
  },
);
SearchInput.displayName = "SearchInput";
