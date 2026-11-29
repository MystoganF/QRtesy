package com.qrtesy.modules.audit.features.list;

import java.util.List;

public record AuditLogPageResponse(
        List<AuditLogItemResponse> items,
        int page,
        int size,
        long totalItems,
        int totalPages,
        boolean hasNext,
        boolean hasPrevious
) {
}