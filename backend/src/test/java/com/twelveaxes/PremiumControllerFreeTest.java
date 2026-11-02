package com.twelveaxes;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.twelveaxes.service.QuizDataService;
import com.twelveaxes.service.ScoringService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

/** Mode gratuit (fork France): le rapport s'ouvre sans token et sans paiements. */
@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = "app.premium.free=true")
class PremiumControllerFreeTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private QuizDataService dataService;

    @Autowired
    private ScoringService scoringService;

    private String body() throws Exception {
        String vector = scoringService.score(TestAnswers.mixed(dataService), "fr").stream()
                .map(axis -> String.valueOf(axis.leftPercent())).collect(java.util.stream.Collectors.joining(","));
        return objectMapper.writeValueAsString(java.util.Map.of("v", vector));
    }

    @Test
    void reportOpensWithoutTokenWhenFree() throws Exception {
        mockMvc.perform(post("/api/premium/report")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.axisAnalysis").isArray());
    }
}
