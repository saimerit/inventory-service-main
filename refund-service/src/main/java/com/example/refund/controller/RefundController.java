package com.example.refund.controller;

import com.example.refund.dto.RefundRequest;
import com.example.refund.entity.Refund;
import com.example.refund.service.RefundService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/refunds")
@RequiredArgsConstructor
public class RefundController {

    private final RefundService refundService;

    // Customer endpoint
    @PostMapping
    public ResponseEntity<Refund> requestRefund(@Valid @RequestBody RefundRequest request) {
        Refund created = refundService.requestRefund(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    // Admin endpoints
    @PostMapping("/{id}/approve")
    public ResponseEntity<Refund> approveRefund(@PathVariable Long id) {
        Refund approved = refundService.approveRefund(id);
        return ResponseEntity.ok(approved);
    }

    @PostMapping("/{id}/reject")
    public ResponseEntity<Refund> rejectRefund(@PathVariable Long id) {
        Refund rejected = refundService.rejectRefund(id);
        return ResponseEntity.ok(rejected);
    }

    // General lookups
    @GetMapping("/{id}")
    public ResponseEntity<Refund> getRefund(@PathVariable Long id) {
        return ResponseEntity.ok(refundService.getRefund(id));
    }

    @GetMapping
    public ResponseEntity<List<Refund>> getAllRefunds() {
        return ResponseEntity.ok(refundService.getAllRefunds());
    }
}
