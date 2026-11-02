package com.twelveaxes;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.twelveaxes.model.Ideology;
import com.twelveaxes.service.QuizDataService;
import java.io.InputStream;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;

// A categoria decide a cor do resultado e do card de compartilhamento
// (frontend/src/utils/ideologyColors.ts): grafia fora da lista cai no cinza do centro.
// A base PT (data/ideologies.json) guarda a categoria em portugues; o overlay FR usa rotulos em frances.
@SpringBootTest
class IdeologyCategoryTest {
    private static final Map<String, String> PT_TO_KEY = Map.of(
            "Esquerda Radical", "Gauche radicale",
            "Esquerda", "Gauche",
            "Centro", "Centre",
            "Direita", "Droite",
            "Extrema Direita", "Extrême droite",
            "Terceira Posição", "Troisième position",
            "Libertário", "Libertarien",
            "Anarquismo", "Anarchiste");

    @Autowired
    private QuizDataService dataService;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void everyBaseCategoryIsOneOfTheEight() throws Exception {
        assertThat(baseIdeologies()).allSatisfy(ideology -> assertThat(PT_TO_KEY)
                .as("Categoria de %s fora da lista: %s", ideology.id(), ideology.category())
                .containsKey(ideology.category()));
    }

    @Test
    void everyFrenchCategoryIsTheDirectEquivalentOfTheBaseOne() throws Exception {
        Map<String, Ideology> french = dataService.getIdeologies("fr").stream()
                .collect(Collectors.toMap(Ideology::id, Function.identity()));

        assertThat(baseIdeologies()).allSatisfy(ideology -> assertThat(french.get(ideology.id()).category())
                .as("Categoria FR de %s", ideology.id())
                .isEqualTo(PT_TO_KEY.get(ideology.category())));
    }

    private List<Ideology> baseIdeologies() throws Exception {
        try (InputStream input = new ClassPathResource("data/ideologies.json").getInputStream()) {
            return objectMapper.readValue(input, new TypeReference<>() {});
        }
    }
}
