package com.twelveaxes.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.twelveaxes.model.Party;
import java.util.List;
import org.junit.jupiter.api.Test;

class PartyLineageTest {

    @Test
    void lineageKeyFallsBackToId() {
        Party alone = party("les-ecologistes", null);
        assertThat(alone.lineageKey()).isEqualTo("les-ecologistes");
    }

    @Test
    void lineageKeyUsesLineageIdWhenPresent() {
        Party fn = party("front-national-marine", "rassemblement-national");
        assertThat(fn.lineageKey()).isEqualTo("rassemblement-national");
    }

    @Test
    void frenchEraClonesShareExpectedLineages() {
        assertThat(List.of(
                        party("rassemblement-national", "rassemblement-national"),
                        party("front-national-marine", "rassemblement-national"),
                        party("front-national-jean-marie", "rassemblement-national")
                ))
                .extracting(Party::lineageKey)
                .containsOnly("rassemblement-national");

        assertThat(List.of(
                        party("partido-socialista-franca", "partido-socialista-franca"),
                        party("partido-socialista-franca-hollande", "partido-socialista-franca"),
                        party("partido-socialista-franca-mitterrand", "partido-socialista-franca")
                ))
                .extracting(Party::lineageKey)
                .containsOnly("partido-socialista-franca");
    }

    private static Party party(String id, String lineageId) {
        return new Party(
                id,
                id,
                "Partido",
                "",
                "",
                null,
                null,
                null,
                "franca",
                "France",
                "",
                false,
                "",
                lineageId,
                List.of());
    }
}
