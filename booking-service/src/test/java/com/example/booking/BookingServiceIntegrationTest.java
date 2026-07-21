package com.example.booking;

import com.example.booking.client.InventoryClient;
import com.example.booking.dto.BookingRequest;
import com.example.booking.dto.ProductDto;
import com.example.booking.dto.ReservationRequest;
import com.example.booking.entity.Booking;
import com.example.booking.event.BookingConfirmedEvent;
import com.example.booking.repository.BookingRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.apache.kafka.clients.consumer.Consumer;
import org.apache.kafka.clients.consumer.ConsumerConfig;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.apache.kafka.clients.consumer.ConsumerRecords;
import org.apache.kafka.clients.consumer.KafkaConsumer;
import org.apache.kafka.common.serialization.StringDeserializer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.kafka.support.serializer.JsonDeserializer;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.KafkaContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.math.BigDecimal;
import java.time.Duration;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@Testcontainers
public class BookingServiceIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine");

    @Container
    static KafkaContainer kafka = new KafkaContainer(DockerImageName.parse("confluentinc/cp-kafka:7.4.0"));

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.kafka.bootstrap-servers", kafka::getBootstrapServers);
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private InventoryClient inventoryClient;

    private Consumer<String, BookingConfirmedEvent> testConsumer;

    @BeforeEach
    void setUp() {
        // Set up manual Kafka Consumer to assert events published on the topic
        Map<String, Object> consumerProps = new HashMap<>();
        consumerProps.put(ConsumerConfig.BOOTSTRAP_SERVERS_CONFIG, kafka.getBootstrapServers());
        consumerProps.put(ConsumerConfig.GROUP_ID_CONFIG, "test-booking-group");
        consumerProps.put(ConsumerConfig.KEY_DESERIALIZER_CLASS_CONFIG, StringDeserializer.class);
        consumerProps.put(ConsumerConfig.VALUE_DESERIALIZER_CLASS_CONFIG, JsonDeserializer.class);
        consumerProps.put(ConsumerConfig.AUTO_OFFSET_RESET_CONFIG, "earliest");
        consumerProps.put(JsonDeserializer.TRUSTED_PACKAGES, "*");
        consumerProps.put(JsonDeserializer.VALUE_DEFAULT_TYPE, BookingConfirmedEvent.class.getName());

        testConsumer = new KafkaConsumer<>(consumerProps);
        testConsumer.subscribe(Collections.singletonList("booking-confirmed"));
    }

    @AfterEach
    void tearDown() {
        testConsumer.close();
        bookingRepository.deleteAll();
    }

    @Test
    void shouldCreateBookingAndPublishEventWhenInventoryReservationSucceeds() throws Exception {
        // Given
        String sku = "PROD_INTEGRATION_TEST";
        int quantity = 3;
        BigDecimal price = new BigDecimal("49.99");

        BookingRequest bookingRequest = new BookingRequest(sku, quantity);

        ProductDto mockedProductResponse = ProductDto.builder()
                .sku(sku)
                .name("Integration Test Product")
                .description("Test Description")
                .price(price)
                .quantity(97)
                .build();

        // Stubbing Feign Client response
        Mockito.when(inventoryClient.reserveStock(eq(sku), any(ReservationRequest.class)))
                .thenReturn(mockedProductResponse);

        // When
        mockMvc.perform(post("/api/bookings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookingRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.sku").value(sku))
                .andExpect(jsonPath("$.quantity").value(quantity))
                .andExpect(jsonPath("$.bookingStatus").value("CONFIRMED"));

        // Then verify database state
        List<Booking> bookings = bookingRepository.findAll();
        assertThat(bookings).hasSize(1);
        Booking savedBooking = bookings.get(0);
        assertThat(savedBooking.getSku()).isEqualTo(sku);
        assertThat(savedBooking.getQuantity()).isEqualTo(quantity);
        assertThat(savedBooking.getBookingStatus()).isEqualTo("CONFIRMED");

        // Then verify Kafka event was published
        ConsumerRecords<String, BookingConfirmedEvent> records = testConsumer.poll(Duration.ofSeconds(5));
        assertThat(records.count()).isEqualTo(1);
        
        ConsumerRecord<String, BookingConfirmedEvent> record = records.iterator().next();
        BookingConfirmedEvent event = record.value();
        
        assertThat(event.getBookingId()).isEqualTo(savedBooking.getId());
        assertThat(event.getSku()).isEqualTo(sku);
        assertThat(event.getQuantity()).isEqualTo(quantity);
        assertThat(event.getPrice()).isEqualByComparingTo(price);
        assertThat(event.getTimestamp()).isNotNull();
    }
}
