package com.example.analytics.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "analytics_snapshots", indexes = {
        @Index(name = "idx_snapshot_date", columnList = "date", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnalyticsSnapshot {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private LocalDate date;

    @Column(name = "total_bookings", nullable = false)
    private Long totalBookings;

    @Column(name = "total_booking_revenue", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalBookingRevenue;

    @Column(name = "refund_count", nullable = false)
    private Long refundCount;

    @Column(name = "total_refund_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal totalRefundAmount;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    protected void onCreate() {
        this.updatedAt = Instant.now();
        if (this.totalBookings == null) this.totalBookings = 0L;
        if (this.totalBookingRevenue == null) this.totalBookingRevenue = BigDecimal.ZERO;
        if (this.refundCount == null) this.refundCount = 0L;
        if (this.totalRefundAmount == null) this.totalRefundAmount = BigDecimal.ZERO;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
