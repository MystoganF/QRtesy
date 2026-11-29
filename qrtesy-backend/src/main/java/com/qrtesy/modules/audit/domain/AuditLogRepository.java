package com.qrtesy.modules.audit.domain;

import java.util.Collection;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AuditLogRepository extends JpaRepository<AuditLogEntity, UUID> {

    @Query("""
            SELECT a FROM AuditLogEntity a
            WHERE (:eventId IS NULL OR a.eventId = :eventId)
              AND (:filterByActions = false OR a.action IN :actions)
            ORDER BY a.createdAt DESC
            """)
    Page<AuditLogEntity> findPaginated(
            @Param("eventId") UUID eventId,
            @Param("filterByActions") boolean filterByActions,
            @Param("actions") Collection<AuditAction> actions,
            Pageable pageable
    );
}