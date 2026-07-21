package com.example.inventory.dto;

import com.opencsv.bean.CsvBindByName;
import lombok.Getter;
import lombok.Setter;

/**
 * Expected header row:
 * username,email,role
 */
@Getter
@Setter
public class UserCsvRow {

    @CsvBindByName(column = "username", required = true)
    private String username;

    @CsvBindByName(column = "email", required = true)
    private String email;

    @CsvBindByName(column = "role")
    private String role;
}
