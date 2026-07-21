package com.example.analytics.listener;

import com.example.analytics.event.BookingConfirmedEvent;
import com.example.analytics.event.RefundApprovedEvent;
import com.example.analytics.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class AnalyticsListener {

    private final AnalyticsService analyticsService;

    @KafkaListener(topics = "booking-confirmed", groupId = "analytics-group")
    public void handleBookingConfirmed(BookingConfirmedEvent event) {
        log.info("Analytics received BookingConfirmedEvent: {}", event);
        try {
            analyticsService.processBookingConfirmed(event);
        } catch (Exception e) {
            log.error("Failed to update analytics for booking ID: {}", event.getBookingId(), e);
        }
    }

    @KafkaListener(topics = "refund-approved", groupId = "analytics-group")
    public void handleRefundApproved(RefundApprovedEvent event) {
        log.info("Analytics received RefundApprovedEvent: {}", event);
        try {
            analyticsService.processRefundApproved(event);
        } catch (Exception e) {
            log.error("Failed to update analytics for refund ID: {}", event.getRefundId(), e);
        }
    }
}
