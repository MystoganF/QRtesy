package com.qrtesy.modules.events.features.listpublic;

import com.qrtesy.modules.events.domain.EventAvailabilityProjection;
import com.qrtesy.modules.events.domain.EventRepository;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ListPublicEventsHandler {

    private final EventRepository eventRepository;
    private final ZoneId manilaZoneId;

    public ListPublicEventsHandler(EventRepository eventRepository, ZoneId manilaZoneId) {
        this.eventRepository = eventRepository;
        this.manilaZoneId = manilaZoneId;
    }

    @Transactional(readOnly = true)
    public List<PublicEventSummaryResponse> handle() {
        return eventRepository.findAllPublishedWithAvailability()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public PublicEventsPageResponse handlePaginated(
            int page,
            int size,
            String search,
            String availability
    ) {
        Instant now = Instant.now();

        List<PublicEventSummaryResponse> allUpcoming = eventRepository.findAllPublishedWithAvailability()
                .stream()
                .filter(row -> !row.getEndsAt().isBefore(now))
                .map(this::toResponse)
                .toList();

        int allUpcomingCount = allUpcoming.size();
        int openCount = (int) allUpcoming.stream().filter(ev -> !ev.full()).count();
        int waitlistCount = allUpcomingCount - openCount;

        String normalizedFilter = availability == null
                ? "ALL"
                : availability.trim().toUpperCase(Locale.ROOT);
        String normalizedQuery = search == null
                ? ""
                : search.trim().toLowerCase(Locale.ROOT);

        List<PublicEventSummaryResponse> filtered = allUpcoming.stream()
                .filter(ev -> {
                    if ("OPEN".equals(normalizedFilter) && ev.full()) {
                        return false;
                    }
                    if ("WAITLIST".equals(normalizedFilter) && !ev.full()) {
                        return false;
                    }
                    if (normalizedQuery.isEmpty()) {
                        return true;
                    }
                    return ev.title().toLowerCase(Locale.ROOT).contains(normalizedQuery)
                            || ev.venue().toLowerCase(Locale.ROOT).contains(normalizedQuery);
                })
                .toList();

        int safeSize = Math.max(1, Math.min(size, 50));
        int totalItems = filtered.size();
        int totalPages = totalItems == 0 ? 0 : (int) Math.ceil((double) totalItems / safeSize);
        int safePage = totalPages == 0 ? 0 : Math.max(0, Math.min(page, totalPages - 1));

        int fromIndex = Math.min(safePage * safeSize, totalItems);
        int toIndex = Math.min(fromIndex + safeSize, totalItems);
        List<PublicEventSummaryResponse> pagedEvents = filtered.subList(fromIndex, toIndex);

        return new PublicEventsPageResponse(
                pagedEvents,
                safePage,
                safeSize,
                totalItems,
                totalPages,
                safePage + 1 < totalPages,
                safePage > 0,
                allUpcomingCount,
                openCount,
                waitlistCount
        );
    }

    private PublicEventSummaryResponse toResponse(EventAvailabilityProjection row) {
        int capacity = row.getCapacity();
        int occupied = row.getOccupiedCount().intValue();
        int remaining = Math.max(0, capacity - occupied);

        return new PublicEventSummaryResponse(
                row.getId(),
                row.getTitle(),
                row.getDescription(),
                row.getVenue(),
                row.getStartsAt().atZone(manilaZoneId).toOffsetDateTime(),
                row.getEndsAt().atZone(manilaZoneId).toOffsetDateTime(),
                manilaZoneId.getId(),
                capacity,
                occupied,
                remaining,
                remaining == 0
        );
    }
}