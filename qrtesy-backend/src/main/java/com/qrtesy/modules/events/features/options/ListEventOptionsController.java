package com.qrtesy.modules.events.features.options;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ListEventOptionsController {

    private final ListEventOptionsHandler listEventOptionsHandler;

    public ListEventOptionsController(ListEventOptionsHandler listEventOptionsHandler) {
        this.listEventOptionsHandler = listEventOptionsHandler;
    }

    @GetMapping("/api/staff/events/options")
    public List<EventPickerOptionResponse> getStaffEventOptions() {
        return listEventOptionsHandler.listAllStaffOptions();
    }

    @GetMapping("/api/events/options")
    public List<EventPickerOptionResponse> getPublicEventOptions() {
        return listEventOptionsHandler.listActivePublicOptions();
    }
}