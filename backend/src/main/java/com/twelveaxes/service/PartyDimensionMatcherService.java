package com.twelveaxes.service;

import com.twelveaxes.model.AxisResult;
import com.twelveaxes.model.Party;
import com.twelveaxes.model.PartyDimensionMatch;
import com.twelveaxes.model.PartyMatch;
import com.twelveaxes.model.PartyProfile;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Service;

/**
 * Partidos, movimentos e organizações mais compatíveis em cada dimensão do perfil
 * (política, social e econômica).
 */
@Service
public class PartyDimensionMatcherService {
    private final QuizDataService dataService;
    private final ProfileMatchScorer profileMatchScorer;

    public PartyDimensionMatcherService(QuizDataService dataService, ProfileMatchScorer profileMatchScorer) {
        this.dataService = dataService;
        this.profileMatchScorer = profileMatchScorer;
    }

    public List<PartyDimensionMatch> findAll(
            List<AxisResult> axisResults,
            String lang,
            List<String> excludeIds) {
        return findAll(axisResults, lang, excludeIds, null);
    }

    public List<PartyDimensionMatch> findAll(
            List<AxisResult> axisResults,
            String lang,
            List<String> excludeIds,
            String religion) {
        return findAll(axisResults, lang, excludeIds, religion, null, false);
    }

    /**
     * @param historical {@code true} = partis historiques, {@code false} = actifs, {@code null} = les deux
     * @param franceOnly restreint aux partis rattachés à la France
     */
    public List<PartyDimensionMatch> findAll(
            List<AxisResult> axisResults,
            String lang,
            List<String> excludeIds,
            String religion,
            Boolean historical) {
        return findAll(axisResults, lang, excludeIds, religion, historical, false);
    }

    public List<PartyDimensionMatch> findAll(
            List<AxisResult> axisResults,
            String lang,
            List<String> excludeIds,
            String religion,
            Boolean historical,
            boolean franceOnly) {
        Set<String> excludedIds = new LinkedHashSet<>(excludeIds);
        List<PartyDimensionMatch> matches = new ArrayList<>();

        addIfPresent(matches, excludedIds, DimensionMatcherService.POLITICAL,
                DimensionMatcherService.POLITICAL_AXES, axisResults, lang, religion, historical, franceOnly);
        addIfPresent(matches, excludedIds, DimensionMatcherService.SOCIAL,
                DimensionMatcherService.SOCIAL_AXES, axisResults, lang, religion, historical, franceOnly);
        addIfPresent(matches, excludedIds, DimensionMatcherService.ECONOMIC,
                DimensionMatcherService.ECONOMIC_AXES, axisResults, lang, religion, historical, franceOnly);

        return List.copyOf(matches);
    }

    private void addIfPresent(
            List<PartyDimensionMatch> matches,
            Set<String> excludedIds,
            String dimension,
            List<String> axisIds,
            List<AxisResult> axisResults,
            String lang,
            String religion,
            Boolean historical,
            boolean franceOnly) {
        PartyMatch match = findBestFor(axisIds, axisResults, lang, religion, excludedIds, historical, franceOnly);
        if (match != null) {
            matches.add(new PartyDimensionMatch(dimension, match));
            excludedIds.add(match.partyId());
        }
    }

    private PartyMatch findBestFor(
            List<String> axisIds,
            List<AxisResult> axisResults,
            String lang,
            String religion,
            Set<String> excludedIds,
            Boolean historical,
            boolean franceOnly) {
        Map<String, Double> userVector = profileMatchScorer.userVectorFor(axisResults);
        List<Party> allInScope = dataService.getParties(QuizDataService.normalizeLang(lang)).stream()
                .filter(party -> FranceCatalogScope.matchesScope(franceOnly, FranceCatalogScope.isInScope(party)))
                .filter(party -> historical == null || party.historical() == historical)
                .filter(party -> ReligionFilter.allows(party.religions(), religion))
                .toList();
        Set<String> excludedLineages = allInScope.stream()
                .filter(party -> excludedIds.contains(party.id()))
                .map(Party::lineageKey)
                .collect(java.util.stream.Collectors.toCollection(LinkedHashSet::new));
        List<Party> parties = allInScope.stream()
                .filter(party -> !excludedIds.contains(party.id()))
                .filter(party -> !excludedLineages.contains(party.lineageKey()))
                .toList();
        if (parties.isEmpty()) {
            return null;
        }

        Comparator<Scored> byScore = Comparator.comparingDouble(Scored::score).reversed();
        Comparator<Scored> byHistorical = Comparator.comparing(scored -> scored.party().historical());
        Comparator<Scored> byName = Comparator.comparing(scored -> scored.party().name());
        List<Scored> scored = parties.stream()
                .map(party -> new Scored(
                        party,
                        profileMatchScorer.compatibility(userVector, targetVectorFor(party), axisIds)))
                .sorted(byScore.thenComparing(byHistorical).thenComparing(byName))
                .toList();

        // Une lignée max par dimension (évite RN puis FN Marine sur deux axes).
        Set<String> seenLineages = new LinkedHashSet<>();
        List<Scored> deduped = new ArrayList<>();
        for (Scored candidate : scored) {
            if (seenLineages.add(candidate.party().lineageKey())) {
                deduped.add(candidate);
            }
        }

        List<Double> allScores = deduped.stream().map(Scored::score).toList();
        Scored best = deduped.getFirst();
        return toMatch(best, profileMatchScorer.percentile(best.score(), allScores));
    }

    private PartyMatch toMatch(Scored scored, double percentile) {
        Party party = scored.party();
        return new PartyMatch(
                party.id(),
                party.name(),
                party.category(),
                party.description(),
                party.logoPath(),
                party.logoSourceName(),
                party.logoSourceUrl(),
                party.logoNote(),
                party.countryId(),
                party.countryName(),
                party.countryFlagPath(),
                party.historical(),
                party.period(),
                round1(scored.score()),
                percentile,
                targetVectorFor(party)
        );
    }

    private Map<String, Double> targetVectorFor(Party party) {
        PartyProfile profile = dataService.getPartyProfiles().get(party.id());
        if (profile != null && profile.vector() != null && !profile.vector().isEmpty()) {
            return profile.vector();
        }
        return profileMatchScorer.neutralVector();
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private record Scored(Party party, double score) {
    }
}

