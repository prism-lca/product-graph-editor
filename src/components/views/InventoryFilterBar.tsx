import { useState } from "react"
import { Check, ChevronsUpDown, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { EMPTY_FILTER, isFilterActive, type InventoryFilter } from "@/lib/inventoryFilters"
import { cn } from "@/lib/utils"

const ALL_TYPES = "__all__"
const typeLabel = (type: string) => type.charAt(0).toUpperCase() + type.slice(1)

export function InventoryFilterBar({ filter, onChange, types, classifications, shown, total }: {
  filter: InventoryFilter
  onChange: (filter: InventoryFilter) => void
  types: { value: string; count: number }[]
  classifications: { value: string; count: number; depth: number }[]
  shown: number
  total: number
}) {
  const [open, setOpen] = useState(false)
  const set = (patch: Partial<InventoryFilter>) => onChange({ ...filter, ...patch })
  const active = isFilterActive(filter)

  return <div className="inventory-filter-bar" role="search" aria-label="Filter inventory flows">
    <InputGroup className="inventory-filter-search">
      <InputGroupAddon><Search /></InputGroupAddon>
      <InputGroupInput
        type="search"
        value={filter.query}
        onChange={(event) => set({ query: event.target.value })}
        onKeyDown={(event) => { if (event.key === "Escape" && filter.query) { event.preventDefault(); set({ query: "" }) } }}
        placeholder="Search flows…"
        aria-label="Search flows"
      />
      {filter.query ? <InputGroupAddon align="inline-end"><InputGroupButton size="icon-xs" aria-label="Clear search" onClick={() => set({ query: "" })}><X /></InputGroupButton></InputGroupAddon> : null}
    </InputGroup>

    <Select value={filter.type || ALL_TYPES} onValueChange={(value) => set({ type: value === ALL_TYPES ? "" : value })}>
      <SelectTrigger className="inventory-filter-type" aria-label="Flow type"><SelectValue /></SelectTrigger>
      <SelectContent position="popper">
        <SelectItem value={ALL_TYPES}>All flow types</SelectItem>
        {types.map((type) => <SelectItem key={type.value} value={type.value}>{typeLabel(type.value)} ({type.count})</SelectItem>)}
      </SelectContent>
    </Select>

    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} aria-label="Classification" className="inventory-filter-classification bg-transparent font-normal dark:bg-input/30">
          <span className="truncate">{filter.classification || "All classifications"}</span>
          <ChevronsUpDown className="opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="inventory-filter-popover w-(--radix-popover-trigger-width) min-w-64 max-w-[calc(100vw-24px)] p-0" align="start" collisionPadding={12}>
        <Command>
          <CommandInput placeholder="Search classifications…" />
          <CommandList>
            <CommandEmpty>No classification found.</CommandEmpty>
            <CommandGroup>
              <CommandItem value="All classifications" onSelect={() => { set({ classification: "" }); setOpen(false) }}>
                <Check className={cn(filter.classification ? "opacity-0" : "opacity-100")} />All classifications
              </CommandItem>
              {classifications.map((option) => <CommandItem key={option.value} value={option.value} onSelect={() => { set({ classification: option.value }); setOpen(false) }}>
                <Check className={cn(filter.classification === option.value ? "opacity-100" : "opacity-0")} />
                <span className="min-w-0 flex-1 truncate" style={{ paddingLeft: option.depth * 12 }}>{option.value.split(" › ").at(-1)}</span>
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">{option.count}</span>
              </CommandItem>)}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>

    <span className="inventory-filter-count" aria-live="polite">{active ? `${shown} of ${total} flows` : `${total} flows`}</span>
    {active ? <Button variant="ghost" size="sm" onClick={() => onChange(EMPTY_FILTER)}>Clear filters</Button> : null}
  </div>
}
