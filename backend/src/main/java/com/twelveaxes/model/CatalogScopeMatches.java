package com.twelveaxes.model;

import java.util.List;

/**
 * Recortes pays + partis + personnalités pour un périmètre (Monde ou France).
 */
public record CatalogScopeMatches(
        CountryMatch topCountryMatch,
        CountryMatch topHistoricalCountryMatch,
        List<CountryDimensionMatch> countryDimensionMatches,
        List<CountryDimensionMatch> countryHistoricalDimensionMatches,
        List<CountryMatch> bottomCountryMatches,
        List<CountryMatch> bottomHistoricalCountryMatches,
        PartyMatch topPartyMatch,
        List<PartyMatch> topPartyMatches,
        PartyMatch topHistoricalPartyMatch,
        List<PartyMatch> topHistoricalPartyMatches,
        List<PartyDimensionMatch> partyDimensionMatches,
        List<PartyDimensionMatch> partyHistoricalDimensionMatches,
        List<PartyMatch> bottomPartyMatches,
        List<PartyMatch> bottomHistoricalPartyMatches,
        PersonalityMatch topPersonalityMatch,
        List<PersonalityMatch> personalityMatches,
        List<DimensionMatch> dimensionMatches,
        List<PersonalityMatch> bottomPersonalityMatches,
        /** Classement présidentielle 2027 (périmètre France uniquement). */
        List<PersonalityMatch> election2027Matches
) {
}
