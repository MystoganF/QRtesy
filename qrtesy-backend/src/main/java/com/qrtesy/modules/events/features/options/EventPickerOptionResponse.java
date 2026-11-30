package com.qrtesy.modules.events.features.options;

import com.qrtesy.modules.events.domain.EventStatus;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.UUID;

public record EventPickerOptionResponse(
        UUID id,
        String title,
        String venue,
        OffsetDateTime startsAt,
        OffsetDateTime endsAt,
        String status
) {
    private static final ZoneId MANILA_ZONE = ZoneId.of("Asia/Manila");

    public EventPickerOptionResponse(
            UUID id,
            String title,
            String venue,
            OffsetDateTime startsAt,
            OffsetDateTime endsAt,
            EventStatus status
    ) {
        this(
                id,
                title,
                venue,
                startsAt != null ? startsAt.atZoneSameInstant(MANILA_ZONE).toOffsetDateTime() : null,
                endsAt != null ? endsAt.atZoneSameInstant(MANILA_ZONE).toOffsetDateTime() : null,
                status != null ? status.name() : null
        );
    }

    public EventPickerOptionResponse(
            UUID id,
            String title,
            String venue,
            Instant startsAt,
            Instant endsAt,
            EventStatus status
    ) {
        this(
                id,
                title,
                venue,
                startsAt != null ? startsAt.atZone(MANILA_ZONE).toOffsetDateTime() : null,
                endsAt != null ? endsAt.atZone(MANILA_ZONE).toOffsetDateTime() : null,
                status != null ? status.name() : null
        );
    }
}