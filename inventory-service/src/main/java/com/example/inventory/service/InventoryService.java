package com.example.inventory.service;

import com.example.inventory.entity.Product;
import com.example.inventory.exception.InsufficientStockException;
import com.example.inventory.exception.ProductNotFoundException;
import com.example.inventory.repository.ProductRepository;
import jakarta.persistence.LockTimeoutException;
import jakarta.persistence.PessimisticLockException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class InventoryService {

    private final ProductRepository productRepository;

    /**
     * Reserves (decrements) stock for a given SKU using a pessimistic
     * write lock ("SELECT ... FOR UPDATE") on the product row.
     *
     * Why pessimistic instead of optimistic here:
     * Inventory reservation is a classic high-contention hot-row scenario
     * (flash sales, checkout races on the same SKU). Optimistic locking
     * would cause many transactions to fail-and-retry under contention;
     * pessimistic locking instead makes concurrent callers queue up on the
     * row and each one sees a guaranteed-fresh quantity, so there is no
     * lost-update / oversell risk and no retry storm.
     *
     * Propagation.REQUIRES_NEW ensures this operation commits (and releases
     * its lock) independently of whatever broader transaction the caller
     * might already be in, keeping the lock hold time as short as possible.
     *
     * @param sku      the product SKU to reserve stock for
     * @param quantity the number of units to reserve, must be > 0
     * @return the updated Product after the reservation
     * @throws ProductNotFoundException    if no product exists for the SKU
     * @throws InsufficientStockException  if available quantity < requested
     * @throws IllegalArgumentException    if quantity <= 0
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Product reserveStock(String sku, int quantity) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Reservation quantity must be positive");
        }

        log.debug("Attempting to acquire pessimistic lock for SKU={}", sku);

        Product product;
        try {
            product = productRepository.findBySkuForUpdate(sku)
                    .orElseThrow(() -> new ProductNotFoundException(sku));
        } catch (PessimisticLockException | LockTimeoutException e) {
            // Row was locked by another transaction and we hit the lock
            // timeout configured via hibernate.javax.persistence.lock.timeout
            log.warn("Could not acquire lock for SKU={} within timeout", sku);
            throw e;
        }

        if (product.getQuantity() < quantity) {
            throw new InsufficientStockException(sku, quantity, product.getQuantity());
        }

        product.setQuantity(product.getQuantity() - quantity);

        // save() is technically redundant inside a managed transaction
        // (dirty checking would flush it anyway), but it's kept explicit
        // for readability and to force an immediate flush point.
        Product saved = productRepository.save(product);

        log.info("Reserved {} unit(s) of SKU={}. Remaining stock={}",
                quantity, sku, saved.getQuantity());

        return saved;
    }

    /**
     * Releases previously reserved stock back to inventory (e.g. on order
     * cancellation). Uses the same locking strategy as reserveStock to stay
     * consistent under concurrent modification.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public Product releaseStock(String sku, int quantity) {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Release quantity must be positive");
        }

        Product product = productRepository.findBySkuForUpdate(sku)
                .orElseThrow(() -> new ProductNotFoundException(sku));

        product.setQuantity(product.getQuantity() + quantity);
        Product saved = productRepository.save(product);

        log.info("Released {} unit(s) back to SKU={}. New stock={}",
                quantity, sku, saved.getQuantity());

        return saved;
    }

    @Transactional(readOnly = true)
    public Product getBySku(String sku) {
        return productRepository.findBySku(sku)
                .orElseThrow(() -> new ProductNotFoundException(sku));
    }
}
