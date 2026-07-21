package com.example.analytics.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RefundApprovedEvent {
    private Long refundId;
    private Long bookingId;
    private String sku;
    private Integer quantity;
    private BigDecimal amount;
    private Instant timestamp;
}
