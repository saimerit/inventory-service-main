package com.example.refund.service;

import com.example.refund.client.BookingClient;
import com.example.refund.dto.BookingResponseDto;
import com.example.refund.dto.RefundRequest;
import com.example.refund.entity.Refund;
import com.example.refund.event.RefundApprovedEvent;
import com.example.refund.exception.RefundException;
import com.example.refund.repository.RefundRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class RefundService {

    private final RefundRepository refundRepository;
    private final BookingClient bookingClient;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    private static final String KAFKA_TOPIC = "refund-approved";

    @Transactional
    public Refund requestRefund(RefundRequest request) {
        log.info("Processing customer refund request for Booking ID: {}, Amount: {}", request.getBookingId(), request.getAmount());

        // 1. Fetch booking details to validate it exists
        BookingResponseDto booking;
        try {
            booking = bookingClient.getBookingById(request.getBookingId());
        } catch (Exception ex) {
            log.error("Failed to fetch booking details for Booking ID: {} due to error: {}", request.getBookingId(), ex.getMessage());
            throw new RefundException("Invalid booking reference: " + ex.getMessage());
        }

        if (booking == null) {
            throw new RefundException("Booking not found for ID: " + request.getBookingId());
        }

        // Optional check: Can only request refund for CONFIRMED bookings
        if (!"CONFIRMED".equalsIgnoreCase(booking.getBookingStatus())) {
            throw new RefundException("Refund can only be requested for CONFIRMED bookings. Current status: " + booking.getBookingStatus());
        }

        // 2. Persist Refund request as PENDING
        Refund refund = Refund.builder()
                .bookingId(request.getBookingId())
                .amount(request.getAmount())
                .reason(request.getReason())
                .status("PENDING")
                .build();

        return refundRepository.save(refund);
    }

    @Transactional
    public Refund approveRefund(Long id) {
        log.info("Approving refund with ID: {}", id);

        Refund refund = refundRepository.findById(id)
                .orElseThrow(() -> new RefundException("Refund not found with ID: " + id));

        if (!"PENDING".equalsIgnoreCase(refund.getStatus())) {
            throw new RefundException("Only PENDING refunds can be approved. Current status: " + refund.getStatus());
        }

        // Fetch booking details to populate SKU and quantity
        BookingResponseDto booking = bookingClient.getBookingById(refund.getBookingId());
        if (booking == null) {
            throw new RefundException("Associated booking not found for ID: " + refund.getBookingId());
        }

        // 1. Update status to APPROVED
        refund.setStatus("APPROVED");
        refund = refundRepository.save(refund);
        log.info("Refund status updated to APPROVED for ID: {}", id);

        // 2. Publish RefundApprovedEvent to Kafka
        RefundApprovedEvent event = RefundApprovedEvent.builder()
                .refundId(refund.getId())
                .bookingId(refund.getBookingId())
                .sku(booking.getSku())
                .quantity(booking.getQuantity())
                .amount(refund.getAmount())
                .timestamp(Instant.now())
                .build();

        try {
            kafkaTemplate.send(KAFKA_TOPIC, refund.getId().toString(), event);
            log.info("Published RefundApprovedEvent to Kafka for refund ID: {}", refund.getId());
        } catch (Exception ex) {
            log.error("Failed to publish RefundApprovedEvent to Kafka for refund ID: {}", refund.getId(), ex);
            // Non-blocking in this exercise, but should be handled via transaction outbox in production.
        }

        return refund;
    }

    @Transactional
    public Refund rejectRefund(Long id) {
        log.info("Rejecting refund with ID: {}", id);

        Refund refund = refundRepository.findById(id)
                .orElseThrow(() -> new RefundException("Refund not found with ID: " + id));

        if (!"PENDING".equalsIgnoreCase(refund.getStatus())) {
            throw new RefundException("Only PENDING refunds can be rejected. Current status: " + refund.getStatus());
        }

        refund.setStatus("REJECTED");
        return refundRepository.save(refund);
    }

    public Refund getRefund(Long id) {
        return refundRepository.findById(id)
                .orElseThrow(() -> new RefundException("Refund not found with ID: " + id));
    }

    public List<Refund> getAllRefunds() {
        return refundRepository.findAll();
    }
}
