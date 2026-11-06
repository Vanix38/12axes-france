package com.twelveaxes.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.twelveaxes.model.Country;
import com.twelveaxes.model.Party;
import com.twelveaxes.model.Personality;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Set;

/**
 * Périmètre du fork France: pays / régimes français, partis rattachés, personnalités françaises.
 * Onglet Monde = hors de ce périmètre ; onglet France = uniquement ce périmètre.
 */
public final class FranceCatalogScope {
    public static final Set<String> COUNTRY_IDS = Set.of(
            "franca",
            "reino-da-franca",
            "primeira-republica-francesa",
            "terceira-republica-francesa",
            "franca-de-vichy",
            "franca-de-gaulle",
            "imperio-napoleonico"
    );

    public static final Set<String> PERSONALITY_IDS = loadPersonalityIds();

    /** Candidats à la présidentielle 2027 (classement « Qui voter »). */
    public static final Set<String> ELECTION_2027_IDS = loadElection2027Ids();

    private FranceCatalogScope() {
    }

    public static boolean isFrenchCountryId(String countryId) {
        return countryId != null && COUNTRY_IDS.contains(countryId);
    }

    public static boolean isFrenchPersonalityId(String personalityId) {
        return personalityId != null && PERSONALITY_IDS.contains(personalityId);
    }

    public static boolean isInScope(Country country) {
        return country != null && isFrenchCountryId(country.id());
    }

    public static boolean isInScope(Party party) {
        return party != null && isFrenchCountryId(party.countryId());
    }

    public static boolean isInScope(Personality personality) {
        return personality != null && isFrenchPersonalityId(personality.id());
    }

    /** {@code franceOnly=true} → seulement français ; {@code false} → aucun français. */
    public static boolean matchesScope(boolean franceOnly, boolean isFrench) {
        return franceOnly == isFrench;
    }

    private static Set<String> loadPersonalityIds() {
        return loadIdSet("data/france-personality-ids.json");
    }

    private static Set<String> loadElection2027Ids() {
        return loadIdSet("data/france-2027-candidate-ids.json");
    }

    private static Set<String> loadIdSet(String resourcePath) {
        try (InputStream in = FranceCatalogScope.class.getClassLoader().getResourceAsStream(resourcePath)) {
            if (in == null) {
                throw new IllegalStateException("Missing classpath resource " + resourcePath);
            }
            List<String> ids = new ObjectMapper().readValue(in, new TypeReference<>() {});
            return Set.copyOf(ids);
        } catch (IOException e) {
            throw new ExceptionInInitializerError(e);
        }
    }
}
