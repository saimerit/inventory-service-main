package com.example.inventory.controller;

import com.example.inventory.entity.Product;
import com.example.inventory.service.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    @GetMapping("/{sku}")
    public ResponseEntity<Product> getProduct(@PathVariable String sku) {
        return ResponseEntity.ok(inventoryService.getBySku(sku));
    }

    public record ReservationRequest(int quantity) {}

    @PostMapping("/{sku}/reserve")
    public ResponseEntity<Product> reserveStock(@PathVariable String sku,
                                                 @RequestBody ReservationRequest request) {
        Product updated = inventoryService.reserveStock(sku, request.quantity());
        return ResponseEntity.ok(updated);
    }

    @PostMapping("/{sku}/release")
    public ResponseEntity<Product> releaseStock(@PathVariable String sku,
                                                 @RequestBody ReservationRequest request) {
        Product updated = inventoryService.releaseStock(sku, request.quantity());
        return ResponseEntity.ok(updated);
    }
}
