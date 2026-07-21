package com.example.analytics.service;

import com.example.analytics.entity.AnalyticsSnapshot;
import com.example.analytics.event.BookingConfirmedEvent;
import com.example.analytics.event.RefundApprovedEvent;
import com.example.analytics.repository.AnalyticsSnapshotRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class AnalyticsService {

    private final AnalyticsSnapshotRepository analyticsSnapshotRepository;

    @Transactional
    public void processBookingConfirmed(BookingConfirmedEvent event) {
        log.info("Processing booking confirmed event for analytics: bookingId={}", event.getBookingId());

        LocalDate date = LocalDate.ofInstant(event.getTimestamp(), ZoneId.systemDefault());
        BigDecimal revenue = event.getPrice().multiply(BigDecimal.valueOf(event.getQuantity()));

        AnalyticsSnapshot snapshot = getOrCreateSnapshot(date);
        snapshot.setTotalBookings(snapshot.getTotalBookings() + 1);
        snapshot.setTotalBookingRevenue(snapshot.getTotalBookingRevenue().add(revenue));

        analyticsSnapshotRepository.save(snapshot);
        log.info("Analytics snapshot updated for date={}: bookings={}, revenue={}", date, snapshot.getTotalBookings(), snapshot.getTotalBookingRevenue());
    }

    @Transactional
    public void processRefundApproved(RefundApprovedEvent event) {
        log.info("Processing refund approved event for analytics: refundId={}", event.getRefundId());

        LocalDate date = LocalDate.ofInstant(event.getTimestamp(), ZoneId.systemDefault());

        AnalyticsSnapshot snapshot = getOrCreateSnapshot(date);
        snapshot.setRefundCount(snapshot.getRefundCount() + 1);
        snapshot.setTotalRefundAmount(snapshot.getTotalRefundAmount().add(event.getAmount()));

        analyticsSnapshotRepository.save(snapshot);
        log.info("Analytics snapshot updated for date={}: refunds={}, refundAmount={}", date, snapshot.getRefundCount(), snapshot.getTotalRefundAmount());
    }

    private AnalyticsSnapshot getOrCreateSnapshot(LocalDate date) {
        // Try locking and retrieving existing row
        Optional<AnalyticsSnapshot> opt = analyticsSnapshotRepository.findByDateForUpdate(date);
        if (opt.isPresent()) {
            return opt.get();
        }

        // If not present, try inserting (handling concurrent race conditions)
        try {
            AnalyticsSnapshot newSnapshot = AnalyticsSnapshot.builder()
                    .date(date)
                    .totalBookings(0L)
                    .totalBookingRevenue(BigDecimal.ZERO)
                    .refundCount(0L)
                    .totalRefundAmount(BigDecimal.ZERO)
                    .build();
            return analyticsSnapshotRepository.saveAndFlush(newSnapshot);
        } catch (Exception ex) {
            log.debug("Conflict inserting snapshot for date={}, fetching existing row", date);
            return analyticsSnapshotRepository.findByDateForUpdate(date)
                    .orElseThrow(() -> new RuntimeException("Failed to acquire snapshot for date: " + date, ex));
        }
    }

    @Transactional(readOnly = true)
    public List<AnalyticsSnapshot> getDailyMetrics() {
        return analyticsSnapshotRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getMetricsSummary() {
        List<AnalyticsSnapshot> snapshots = analyticsSnapshotRepository.findAll();

        long totalBookings = 0;
        BigDecimal totalRevenue = BigDecimal.ZERO;
        long totalRefunds = 0;
        BigDecimal totalRefundAmount = BigDecimal.ZERO;

        for (AnalyticsSnapshot snapshot : snapshots) {
            totalBookings += snapshot.getTotalBookings();
            totalRevenue = totalRevenue.add(snapshot.getTotalBookingRevenue());
            totalRefunds += snapshot.getRefundCount();
            totalRefundAmount = totalRefundAmount.add(snapshot.getTotalRefundAmount());
        }

        BigDecimal netRevenue = totalRevenue.subtract(totalRefundAmount);

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalBookings", totalBookings);
        summary.put("grossRevenue", totalRevenue);
        summary.put("totalRefunds", totalRefunds);
        summary.put("refundAmount", totalRefundAmount);
        summary.put("netRevenue", netRevenue);

        return summary;
    }
}
