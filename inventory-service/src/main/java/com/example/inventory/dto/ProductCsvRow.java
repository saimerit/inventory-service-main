package com.example.inventory.dto;

import com.opencsv.bean.CsvBindByName;
import lombok.Getter;
import lombok.Setter;

/**
 * Maps CSV columns to fields via header name (order-independent).
 * Expected header row:
 * sku,name,description,price,quantity
 */
@Getter
@Setter
public class ProductCsvRow {

    @CsvBindByName(column = "sku", required = true)
    private String sku;

    @CsvBindByName(column = "name", required = true)
    private String name;

    @CsvBindByName(column = "description")
    private String description;

    @CsvBindByName(column = "price", required = true)
    private String price;

    @CsvBindByName(column = "quantity", required = true)
    private String quantity;
}
