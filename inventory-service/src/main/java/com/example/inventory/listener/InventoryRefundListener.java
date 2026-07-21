package com.example.inventory.listener;

import com.example.inventory.event.RefundApprovedEvent;
import com.example.inventory.service.InventoryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class InventoryRefundListener {

    private final InventoryService inventoryService;

    @KafkaListener(topics = "refund-approved", groupId = "inventory-group")
    public void handleRefundApproved(RefundApprovedEvent event) {
        log.info("Received RefundApprovedEvent from Kafka: {}", event);
        try {
            inventoryService.releaseStock(event.getSku(), event.getQuantity());
            log.info("Successfully replenished stock for SKU: {} by quantity: {}", event.getSku(), event.getQuantity());
        } catch (Exception e) {
            log.error("Failed to replenish stock for SKU: {} after refund ID: {}", event.getSku(), event.getRefundId(), e);
        }
    }
}
