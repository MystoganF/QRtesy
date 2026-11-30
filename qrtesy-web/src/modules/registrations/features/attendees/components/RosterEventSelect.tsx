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
import { formatEventDate, formatTimeRange } from '@/shared/lib/dateTime';

export interface RosterFilterEvent {
  id: string;
  title: string;
  venue?: string;
  startsAt: string;
  endsAt?: string;
  status?: string;
}

interface DateGroup {
  dateKey: string;
  isToday: boolean;
  items: { event: RosterFilterEvent; flatIndex: number }[];
}

interface RosterEventSelectProps {
  id?: string;
  events: RosterFilterEvent[];
  selectedEventId: string;
  disabled?: boolean;
  onSelect: (eventId: string) => void;
}

export function RosterEventSelect({
  id,
  events,
  selectedEventId,
  disabled = false,
  onSelect,
}: RosterEventSelectProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef(new Map<number, HTMLButtonElement>());

  const [isOpen, setIsOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const todayDateLabel = useMemo(() => formatEventDate(new Date().toISOString()), []);

  const sortedEvents = useMemo(() => {
    const now = Date.now();
    return [...events].sort((a, b) => {
      const aIsToday = formatEventDate(a.startsAt) === todayDateLabel;
      const bIsToday = formatEventDate(b.startsAt) === todayDateLabel;
      if (aIsToday !== bIsToday) return aIsToday ? -1 : 1;

      const aTime = new Date(a.startsAt).getTime();
      const bTime = new Date(b.startsAt).getTime();

      if (aIsToday && bIsToday) {
        return aTime !== bTime ? aTime - bTime : a.title.localeCompare(b.title);
      }

      const aUpcoming = aTime >= now;
      const bUpcoming = bTime >= now;
      if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;

      if (aUpcoming && bUpcoming) {
        return aTime !== bTime ? aTime - bTime : a.title.localeCompare(b.title);
      }

      return bTime !== aTime ? bTime - aTime : a.title.localeCompare(b.title);
    });
  }, [events, todayDateLabel]);

  const selectedEvent = useMemo(
    () => sortedEvents.find((ev) => ev.id === selectedEventId) ?? null,
    [sortedEvents, selectedEventId],
  );

  const selectedIsToday = useMemo(
    () => (selectedEvent ? formatEventDate(selectedEvent.startsAt) === todayDateLabel : false),
    [selectedEvent, todayDateLabel],
  );

  const filteredEvents = useMemo(() => {
    const query = searchInput.trim().toLowerCase();
    if (!query) return sortedEvents;

    return sortedEvents.filter((ev) => {
      const dateStr = formatEventDate(ev.startsAt).toLowerCase();
      const venueStr = ev.venue?.toLowerCase() ?? '';
      const statusStr = ev.status?.toLowerCase() ?? '';
      return (
        ev.title.toLowerCase().includes(query) ||
        venueStr.includes(query) ||
        dateStr.includes(query) ||
        statusStr.includes(query)
      );
    });
  }, [sortedEvents, searchInput]);

  const { dateGroups, flatOptions } = useMemo(() => {
    const groups: DateGroup[] = [];
    const flat: RosterFilterEvent[] = [];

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

    const currentIdx = flatOptions.findIndex((ev) => ev.id === selectedEventId);
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
  }, [searchInput, isOpen, selectedEventId, flatOptions]);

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

  const handleCommitSelection = (eventId: string) => {
    onSelect(eventId);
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
        handleCommitSelection(target.id);
      }
    }
  };

  return (
    <div ref={containerRef} onKeyDown={handleKeyDown} className="relative mt-1.5">
      {/* Combobox Trigger Button */}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-left transition hover:border-[#BAE0FF] hover:bg-white focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Calendar className="h-4 w-4 shrink-0 text-[#0088EE]" />

          {selectedEvent ? (
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate text-sm font-semibold text-[#16243D]">
                {selectedEvent.title}
              </span>
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  selectedIsToday
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-slate-200/75 text-slate-600'
                }`}
              >
                {selectedIsToday ? 'Today' : formatEventDate(selectedEvent.startsAt)}
              </span>
            </span>
          ) : (
            <span className="text-sm font-medium text-slate-400">
              {disabled ? 'Loading events...' : 'Select an event...'}
            </span>
          )}
        </span>

        <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
      </button>

      {/* Searchable Date-Organized Popover */}
      {isOpen && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl lg:right-auto lg:min-w-[460px]">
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
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 text-xs text-[#16243D] placeholder:text-slate-400 focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0088EE]/15 sm:text-sm"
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

          {/* Scrollable Date-Grouped Results */}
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
                        const isSelected = selectedEventId === ev.id;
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
                            onClick={() => handleCommitSelection(ev.id)}
                            className={`flex w-full cursor-pointer items-start justify-between gap-3 rounded-xl px-3 py-2 text-left transition ${
                              isHighlighted
                                ? 'bg-[#EBF6FF]/90 text-[#16243D]'
                                : 'text-[#16243D] hover:bg-slate-50'
                            }`}
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-xs font-bold sm:text-sm">{ev.title}</p>
                                {ev.status && ev.status !== 'PUBLISHED' && (
                                  <span className="shrink-0 rounded-full border border-slate-200 bg-slate-100 px-2 py-0.2 text-[10px] font-bold uppercase text-slate-600">
                                    {ev.status}
                                  </span>
                                )}
                              </div>

                              {(ev.endsAt || ev.venue) && (
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                                  {ev.endsAt && (
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="h-3 w-3 text-[#0088EE]" />
                                      {formatTimeRange(ev.startsAt, ev.endsAt)}
                                    </span>
                                  )}
                                  {ev.venue && (
                                    <span className="inline-flex items-center gap-1 truncate">
                                      <MapPin className="h-3 w-3 text-[#0088EE]" />
                                      {ev.venue}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            {isSelected && (
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#0088EE]" />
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
                ? `Showing ${flatOptions.length} of ${events.length} events`
                : `Showing all ${events.length} ${events.length === 1 ? 'event' : 'events'} · Organized by date`}
            </span>
            <span className="hidden sm:inline">↑↓ navigate · Enter select</span>
          </div>
        </div>
      )}
    </div>
  );
}