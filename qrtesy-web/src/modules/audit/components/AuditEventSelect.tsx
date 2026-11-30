import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  Calendar,
  Check,
  ChevronsUpDown,
  Clock,
  Layers,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { formatEventDate, formatTimeRange } from '@/shared/lib/dateTime';

export interface AuditFilterEvent {
  id: string;
  title: string;
  venue?: string;
  startsAt?: string;
  endsAt?: string;
}

interface DateGroup {
  dateKey: string;
  isToday: boolean;
  items: { event: AuditFilterEvent; flatIndex: number }[];
}

interface AuditEventSelectProps {
  events: AuditFilterEvent[];
  selectedEventId: string;
  onSelect: (eventId: string) => void;
}

export function AuditEventSelect({
  events,
  selectedEventId,
  onSelect,
}: AuditEventSelectProps) {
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
      if (!a.startsAt && !b.startsAt) return a.title.localeCompare(b.title);
      if (!a.startsAt) return 1;
      if (!b.startsAt) return -1;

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

  const filteredEvents = useMemo(() => {
    const query = searchInput.trim().toLowerCase();
    if (!query) return sortedEvents;

    return sortedEvents.filter((ev) => {
      const dateStr = ev.startsAt ? formatEventDate(ev.startsAt).toLowerCase() : '';
      const venueStr = ev.venue?.toLowerCase() ?? '';
      return (
        ev.title.toLowerCase().includes(query) ||
        venueStr.includes(query) ||
        dateStr.includes(query)
      );
    });
  }, [sortedEvents, searchInput]);

  const showAllEventsOption = useMemo(() => {
    const query = searchInput.trim().toLowerCase();
    return !query || 'all events'.includes(query);
  }, [searchInput]);

  const { dateGroups, selectableIds } = useMemo(() => {
    const groups: DateGroup[] = [];
    const ids: string[] = [];

    if (showAllEventsOption) {
      ids.push('');
    }

    for (const ev of filteredEvents) {
      const dateLabel = ev.startsAt ? formatEventDate(ev.startsAt) : 'Events';
      const isToday = Boolean(ev.startsAt) && dateLabel === todayDateLabel;
      const flatIndex = ids.length;
      ids.push(ev.id);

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

    return { dateGroups: groups, selectableIds: ids };
  }, [filteredEvents, showAllEventsOption, todayDateLabel]);

  useEffect(() => {
    if (!isOpen) return;

    const currentIdx = selectableIds.findIndex((id) => id === selectedEventId);
    setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
  }, [searchInput, isOpen, selectedEventId, selectableIds]);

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

    if (selectableIds.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % selectableIds.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + selectableIds.length) % selectableIds.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const targetId = selectableIds[highlightedIndex];
      if (targetId !== undefined) {
        handleCommitSelection(targetId);
      }
    }
  };

  return (
    <div ref={containerRef} onKeyDown={handleKeyDown} className="relative w-full sm:w-auto">
      {/* Compact Header Combobox Trigger */}
      <div className="flex items-center gap-1.5">
        <button
          ref={triggerRef}
          type="button"
          role="combobox"
          aria-label="Filter audit logs by event"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`flex min-h-[40px] w-full min-w-[230px] max-w-full cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3 py-1.5 text-left text-xs font-semibold transition sm:max-w-[320px] ${
            selectedEvent
              ? 'border-[#BAE0FF] bg-[#F8FBFF] text-[#16243D] hover:border-[#0088EE]'
              : 'border-slate-200 bg-[#F8FAFC] text-[#16243D] hover:border-[#BAE0FF] hover:bg-white'
          } focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#0088EE]/15`}
        >
          <span className="flex min-w-0 items-center gap-2">
            {selectedEvent ? (
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0088EE]" />
            ) : (
              <Layers className="h-3.5 w-3.5 shrink-0 text-[#0088EE]" />
            )}
            <span className="truncate">
              {selectedEvent ? selectedEvent.title : `All Events (${events.length})`}
            </span>
          </span>

          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        </button>

        {selectedEvent && (
          <button
            type="button"
            onClick={() => handleCommitSelection('')}
            aria-label="Clear event filter"
            title="Show all events"
            className="inline-flex h-[40px] w-[40px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Right-Aligned Date-Grouped Popover */}
      {isOpen && (
        <div className="absolute left-0 right-0 z-40 mt-1.5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:left-auto sm:w-[420px]">
          {/* Search Input */}
          <div className="border-b border-slate-100 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search event by title, venue, or date..."
                aria-label="Filter events by title, venue, or date"
                className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pl-9 pr-8 text-xs text-[#16243D] placeholder:text-slate-400 focus:border-[#0088EE] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0088EE]/15"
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

          {/* Scrollable Listbox */}
          <div role="listbox" className="max-h-96 overflow-y-auto px-1.5 pb-1.5 pt-0">
            {/* Pinned "All Events" Option */}
            {showAllEventsOption && (
              <div className="border-b border-slate-100 py-1.5">
                <button
                  ref={(node) => {
                    if (node) {
                      itemRefs.current.set(0, node);
                    } else {
                      itemRefs.current.delete(0);
                    }
                  }}
                  type="button"
                  role="option"
                  aria-selected={selectedEventId === ''}
                  onMouseEnter={() => setHighlightedIndex(0)}
                  onClick={() => handleCommitSelection('')}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                    highlightedIndex === 0
                      ? 'bg-[#EBF6FF]/90 text-[#16243D]'
                      : 'text-[#16243D] hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EBF6FF] text-[#0088EE]">
                      <Layers className="h-3.5 w-3.5" />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#16243D]">All Events</p>
                      <p className="text-[11px] text-slate-500">
                        Show audit activity across all {events.length} events
                      </p>
                    </div>
                  </div>

                  {selectedEventId === '' && (
                    <Check className="h-4 w-4 shrink-0 text-[#0088EE]" />
                  )}
                </button>
              </div>
            )}

            {dateGroups.length === 0 && !showAllEventsOption ? (
              <div className="px-4 py-8 text-center">
                <p className="text-xs font-bold text-[#16243D]">No matching events found</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Try searching by a different title, venue, or date.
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
                              <p className="truncate text-xs font-bold">{ev.title}</p>
                              {(ev.startsAt || ev.venue) && (
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                                  {ev.startsAt && ev.endsAt && (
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
                ? `Showing ${filteredEvents.length} of ${events.length} events`
                : `All ${events.length} events · Organized by date`}
            </span>
            <span className="hidden sm:inline">↑↓ navigate · Enter select</span>
          </div>
        </div>
      )}
    </div>
  );
}