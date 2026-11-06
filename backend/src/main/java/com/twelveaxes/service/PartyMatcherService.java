package com.twelveaxes.service;

import com.twelveaxes.model.AxisResult;
import com.twelveaxes.model.Party;
import com.twelveaxes.model.PartyMatch;
import com.twelveaxes.model.PartyProfile;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;

/** Partidos, movimentos e organizacoes mais e menos compativeis com o usuario. */
@Service
public class PartyMatcherService {
    private static final int TOP_MATCHES = 3;
    private static final int BOTTOM_MATCHES = 3;

    private final QuizDataService dataService;
    private final ProfileMatchScorer profileMatchScorer;
    private final RequestMemo<List<Object>, List<PartyMatch>> rankingMemo = new RequestMemo<>();

    public PartyMatcherService(QuizDataService dataService, ProfileMatchScorer profileMatchScorer) {
        this.dataService = dataService;
        this.profileMatchScorer = profileMatchScorer;
    }

    // Partido atual mais compativel.
    public PartyMatch findTopMatch(List<AxisResult> axisResults, String lang) {
        return findTopMatch(axisResults, lang, null);
    }

    public PartyMatch findTopMatch(List<AxisResult> axisResults, String lang, String religion) {
        return findTopMatch(axisResults, lang, religion, false);
    }

    public PartyMatch findTopMatch(List<AxisResult> axisResults, String lang, String religion, boolean franceOnly) {
        return firstMatching(axisResults, lang, religion, false, franceOnly);
    }

    // Partido historico mais compativel.
    public PartyMatch findTopHistoricalMatch(List<AxisResult> axisResults, String lang) {
        return findTopHistoricalMatch(axisResults, lang, null);
    }

    public PartyMatch findTopHistoricalMatch(List<AxisResult> axisResults, String lang, String religion) {
        return findTopHistoricalMatch(axisResults, lang, religion, false);
    }

    public PartyMatch findTopHistoricalMatch(
            List<AxisResult> axisResults, String lang, String religion, boolean franceOnly) {
        return firstMatching(axisResults, lang, religion, true, franceOnly);
    }

    private PartyMatch firstMatching(
            List<AxisResult> axisResults, String lang, String religion, boolean historical, boolean franceOnly) {
        return rankAll(axisResults, lang, religion, franceOnly).stream()
                .filter(match -> match.historical() == historical)
                .findFirst()
                .orElse(null);
    }

    // Les 3 partis actuels les plus compatibles (hors clones historiques).
    public List<PartyMatch> findTopMatches(List<AxisResult> axisResults, String lang, String religion) {
        return findTopMatches(axisResults, lang, religion, false);
    }

    public List<PartyMatch> findTopMatches(
            List<AxisResult> axisResults, String lang, String religion, boolean franceOnly) {
        return topMatchesForEra(axisResults, lang, religion, false, franceOnly);
    }

    // Les 3 partis historiques les plus compatibles.
    public List<PartyMatch> findTopHistoricalMatches(
            List<AxisResult> axisResults, String lang, String religion, boolean franceOnly) {
        return topMatchesForEra(axisResults, lang, religion, true, franceOnly);
    }

    private List<PartyMatch> topMatchesForEra(
            List<AxisResult> axisResults,
            String lang,
            String religion,
            boolean historical,
            boolean franceOnly) {
        // Une entrée par lignée dans l'ère (ex. FN Marine vs Jean-Marie → un seul historique).
        return collapseLineages(
                        rankAll(axisResults, lang, religion, franceOnly).stream()
                                .filter(match -> match.historical() == historical)
                                .toList(),
                        lang)
                .stream()
                .limit(TOP_MATCHES)
                .toList();
    }

    // Os tres menos compativeis do catalogo inteiro, em ordem crescente de compatibilidade.
    public List<PartyMatch> findBottomMatches(List<AxisResult> axisResults, String lang, String religion) {
        return findBottomMatches(axisResults, lang, religion, null, false);
    }

    /** Os menos compatíveis; {@code historical} restringe a atuais ou históricos (null = ambos). */
    public List<PartyMatch> findBottomMatches(
            List<AxisResult> axisResults, String lang, String religion, Boolean historical) {
        return findBottomMatches(axisResults, lang, religion, historical, false);
    }

    public List<PartyMatch> findBottomMatches(
            List<AxisResult> axisResults,
            String lang,
            String religion,
            Boolean historical,
            boolean franceOnly) {
        List<PartyMatch> ranking = rankAll(axisResults, lang, religion, franceOnly).stream()
                .filter(match -> historical == null || match.historical() == historical)
                .toList();
        if (historical == null) {
            ranking = collapseLineages(ranking, lang);
        }
        if (ranking.size() <= 1) {
            return List.of();
        }
        return ranking.stream()
                .skip(1)
                .sorted(Comparator.comparingDouble(PartyMatch::compatibility))
                .limit(BOTTOM_MATCHES)
                .toList();
    }

    // Ranking completo, do mais ao menos compativel. O percentil compara com o catalogo inteiro;
    // a preferencia religiosa so tira perfis da lista.
    // Ranking completo do catalogo (respeita a preferencia religiosa), do mais ao menos compativel.
    public List<PartyMatch> findAll(List<AxisResult> axisResults, String lang, String religion) {
        return collapseLineages(rankAll(axisResults, lang, religion, false), lang);
    }

    private List<PartyMatch> rankAll(
            List<AxisResult> axisResults, String lang, String religion, boolean franceOnly) {
        return rankingMemo.get(
                List.of(franceOnly ? "france" : "world", QuizDataService.normalizeLang(lang), axisResults, String.valueOf(religion)),
                () -> computeRanking(axisResults, lang, religion, franceOnly));
    }

    private List<PartyMatch> computeRanking(
            List<AxisResult> axisResults, String lang, String religion, boolean franceOnly) {
        Map<String, Double> userVector = profileMatchScorer.userVectorFor(axisResults);
        List<Party> parties = dataService.getParties(QuizDataService.normalizeLang(lang)).stream()
                .filter(party -> FranceCatalogScope.matchesScope(franceOnly, FranceCatalogScope.isInScope(party)))
                .toList();
        if (parties.isEmpty()) {
            return List.of();
        }
        Map<String, Party> partiesById = parties.stream()
                .collect(Collectors.toMap(Party::id, Function.identity(), (a, b) -> a));

        List<Double> scores = parties.stream()
                .map(party -> profileMatchScorer.compatibility(userVector, targetVectorFor(party)))
                .toList();

        // Meilleur score d'abord ; à égalité, préférer le parti actuel (pas un clone d'ère).
        Comparator<PartyMatch> byCompatibility = Comparator.comparingDouble(PartyMatch::compatibility).reversed()
                .thenComparing(PartyMatch::historical)
                .thenComparing(PartyMatch::name);

        // Dédup intra-onglet : 1 FN historique (Marine vs Jean-Marie), mais RN actuel
        // et FN historique restent tous deux pour les onglets Actuel / Historique.
        List<PartyMatch> scored = IntStream.range(0, parties.size())
                .filter(i -> ReligionFilter.allows(parties.get(i).religions(), religion))
                .mapToObj(i -> toMatch(parties.get(i), scores.get(i), 0.0))
                .sorted(byCompatibility)
                .toList();
        List<PartyMatch> deduped = dedupeWithinEra(scored, partiesById);

        List<Double> dedupedScores = deduped.stream().map(PartyMatch::compatibility).toList();
        double[] percentiles = profileMatchScorer.percentiles(dedupedScores);
        return IntStream.range(0, deduped.size())
                .mapToObj(i -> withPercentile(deduped.get(i), percentiles[i]))
                .toList();
    }

    /** Une entrée par (lineage × actuel/historique). */
    private static List<PartyMatch> dedupeWithinEra(List<PartyMatch> ranked, Map<String, Party> partiesById) {
        Set<String> seen = new LinkedHashSet<>();
        List<PartyMatch> out = new ArrayList<>(ranked.size());
        for (PartyMatch match : ranked) {
            Party party = partiesById.get(match.partyId());
            String lineage = party != null ? party.lineageKey() : match.partyId();
            String key = lineage + "|" + match.historical();
            if (seen.add(key)) {
                out.add(match);
            }
        }
        return List.copyOf(out);
    }

    /** Listes mixtes : une seule entrée par lignée (meilleur score, actuel préféré à égalité). */
    private List<PartyMatch> collapseLineages(List<PartyMatch> ranked, String lang) {
        Map<String, Party> partiesById = dataService.getParties(QuizDataService.normalizeLang(lang)).stream()
                .collect(Collectors.toMap(Party::id, Function.identity(), (a, b) -> a));
        Set<String> seen = new LinkedHashSet<>();
        List<PartyMatch> out = new ArrayList<>();
        for (PartyMatch match : ranked) {
            Party party = partiesById.get(match.partyId());
            String lineage = party != null ? party.lineageKey() : match.partyId();
            if (seen.add(lineage)) {
                out.add(match);
            }
        }
        return List.copyOf(out);
    }

    private static PartyMatch withPercentile(PartyMatch match, double percentile) {
        return new PartyMatch(
                match.partyId(),
                match.name(),
                match.category(),
                match.description(),
                match.logoPath(),
                match.logoSourceName(),
                match.logoSourceUrl(),
                match.logoNote(),
                match.countryId(),
                match.countryName(),
                match.countryFlagPath(),
                match.historical(),
                match.period(),
                match.compatibility(),
                percentile,
                match.vector()
        );
    }

    private PartyMatch toMatch(Party party, double compatibility, double percentile) {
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
                compatibility,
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
}
