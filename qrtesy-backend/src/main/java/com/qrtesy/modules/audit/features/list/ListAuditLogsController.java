package com.qrtesy.modules.audit.features.list;

import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/staff/audit-logs")
public class ListAuditLogsController {

    private final ListAuditLogsHandler handler;

    public ListAuditLogsController(ListAuditLogsHandler handler) {
        this.handler = handler;
    }

    @GetMapping
    public AuditLogPageResponse listRecent(
            @RequestParam(required = false) UUID eventId,
            @RequestParam(required = false) String category,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size
    ) {
        return handler.handle(eventId, category, page, size);
    }
}