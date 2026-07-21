package com.example.invoice.service;

import com.example.invoice.entity.Invoice;
import com.example.invoice.event.BookingConfirmedEvent;
import com.example.invoice.repository.InvoiceRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class InvoiceService {

    private final InvoiceRepository invoiceRepository;

    @Transactional
    public Invoice createInvoiceFromEvent(BookingConfirmedEvent event) {
        log.info("Processing BookingConfirmedEvent for booking ID: {}", event.getBookingId());

        // Check if invoice already exists (Idempotence)
        Optional<Invoice> existingInvoice = invoiceRepository.findByBookingId(event.getBookingId());
        if (existingInvoice.isPresent()) {
            log.warn("Invoice already exists for booking ID: {}, skipping generation.", event.getBookingId());
            return existingInvoice.get();
        }

        // Calculate amount = quantity * price
        BigDecimal amount = event.getPrice().multiply(BigDecimal.valueOf(event.getQuantity()));

        Invoice invoice = Invoice.builder()
                .bookingId(event.getBookingId())
                .sku(event.getSku())
                .quantity(event.getQuantity())
                .amount(amount)
                .build();

        invoice = invoiceRepository.save(invoice);
        log.info("Created Invoice with ID: {}, amount: {} for booking ID: {}", invoice.getId(), amount, event.getBookingId());
        return invoice;
    }

    public Invoice getInvoice(Long id) {
        return invoiceRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found with ID: " + id));
    }

    public Invoice getInvoiceByBookingId(Long bookingId) {
        return invoiceRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found for booking ID: " + bookingId));
    }

    @Transactional
    public void refundInvoice(Long bookingId) {
        log.info("Refunding Invoice for booking ID: {}", bookingId);
        Invoice invoice = invoiceRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new IllegalArgumentException("Invoice not found for booking ID: " + bookingId));
        invoice.setStatus("REFUNDED");
        invoiceRepository.save(invoice);
        log.info("Invoice ID: {} marked as REFUNDED", invoice.getId());
    }

    public List<Invoice> getAllInvoices() {
        return invoiceRepository.findAll();
    }
}
