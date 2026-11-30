package com.qrtesy.modules.events.features.options;

import com.qrtesy.modules.events.domain.EventRepository;
import com.qrtesy.modules.events.domain.EventStatus;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ListEventOptionsHandler {

    private final EventRepository eventRepository;

    public ListEventOptionsHandler(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    @Transactional(readOnly = true)
    public List<EventPickerOptionResponse> listAllStaffOptions() {
        return eventRepository.findAllPickerOptions();
    }

    @Transactional(readOnly = true)
    public List<EventPickerOptionResponse> listActivePublicOptions() {
        return eventRepository.findPublishedActivePickerOptions(EventStatus.PUBLISHED);
    }
}