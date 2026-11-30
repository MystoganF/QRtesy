import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  Calendar,
  Check,
  ChevronsUpDown,
  Clock,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import type { EventDetails, PublicEventSummary } from '@/modules/events/types/event.types';
import { formatEventDate, formatTimeRange } from '@/shared/lib/dateTime';

export type SelectableEvent = Pick<
  PublicEventSummary | EventDetails,
  'id' | 'title' | 'venue' | 'startsAt' | 'endsAt'
>;

interface DateGroup {
  dateKey: string;
  isToday: boolean;
  items: { event: SelectableEvent; flatIndex: number }[];
}

interface SearchableEventSelectProps {
  events: SelectableEvent[];
  selectedEvent: SelectableEvent | null;
  todayEvents: SelectableEvent[];
  disabled?: boolean;
  onSelect: (event: SelectableEvent) => void;
}

export function SearchableEventSelect({
  events,
  selectedEvent,
  todayEvents,
  disabled = false,
  onSelect,
}: SearchableEventSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef(new Map<number, HTMLButtonElement>());

  const [isOpen, setIsOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const todayDateLabel = useMemo(() => formatEventDate(new Date().toISOString()), []);

  const filteredEvents = useMemo(() => {
    const query = searchInput.trim().toLowerCase();
    if (!query) return events;

    return events.filter((ev) => {
      const dateStr = formatEventDate(ev.startsAt).toLowerCase();
      return (
        ev.title.toLowerCase().includes(query) ||
        ev.venue.toLowerCase().includes(query) ||
        dateStr.includes(query)
      );
    });
  }, [events, searchInput]);

  const { dateGroups, flatOptions } = useMemo(() => {
    const groups: DateGroup[] = [];
    const flat: SelectableEvent[] = [];

    for (const ev of filteredEvents) {
      const dateLabel = formatEventDate(ev.startsAt);
      const isToday = dateLabel === todayDateLabel;
      const flatIndex = flat.length;
      flat.push(ev);

      const lastGroup = groups[groups.length - 1];
      if (lastGroup && lastGroup.dateKey === dateLabel) {
        lastGroup.items.push({ event: ev, flatIndex });
      } else {
        groups.push({
          dateKey: dateLabel,
          isToday,
          items: [{ event: ev, flatIndex }],
        });
      }
    }

    return { dateGroups: groups, flatOptions: flat };
  }, [filteredEvents, todayDateLabel]);

  useEffect(() => {
    if (!isOpen) return;

    const selectedIdx = selectedEvent
      ? flatOptions.findIndex((ev) => ev.id === selectedEvent.id)
      : -1;
    setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
  }, [searchInput, isOpen, selectedEvent, flatOptions]);

  useEffect(() => {
    if (!isOpen) return;

    const frame = window.requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const el = itemRefs.current.get(highlightedIndex);
    el?.scrollIntoView({ block: 'nearest' });
  }, [highlightedIndex, isOpen]);

  const handleCommitSelection = (event: SelectableEvent) => {
    onSelect(event);
    setIsOpen(false);
    setSearchInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (flatOptions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % flatOptions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + flatOptions.length) % flatOptions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatOptions[highlightedIndex];
      if (target) {
        handleCommitSelection(target);
      }
    }
  };

  return (
    <div ref={containerRef} onKeyDown={handleKeyDown} className="relative space-y-2.5">
      {/* One-Tap Quick Switcher for Today's Events */}
      {todayEvents.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 pr-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Today
          </span>
          {todayEvents.slice(0, 4).map((ev) => {
            const isSelected = selectedEvent?.id === ev.id;
            return (
              <button
                key={ev.id}
                type="button"
                disabled={disabled}
                onClick={() => handleCommitSelection(ev)}
                className={`inline-flex max-w-[230px] cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  isSelected
                    ? 'bg-[#0088EE] text-white shadow-2xs'
                    : 'border border-slate-200 bg-[#F8FAFC] text-[#16243D] hover:border-[#BAE0FF] hover:bg-[#EBF6FF] hover:text-[#0088EE]'
                }`}
              >
                <span className="truncate">{ev.title}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Combobox Trigger Button */}
      <button
        ref={triggerRef}
        id="checkinEvent"
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 py-2.5 text-left transition hover:border-[#BAE0FF] hover:bg-white focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF6FF] text-[#0088EE]">
            <Calendar className="h-4 w-4" />
          </span>

          {selectedEvent ? (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#16243D]">{selectedEvent.title}</p>
              <p className="mt-0.5 truncate text-xs text-slate-500">
                {formatEventDate(selectedEvent.startsAt)} ·{' '}
                {formatTimeRange(selectedEvent.startsAt, selectedEvent.endsAt)} ·{' '}
                {selectedEvent.venue}
              </p>
            </div>
          ) : (
            <span className="text-sm font-medium text-slate-500">
              {disabled ? 'Loading active events...' : 'Search and select an active event...'}
            </span>
          )}
        </div>

        <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      {/* Searchable Date-Grouped Popover Listbox */}
      {isOpen && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          {/* Search Input Header */}
          <div className="border-b border-slate-100 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by event name, venue, or date..."
                aria-label="Filter events by title, venue, or date"
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 text-sm text-[#16243D] placeholder:text-slate-400 focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0088EE]/15"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    searchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Date-Organized Results */}
          <div role="listbox" className="max-h-96 overflow-y-auto px-1.5 pb-1.5 pt-0">
            {flatOptions.length === 0 ? (
              <div className="px-4 py-8 text-center">
                <p className="text-sm font-bold text-[#16243D]">No matching events found</p>
                <p className="mt-1 text-xs text-slate-500">
                  Try searching by a different event title, venue, or date.
                </p>
              </div>
            ) : (
              <div>
                {dateGroups.map((group) => (
                  <div key={group.dateKey}>
                    {/* Opaque Flush Sticky Date Section Header */}
                    <div className="sticky top-0 z-20 -mx-1.5 flex items-center justify-between border-b border-slate-200/80 bg-[#F8FAFC] px-4 py-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                          group.isToday ? 'text-emerald-700' : 'text-slate-600'
                        }`}
                      >
                        {group.isToday && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        )}
                        {group.isToday ? `Today · ${group.dateKey}` : group.dateKey}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {group.items.length} {group.items.length === 1 ? 'event' : 'events'}
                      </span>
                    </div>

                    {/* Events on this Date */}
                    <div className="space-y-0.5 py-1.5">
                      {group.items.map(({ event: ev, flatIndex }) => {
                        const isSelected = selectedEvent?.id === ev.id;
                        const isHighlighted = highlightedIndex === flatIndex;

                        return (
                          <button
                            key={ev.id}
                            ref={(node) => {
                              if (node) {
                                itemRefs.current.set(flatIndex, node);
                              } else {
                                itemRefs.current.delete(flatIndex);
                              }
                            }}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onMouseEnter={() => setHighlightedIndex(flatIndex)}
                            onClick={() => handleCommitSelection(ev)}
                            className={`flex w-full cursor-pointer items-start justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                              isHighlighted
                                ? 'bg-[#EBF6FF]/90 text-[#16243D]'
                                : 'text-[#16243D] hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0 space-y-1">
                              <p className="truncate text-sm font-bold">{ev.title}</p>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3 text-[#0088EE]" />
                                  {formatTimeRange(ev.startsAt, ev.endsAt)}
                                </span>
                                <span className="inline-flex items-center gap-1 truncate">
                                  <MapPin className="h-3 w-3 text-[#0088EE]" />
                                  {ev.venue}
                                </span>
                              </div>
                            </div>

                            {isSelected && (
                              <Check className="mt-1 h-4 w-4 shrink-0 text-[#0088EE]" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Summary */}
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-3 py-2 text-[11px] text-slate-500">
            <span>
              {searchInput.trim()
                ? `Showing ${flatOptions.length} of ${events.length} active events`
                : `Showing all ${events.length} active ${events.length === 1 ? 'event' : 'events'} · Organized by date`}
            </span>
            <span className="hidden sm:inline">↑↓ navigate · Enter select</span>
          </div>
        </div>
      )}
    </div>
  );
}