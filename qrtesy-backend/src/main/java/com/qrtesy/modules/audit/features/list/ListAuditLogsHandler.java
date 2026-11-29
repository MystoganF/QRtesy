package com.qrtesy.modules.audit.features.list;

import com.qrtesy.modules.audit.domain.AuditAction;
import com.qrtesy.modules.audit.domain.AuditLogEntity;
import com.qrtesy.modules.audit.domain.AuditLogRepository;
import com.qrtesy.modules.events.domain.EventEntity;
import com.qrtesy.modules.events.domain.EventRepository;
import java.time.ZoneId;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ListAuditLogsHandler {

    private final AuditLogRepository auditLogRepository;
    private final EventRepository eventRepository;
    private final ZoneId manilaZoneId;

    public ListAuditLogsHandler(
            AuditLogRepository auditLogRepository,
            EventRepository eventRepository,
            ZoneId manilaZoneId
    ) {
        this.auditLogRepository = auditLogRepository;
        this.eventRepository = eventRepository;
        this.manilaZoneId = manilaZoneId;
    }

    @Transactional(readOnly = true)
    public AuditLogPageResponse handle(UUID eventId, String category, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));

        Set<AuditAction> filteredActions = resolveCategoryActions(category);
        boolean filterByActions = !filteredActions.isEmpty();
        Set<AuditAction> queryActions = filterByActions
                ? filteredActions
                : EnumSet.allOf(AuditAction.class);

        Page<AuditLogEntity> resultPage = auditLogRepository.findPaginated(
                eventId,
                filterByActions,
                queryActions,
                PageRequest.of(safePage, safeSize)
        );

        List<AuditLogEntity> logs = resultPage.getContent();

        Set<UUID> eventIds = logs.stream()
                .map(AuditLogEntity::getEventId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<UUID, String> eventTitles = eventIds.isEmpty()
                ? Map.of()
                : eventRepository.findAllById(eventIds).stream()
                .collect(Collectors.toMap(EventEntity::getId, EventEntity::getTitle));

        List<AuditLogItemResponse> items = logs.stream()
                .map(log -> new AuditLogItemResponse(
                        log.getId(),
                        log.getEventId(),
                        log.getEventId() != null ? eventTitles.get(log.getEventId()) : null,
                        log.getRegistrationId(),
                        log.getActorType().name(),
                        log.getActorLabel(),
                        log.getAction().name(),
                        log.getSummary(),
                        log.getCreatedAt().atZone(manilaZoneId).toOffsetDateTime(),
                        manilaZoneId.getId()
                ))
                .toList();

        return new AuditLogPageResponse(
                items,
                resultPage.getNumber(),
                resultPage.getSize(),
                resultPage.getTotalElements(),
                resultPage.getTotalPages(),
                resultPage.hasNext(),
                resultPage.hasPrevious()
        );
    }

    private Set<AuditAction> resolveCategoryActions(String category) {
        if (category == null || category.isBlank()) {
            return Set.of();
        }
        return switch (category.trim().toUpperCase(Locale.ROOT)) {
            case "ALL" -> Set.of();
            case "CHECKINS" -> Set.of(AuditAction.TICKET_CHECKED_IN, AuditAction.CHECKIN_UNDONE);
            case "WAITLIST_CANCEL" -> Set.of(AuditAction.WAITLIST_PROMOTED, AuditAction.REGISTRATION_CANCELLED);
            case "EVENTS" -> Set.of(AuditAction.EVENT_CREATED, AuditAction.EVENT_UPDATED, AuditAction.EVENT_CLOSED);
            default -> {
                try {
                    yield Set.of(AuditAction.valueOf(category.trim().toUpperCase(Locale.ROOT)));
                } catch (IllegalArgumentException ex) {
                    yield Set.of();
                }
            }
        };
    }
}