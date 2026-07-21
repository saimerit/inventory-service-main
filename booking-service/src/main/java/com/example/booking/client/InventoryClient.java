package com.example.booking.client;

import com.example.booking.dto.ProductDto;
import com.example.booking.dto.ReservationRequest;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "inventory-service", url = "${inventory.service.url:http://localhost:8081}")
public interface InventoryClient {

    @PostMapping("/api/inventory/{sku}/reserve")
    ProductDto reserveStock(@PathVariable("sku") String sku,
                            @RequestBody ReservationRequest request);

    @PostMapping("/api/inventory/{sku}/release")
    ProductDto releaseStock(@PathVariable("sku") String sku,
                            @RequestBody ReservationRequest request);
}
