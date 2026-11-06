package com.twelveaxes.model;

import java.util.List;

/**
 * Resultado completo do quiz: a posicao do usuario nos 12 eixos e os recortes
 * de afinidade e de distancia em cada catalogo (ideologias, paises e
 * personalidades).
 *
 * Les champs pays/partis du niveau racine correspondent au périmètre <strong>Monde</strong>.
 * Le bloc {@code france} reprend la même structure pour le périmètre France.
 */
public record QuizResult(
        List<AxisResult> axes,
        IdeologyMatch topMatch,
        List<IdeologyMatch> matches,
        IdeologyMatch bottomIdeologyMatch,
        CountryMatch topCountryMatch,
        List<CountryMatch> topCountryMatches,
        CountryMatch topHistoricalCountryMatch,
        List<CountryDimensionMatch> countryDimensionMatches,
        List<CountryDimensionMatch> countryHistoricalDimensionMatches,
        List<CountryMatch> bottomCountryMatches,
        List<CountryMatch> bottomHistoricalCountryMatches,
        PersonalityMatch topPersonalityMatch,
        List<PersonalityMatch> personalityMatches,
        List<DimensionMatch> dimensionMatches,
        List<PersonalityMatch> bottomPersonalityMatches,
        AxisOutlier mostUnusualAxis,
        AxisOutlier mostCommonAxis,
        AxisTension axisTension,
        List<BookRecommendation> bookRecommendations,
        PartyMatch topPartyMatch,
        List<PartyMatch> topPartyMatches,
        PartyMatch topHistoricalPartyMatch,
        List<PartyMatch> topHistoricalPartyMatches,
        List<PartyDimensionMatch> partyDimensionMatches,
        List<PartyDimensionMatch> partyHistoricalDimensionMatches,
        List<PartyMatch> bottomPartyMatches,
        List<PartyMatch> bottomHistoricalPartyMatches,
        CatalogScopeMatches france,
        List<PoliticalValue> politicalValues
) {
}
