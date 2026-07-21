package com.example.inventory.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;

import java.util.List;

@Getter
@AllArgsConstructor
public class SeedResult {
    private int rowsRead;
    private int rowsInserted;
    private int rowsSkipped;
    private List<String> errors;
}
