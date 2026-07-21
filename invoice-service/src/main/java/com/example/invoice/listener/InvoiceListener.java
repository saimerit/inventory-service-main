package com.example.invoice.listener;

import com.example.invoice.event.BookingConfirmedEvent;
import com.example.invoice.event.RefundApprovedEvent;
import com.example.invoice.service.InvoiceService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class InvoiceListener {

    private final InvoiceService invoiceService;

    @KafkaListener(topics = "booking-confirmed", groupId = "invoice-group")
    public void handleBookingConfirmed(BookingConfirmedEvent event) {
        log.info("Received BookingConfirmedEvent from Kafka: {}", event);
        try {
            invoiceService.createInvoiceFromEvent(event);
        } catch (Exception e) {
            log.error("Failed to process event for booking ID: {}", event.getBookingId(), e);
            // In a production system, failed messages would go to a Dead Letter Queue (DLQ).
        }
    }

    @KafkaListener(topics = "refund-approved", groupId = "invoice-group")
    public void handleRefundApproved(RefundApprovedEvent event) {
        log.info("Received RefundApprovedEvent from Kafka: {}", event);
        try {
            invoiceService.refundInvoice(event.getBookingId());
        } catch (Exception e) {
            log.error("Failed to process refund event for booking ID: {}", event.getBookingId(), e);
        }
    }
}
