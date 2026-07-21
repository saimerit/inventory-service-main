package com.example.inventory.controller;

import com.example.inventory.dto.SeedResult;
import com.example.inventory.service.DataSeederService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * Test/dev-only endpoints for bulk-seeding the database from CSV files.
 * NOT intended for production use — should be disabled or secured behind
 * an admin-only profile/role before deploying anywhere beyond local/test.
 */
@RestController
@RequestMapping("/api/seed")
@RequiredArgsConstructor
public class DataSeederController {

    private final DataSeederService dataSeederService;

    /**
     * Bulk-inserts Product test data from an uploaded CSV.
     * Expected CSV header: sku,name,description,price,quantity
     *
     * Example:
     * curl -F "file=@products.csv" http://localhost:8081/api/seed/products
     */
    @PostMapping(value = "/products", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<SeedResult> seedProducts(@RequestParam("file") MultipartFile file) {
        validateFile(file);
        SeedResult result = dataSeederService.seedProducts(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    /**
     * Bulk-inserts mock User test data from an uploaded CSV.
     * Expected CSV header: username,email,role
     *
     * Example:
     * curl -F "file=@users.csv" http://localhost:8081/api/seed/users
     */
    @PostMapping(value = "/users", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<SeedResult> seedUsers(@RequestParam("file") MultipartFile file) {
        validateFile(file);
        SeedResult result = dataSeederService.seedUsers(file);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    private void validateFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Uploaded file is empty or missing");
        }
        String filename = file.getOriginalFilename();
        if (filename == null || !filename.toLowerCase().endsWith(".csv")) {
            throw new IllegalArgumentException("Only .csv files are supported");
        }
    }
}
