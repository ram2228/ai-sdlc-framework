package com.permiesintelli.sample;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class GateApiIntegrationTest {
  @Container @ServiceConnection
  static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:17-alpine");

  @Autowired MockMvc mvc;

  @Test
  void listsTheFourGatesInOrderFromARealDatabase() throws Exception {
    mvc.perform(get("/api/gates"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.length()").value(4))
        .andExpect(jsonPath("$[0].name").value("Scope"))
        .andExpect(jsonPath("$[3].name").value("Production"));
  }

  @Test
  void returnsOneGateByItsPosition() throws Exception {
    mvc.perform(get("/api/gates/2"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.position").value(2))
        .andExpect(jsonPath("$.name").value("Architecture"))
        .andExpect(jsonPath("$.question").isNotEmpty());
  }

  @Test
  void answersNotFoundForAPositionThatDoesNotExist() throws Exception {
    mvc.perform(get("/api/gates/5")).andExpect(status().isNotFound());
  }

  @Test
  void answersBadRequestWhenThePositionIsNotAWholeNumber() throws Exception {
    mvc.perform(get("/api/gates/two")).andExpect(status().isBadRequest());
  }
}
