package com.twelveaxes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.twelveaxes.model.AnswerValue;
import com.twelveaxes.model.QuestionHelp;
import com.twelveaxes.model.QuizPayload;
import com.twelveaxes.model.QuizResult;
import com.twelveaxes.model.ResultRequest;
import com.twelveaxes.model.SubmittedAnswer;
import com.twelveaxes.service.QuizDataService;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

// Produto so em frances: qualquer `lang` (ausente, "fr", "en", "pt", "de") serve o catalogo FR.
@SpringBootTest
@AutoConfigureMockMvc
class QuizLocalizationTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private QuizDataService dataService;

    @Test
    void quizDefaultsToFrenchAxesQuestionsAndOptions() throws Exception {
        String body = mockMvc.perform(get("/api/quiz"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        QuizPayload quiz = objectMapper.readValue(body, QuizPayload.class);

        assertThat(quiz.description()).contains("axes politiques");
        assertThat(quiz.axes()).anySatisfy(axis -> assertThat(axis.label()).isEqualTo("Structure"));
        assertThat(quiz.axes()).anySatisfy(axis -> {
            assertThat(axis.id()).isEqualTo("estrutura");
            assertThat(axis.leftPole()).isEqualTo("Décentralisé");
        });
        assertThat(quiz.answerOptions()).anySatisfy(option -> assertThat(option.label()).isEqualTo("Tout à fait d'accord"));
        assertThat(quiz.questions()).noneMatch(question -> question.text().contains("Brasil"));
        assertThat(quiz.questions()).noneMatch(question -> question.text().contains("STF"));
    }

    @Test
    void everyQuestionAndEntityIsServedInFrench() {
        assertThat(dataService.getQuestionsForLang("fr")).hasSize(260);
        assertThat(dataService.getQuestionsForLang("fr"))
                .noneMatch(question -> question.text() == null || question.text().isBlank());
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "estrutura_01".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).containsAnyOf("État", "gouvernement", "collectivités"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "poder_09".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("contrôles d'identité"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "moral_05".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("Parcoursup"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "economia_03".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("EDF"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "religiao_07".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("crèches"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "intervencao_01".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("France"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "imigracao_12".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("communauté"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "representacao_05".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("Conseil constitutionnel"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "representacao_12".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("française"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .noneMatch(question -> question.text().contains("quotas fondés sur la race"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> question.id().startsWith("representacao_"))
                .noneMatch(question -> question.text().toLowerCase().contains("mon pays"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> question.id().startsWith("diplomacia_") || question.id().startsWith("comercio_"))
                .noneMatch(question -> question.text().toLowerCase().contains("mon pays"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "diplomacia_07".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("dissuasion"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> "comercio_11".equals(question.id()))
                .singleElement()
                .satisfies(question -> assertThat(question.text()).contains("agricole française"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> question.help() != null)
                .allSatisfy(question -> assertThat(helpText(question.help())).doesNotContain("États-Unis"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .filteredOn(question -> question.id().startsWith("diplomacia_")
                        || question.id().startsWith("controle_")
                        || question.id().startsWith("comercio_")
                        || question.id().startsWith("tecnologia_")
                        || question.id().startsWith("representacao_"))
                .filteredOn(question -> question.help() != null)
                .allSatisfy(question -> assertThat(helpText(question.help())).doesNotContain("États-Unis"));
        assertThat(dataService.getQuestionsForLang("fr"))
                .noneMatch(question -> question.text().contains("Brasil") || question.text().contains(" deveria "));
        assertThat(dataService.getCountries("fr"))
                .anySatisfy(country -> assertThat(country.name()).isEqualTo("Brésil"));
        assertThat(dataService.getIdeologies("fr")).isNotEmpty();
        assertThat(dataService.getPersonalities("fr")).isNotEmpty();
    }

    @Test
    void resultsReturnFrenchAxesIntensitiesAndMatches() throws Exception {
        QuizPayload quiz = objectMapper.readValue(
                mockMvc.perform(get("/api/quiz"))
                        .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8),
                QuizPayload.class);

        List<SubmittedAnswer> answers = quiz.questions().stream()
                .collect(java.util.stream.Collectors.groupingBy(q -> q.axisId()))
                .values().stream()
                .flatMap(group -> group.stream().limit(3))
                .map(question -> new SubmittedAnswer(question.id(), AnswerValue.NEUTRAL))
                .toList();

        String body = mockMvc.perform(post("/api/results")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ResultRequest(answers, "short"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        QuizResult result = objectMapper.readValue(body, QuizResult.class);

        assertThat(result.axes()).anySatisfy(axis -> assertThat(axis.label()).isEqualTo("Structure"));
        assertThat(result.axes()).allSatisfy(axis -> assertThat(axis.intensity())
                .isIn("Équilibré", "Incliné", "Fort", "Très fort"));
        assertThat(result.topMatch().longDescription()).contains("La compatibilité indique");
    }

    @Test
    void unknownOrLegacyLangFallsBackToFrench() throws Exception {
        for (String lang : List.of("de", "en", "pt")) {
            mockMvc.perform(get("/api/quiz").param("lang", lang))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.description").value(org.hamcrest.Matchers.containsString("axes politiques")));
        }
    }

    @Test
    void quizInFrenchReturnsTranslatedQuestionsAndOptions() throws Exception {
        String body = mockMvc.perform(get("/api/quiz").param("lang", "fr"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        QuizPayload quiz = objectMapper.readValue(body, QuizPayload.class);

        assertThat(quiz.description()).contains("axes politiques");
        assertThat(quiz.axes()).anySatisfy(axis -> assertThat(axis.label()).isEqualTo("Structure"));
        assertThat(quiz.answerOptions()).anySatisfy(option -> assertThat(option.label()).isEqualTo("Tout à fait d'accord"));
    }

    private static String helpText(QuestionHelp help) {
        return Stream.of(help.agree(), help.disagree(), help.note(), help.agreeExample(), help.disagreeExample())
                .filter(Objects::nonNull)
                .reduce("", String::concat);
    }
}
