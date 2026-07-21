package com.example.inventory.service;

import com.example.inventory.dto.ProductCsvRow;
import com.example.inventory.dto.SeedResult;
import com.example.inventory.dto.UserCsvRow;
import com.example.inventory.entity.Product;
import com.example.inventory.entity.User;
import com.example.inventory.repository.ProductRepository;
import com.example.inventory.repository.UserRepository;
import com.opencsv.bean.CsvToBean;
import com.opencsv.bean.CsvToBeanBuilder;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.Reader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class DataSeederService {

    private static final int BATCH_SIZE = 500;

    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    /**
     * Parses a CSV of products (header: sku,name,description,price,quantity)
     * and bulk-inserts them. Rows with a SKU that already exists are skipped
     * rather than failing the whole batch. Rows that fail to parse/validate
     * are recorded in the result's error list and skipped.
     */
    @Transactional
    public SeedResult seedProducts(MultipartFile file) {
        List<String> errors = new ArrayList<>();
        List<ProductCsvRow> rows;

        try (Reader reader = new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8)) {
            CsvToBean<ProductCsvRow> csvToBean = new CsvToBeanBuilder<ProductCsvRow>(reader)
                    .withType(ProductCsvRow.class)
                    .withIgnoreLeadingWhiteSpace(true)
                    .withIgnoreEmptyLine(true)
                    .build();
            rows = csvToBean.parse();
        } catch (IOException e) {
            throw new RuntimeException("Failed to read uploaded CSV file", e);
        }

        int inserted = 0;
        int skipped = 0;
        List<Product> batch = new ArrayList<>(BATCH_SIZE);

        for (int i = 0; i < rows.size(); i++) {
            ProductCsvRow row = rows.get(i);
            int csvLine = i + 2; // +1 for 0-index, +1 for header row

            try {
                if (row.getSku() == null || row.getSku().isBlank()) {
                    errors.add("Line " + csvLine + ": missing SKU, skipped");
                    skipped++;
                    continue;
                }
                if (productRepository.existsBySku(row.getSku())) {
                    errors.add("Line " + csvLine + ": SKU '" + row.getSku() + "' already exists, skipped");
                    skipped++;
                    continue;
                }

                Product product = Product.builder()
                        .sku(row.getSku().trim())
                        .name(row.getName())
                        .description(row.getDescription())
                        .price(new BigDecimal(row.getPrice().trim()))
                        .quantity(Integer.parseInt(row.getQuantity().trim()))
                        .build();

                batch.add(product);

                if (batch.size() >= BATCH_SIZE) {
                    productRepository.saveAll(batch);
                    inserted += batch.size();
                    batch.clear();
                }
            } catch (NumberFormatException e) {
                errors.add("Line " + csvLine + ": invalid numeric value (price/quantity), skipped");
                skipped++;
            } catch (Exception e) {
                errors.add("Line " + csvLine + ": " + e.getMessage());
                skipped++;
            }
        }

        if (!batch.isEmpty()) {
            productRepository.saveAll(batch);
            inserted += batch.size();
        }

        log.info("Product seeding complete: read={}, inserted={}, skipped={}",
                rows.size(), inserted, skipped);

        return new SeedResult(rows.size(), inserted, skipped, errors);
    }

    /**
     * Parses a CSV of mock users (header: username,email,role) and
     * bulk-inserts them, skipping rows with duplicate emails.
     */
    @Transactional
    public SeedResult seedUsers(MultipartFile file) {
        List<String> errors = new ArrayList<>();
        List<UserCsvRow> rows;

        try (Reader reader = new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8)) {
            CsvToBean<UserCsvRow> csvToBean = new CsvToBeanBuilder<UserCsvRow>(reader)
                    .withType(UserCsvRow.class)
                    .withIgnoreLeadingWhiteSpace(true)
                    .withIgnoreEmptyLine(true)
                    .build();
            rows = csvToBean.parse();
        } catch (IOException e) {
            throw new RuntimeException("Failed to read uploaded CSV file", e);
        }

        int inserted = 0;
        int skipped = 0;
        List<User> batch = new ArrayList<>(BATCH_SIZE);

        for (int i = 0; i < rows.size(); i++) {
            UserCsvRow row = rows.get(i);
            int csvLine = i + 2;

            try {
                if (row.getEmail() == null || row.getEmail().isBlank()) {
                    errors.add("Line " + csvLine + ": missing email, skipped");
                    skipped++;
                    continue;
                }
                if (userRepository.existsByEmail(row.getEmail())) {
                    errors.add("Line " + csvLine + ": email '" + row.getEmail() + "' already exists, skipped");
                    skipped++;
                    continue;
                }

                User user = User.builder()
                        .username(row.getUsername())
                        .email(row.getEmail().trim())
                        .role(row.getRole() == null || row.getRole().isBlank() ? "USER" : row.getRole().trim())
                        .build();

                batch.add(user);

                if (batch.size() >= BATCH_SIZE) {
                    userRepository.saveAll(batch);
                    inserted += batch.size();
                    batch.clear();
                }
            } catch (Exception e) {
                errors.add("Line " + csvLine + ": " + e.getMessage());
                skipped++;
            }
        }

        if (!batch.isEmpty()) {
            userRepository.saveAll(batch);
            inserted += batch.size();
        }

        log.info("User seeding complete: read={}, inserted={}, skipped={}",
                rows.size(), inserted, skipped);

        return new SeedResult(rows.size(), inserted, skipped, errors);
    }
}
