package com.example.booking.service;

import com.example.booking.client.InventoryClient;
import com.example.booking.dto.BookingRequest;
import com.example.booking.dto.ProductDto;
import com.example.booking.dto.ReservationRequest;
import com.example.booking.entity.Booking;
import com.example.booking.event.BookingConfirmedEvent;
import com.example.booking.exception.BookingException;
import com.example.booking.repository.BookingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class BookingService {

    private final BookingRepository bookingRepository;
    private final InventoryClient inventoryClient;
    private final KafkaTemplate<String, Object> kafkaTemplate;

    private static final String KAFKA_TOPIC = "booking-confirmed";

    @Transactional
    public Booking createBooking(BookingRequest request) {
        log.info("Received booking request for SKU: {}, Quantity: {}", request.getSku(), request.getQuantity());

        // 1. Reserve stock via OpenFeign call to Inventory Service
        ProductDto product;
        try {
            product = inventoryClient.reserveStock(request.getSku(), new ReservationRequest(request.getQuantity()));
        } catch (Exception ex) {
            log.error("Failed to reserve stock for SKU: {} due to exception: {}", request.getSku(), ex.getMessage());
            throw ex; // Let global exception handler map it
        }

        if (product == null) {
            log.error("Received null product response from inventory-service for SKU: {}", request.getSku());
            throw new BookingException("No inventory response received");
        }

        // 2. Save Booking to DB
        Booking booking = Booking.builder()
                .sku(request.getSku())
                .quantity(request.getQuantity())
                .bookingStatus("CONFIRMED")
                .build();

        booking = bookingRepository.save(booking);
        log.info("Saved booking with ID: {} and status: {}", booking.getId(), booking.getBookingStatus());

        // 3. Publish BookingConfirmedEvent to Kafka
        BookingConfirmedEvent event = BookingConfirmedEvent.builder()
                .bookingId(booking.getId())
                .sku(booking.getSku())
                .quantity(booking.getQuantity())
                .price(product.getPrice())
                .timestamp(booking.getCreatedAt())
                .build();

        try {
            kafkaTemplate.send(KAFKA_TOPIC, booking.getId().toString(), event);
            log.info("Published BookingConfirmedEvent to Kafka for booking ID: {}", booking.getId());
        } catch (Exception e) {
            log.error("Failed to publish event to Kafka for booking ID: {}", booking.getId(), e);
            // In a production app, you might want to use Transactional outbox or handle this failure.
            // For now we will allow it but log a warning/error.
            // Since it's saved in DB, the booking is technically confirmed.
        }

        return booking;
    }

    public Booking getBooking(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new BookingException("Booking not found with ID: " + id));
    }

    public List<Booking> getAllBookings() {
        return bookingRepository.findAll();
    }
}
