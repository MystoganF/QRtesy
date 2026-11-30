package com.qrtesy.modules.events.features.listpublic;

import java.util.List;

public record PublicEventsPageResponse(
        List<PublicEventSummaryResponse> events,
        int page,
        int size,
        int totalItems,
        int totalPages,
        boolean hasNext,
        boolean hasPrevious,
        int allUpcomingCount,
        int openCount,
        int waitlistCount
) {
}