package com.qrtesy.modules.events.features.manage;

import java.util.List;

public record StaffEventsPageResponse(
        List<StaffEventResponse> events,
        int page,
        int size,
        long totalItems,
        int totalPages,
        boolean hasNext,
        boolean hasPrevious
) {
}