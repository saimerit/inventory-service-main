package com.example.refund.client;

import com.example.refund.dto.BookingResponseDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "booking-service", url = "${booking.service.url:http://localhost:8082}")
public interface BookingClient {

    @GetMapping("/api/bookings/{id}")
    BookingResponseDto getBookingById(@PathVariable("id") Long id);
}
