package com.qrtesy.modules.events.domain;

import com.qrtesy.modules.events.features.options.EventPickerOptionResponse;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EventRepository extends JpaRepository<EventEntity, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM EventEntity e WHERE e.id = :eventId")
    Optional<EventEntity> findByIdForUpdate(@Param("eventId") UUID eventId);

    @Query(value = """
            SELECT
                e.id AS id,
                e.title AS title,
                e.venue AS venue,
                e.starts_at AS startsAt,
                e.ends_at AS endsAt,
                e.capacity AS capacity,
                e.status AS status,
                COALESCE(COUNT(r.id) FILTER (WHERE r.status = 'CONFIRMED'), 0) AS confirmedCount,
                COALESCE(COUNT(r.id) FILTER (WHERE r.status = 'CHECKED_IN'), 0) AS checkedInCount,
                COALESCE(COUNT(r.id) FILTER (WHERE r.status = 'WAITLISTED'), 0) AS waitlistCount,
                COALESCE(COUNT(r.id) FILTER (WHERE r.status = 'CANCELLED'), 0) AS cancelledCount
            FROM qrtesy.events e
            LEFT JOIN qrtesy.registrations r ON r.event_id = e.id
            GROUP BY e.id, e.title, e.venue, e.starts_at, e.ends_at, e.capacity, e.status
            ORDER BY e.starts_at DESC
            """, nativeQuery = true)
    List<DashboardEventProjection> findAllDashboardSummaries();

    @Query(value = """
            SELECT
                e.id AS id,
                e.title AS title,
                e.description AS description,
                e.venue AS venue,
                e.starts_at AS startsAt,
                e.ends_at AS endsAt,
                e.capacity AS capacity,
                e.status AS status,
                COALESCE(COUNT(r.id), 0) AS occupiedCount
            FROM qrtesy.events e
            LEFT JOIN qrtesy.registrations r
                ON r.event_id = e.id
               AND r.status IN ('CONFIRMED', 'CHECKED_IN')
            GROUP BY e.id, e.title, e.description, e.venue, e.starts_at, e.ends_at, e.capacity, e.status
            ORDER BY e.starts_at DESC
            """, nativeQuery = true)
    List<EventAvailabilityProjection> findAllWithAvailability();

    @Query(value = """
            SELECT
                e.id AS id,
                e.title AS title,
                e.description AS description,
                e.venue AS venue,
                e.starts_at AS startsAt,
                e.ends_at AS endsAt,
                e.capacity AS capacity,
                e.status AS status,
                COALESCE(COUNT(r.id), 0) AS occupiedCount
            FROM qrtesy.events e
            LEFT JOIN qrtesy.registrations r
                ON r.event_id = e.id
               AND r.status IN ('CONFIRMED', 'CHECKED_IN')
            WHERE e.status = 'PUBLISHED'
            GROUP BY e.id, e.title, e.description, e.venue, e.starts_at, e.ends_at, e.capacity, e.status
            ORDER BY e.starts_at ASC
            """, nativeQuery = true)
    List<EventAvailabilityProjection> findAllPublishedWithAvailability();

    @Query(value = """
            SELECT
                e.id AS id,
                e.title AS title,
                e.description AS description,
                e.venue AS venue,
                e.starts_at AS startsAt,
                e.ends_at AS endsAt,
                e.capacity AS capacity,
                e.status AS status,
                COALESCE(COUNT(r.id), 0) AS occupiedCount
            FROM qrtesy.events e
            LEFT JOIN qrtesy.registrations r
                ON r.event_id = e.id
               AND r.status IN ('CONFIRMED', 'CHECKED_IN')
            WHERE e.id = :eventId
              AND e.status = 'PUBLISHED'
            GROUP BY e.id, e.title, e.description, e.venue, e.starts_at, e.ends_at, e.capacity, e.status
            """, nativeQuery = true)
    Optional<EventAvailabilityProjection> findPublishedByIdWithAvailability(@Param("eventId") UUID eventId);

    @Query(
            value = """
                    SELECT
                        e.id AS id,
                        e.title AS title,
                        e.description AS description,
                        e.venue AS venue,
                        e.starts_at AS startsAt,
                        e.ends_at AS endsAt,
                        e.capacity AS capacity,
                        e.status AS status,
                        COALESCE(COUNT(r.id), 0) AS occupiedCount
                    FROM qrtesy.events e
                    LEFT JOIN qrtesy.registrations r
                        ON r.event_id = e.id
                       AND r.status IN ('CONFIRMED', 'CHECKED_IN')
                    GROUP BY e.id, e.title, e.description, e.venue, e.starts_at, e.ends_at, e.capacity, e.status
                    ORDER BY e.starts_at DESC, e.id DESC
                    """,
            countQuery = "SELECT COUNT(*) FROM qrtesy.events",
            nativeQuery = true
    )
    Page<EventAvailabilityProjection> findPageWithAvailability(Pageable pageable);

    @Query("""
        SELECT new com.qrtesy.modules.events.features.options.EventPickerOptionResponse(
            e.id,
            e.title,
            e.venue,
            e.startsAt,
            e.endsAt,
            e.status
        )
        FROM EventEntity e
        ORDER BY e.startsAt DESC
        """)
    List<EventPickerOptionResponse> findAllPickerOptions();

    @Query("""
        SELECT new com.qrtesy.modules.events.features.options.EventPickerOptionResponse(
            e.id,
            e.title,
            e.venue,
            e.startsAt,
            e.endsAt,
            e.status
        )
        FROM EventEntity e
        WHERE e.status = :status
          AND e.endsAt >= CURRENT_TIMESTAMP
        ORDER BY e.startsAt ASC
        """)
    List<EventPickerOptionResponse> findPublishedActivePickerOptions(
            @Param("status") EventStatus status
    );

    @Query(
            value = """
                    SELECT
                        e.id AS id,
                        e.title AS title,
                        e.description AS description,
                        e.venue AS venue,
                        e.starts_at AS startsAt,
                        e.ends_at AS endsAt,
                        e.capacity AS capacity,
                        e.status AS status,
                        COALESCE(COUNT(r.id), 0) AS occupiedCount
                    FROM qrtesy.events e
                    LEFT JOIN qrtesy.registrations r
                        ON r.event_id = e.id
                       AND r.status IN ('CONFIRMED', 'CHECKED_IN')
                    WHERE LOWER(e.title) LIKE :searchPattern ESCAPE '\\'
                       OR LOWER(e.venue) LIKE :searchPattern ESCAPE '\\'
                    GROUP BY e.id, e.title, e.description, e.venue, e.starts_at, e.ends_at, e.capacity, e.status
                    ORDER BY e.starts_at DESC, e.id DESC
                    """,
            countQuery = """
                    SELECT COUNT(*)
                    FROM qrtesy.events e
                    WHERE LOWER(e.title) LIKE :searchPattern ESCAPE '\\'
                       OR LOWER(e.venue) LIKE :searchPattern ESCAPE '\\'
                    """,
            nativeQuery = true
    )
    Page<EventAvailabilityProjection> searchPageWithAvailability(
            @Param("searchPattern") String searchPattern,
            Pageable pageable
    );
}