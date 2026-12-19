package com.twelveaxes.service;

import com.twelveaxes.model.AxisResult;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class ProfileMatchScorer {
    private static final List<String> AXIS_IDS = List.of(
            "estrutura",
            "representacao",
            "poder",
            "imigracao",
            "diplomacia",
            "intervencao",
            "economia",
            "controle",
            "comercio",
            "religiao",
            "moral",
            "tecnologia",
            "europa"
    );

    /**
     * Poids relatifs des axes pour le classement « Qui voter en 2027 ».
     * Les axes absents valent 1.0. Économie / immigration / moral / intervention
     * pèsent plus pour mieux séparer les familles de candidats.
     */
    public static final Map<String, Double> ELECTION_2027_AXIS_WEIGHTS = Map.of(
            "economia", 1.75,
            "imigracao", 1.75,
            "moral", 1.45,
            "intervencao", 1.35,
            "controle", 1.2,
            "poder", 1.15,
            "diplomacia", 1.1,
            "comercio", 1.1
    );

    private static final double CENTER = 50.0;
    private static final double AXIS_SPREAD = 50.0;
    static final double AXIS_WEIGHT = 0.42;
    static final double DIRECTION_WEIGHT = 0.33;
    static final double MAGNITUDE_WEIGHT = 0.18;
    static final double OUTLIER_WEIGHT = 0.07;
    private static final double OPPOSITE_SIDE_MAX_PENALTY = 0.45;
    private static final double OPPOSITE_SIDE_SPREAD = 25.0;
    static final double OUTLIER_FULL_SPREAD = 100.0;
    static final double OUTLIER_EXPONENT = 2.5;
    // Raio RMS (pontos por eixo) abaixo do qual a direção pesa menos que o termo constante.
    static final double DIRECTION_AUGMENT_RADIUS = 8.0;

    public Map<String, Double> userVectorFor(List<AxisResult> axisResults) {
        return axisResults.stream()
                .collect(HashMap::new, (map, axis) -> map.put(axis.axisId(), axis.leftPercent()), HashMap::putAll);
    }

    public double compatibility(Map<String, Double> userVector, Map<String, Double> targetVector) {
        return compatibility(userVector, targetVector, AXIS_IDS, Map.of());
    }

    /**
     * Mesma formula, restrita a um subconjunto de eixos. Usada para responder
     * "com quem eu combino politicamente / socialmente / economicamente", em que
     * so os eixos daquele grupo entram na conta.
     */
    public double compatibility(Map<String, Double> userVector, Map<String, Double> targetVector, List<String> axisIds) {
        return compatibility(userVector, targetVector, axisIds, Map.of());
    }

    /**
     * Compatibilité avec poids relatifs par axe ({@code axisWeights} ; défaut 1.0).
     * Utilisé notamment pour le mode élection 2027.
     */
    public double compatibility(
            Map<String, Double> userVector,
            Map<String, Double> targetVector,
            List<String> axisIds,
            Map<String, Double> axisWeights) {
        Map<String, Double> weights = axisWeights == null ? Map.of() : axisWeights;
        // Un axe absent du profil cible (ex. « europa », ajouté après l'audit des
        // profils) est ignoré plutôt que compté au centre, pour ne pas fausser le score.
        List<String> scoredAxes = axisIds.stream().filter(targetVector::containsKey).toList();
        if (!scoredAxes.isEmpty()) {
            axisIds = scoredAxes;
        }
        double axisSimilarity = axisSimilarity(userVector, targetVector, axisIds, weights);
        double directionSimilarity = directionSimilarity(userVector, targetVector, axisIds, weights);
        double magnitudeSimilarity = magnitudeSimilarity(userVector, targetVector, axisIds, weights);
        double outlierSimilarity = outlierSimilarity(userVector, targetVector, axisIds);
        return round1(clamp(
                AXIS_WEIGHT * axisSimilarity
                        + DIRECTION_WEIGHT * directionSimilarity
                        + MAGNITUDE_WEIGHT * magnitudeSimilarity
                        + OUTLIER_WEIGHT * outlierSimilarity
        ));
    }

    public double percentile(double compatibility, List<Double> catalogCompatibilities) {
        if (catalogCompatibilities.isEmpty()) {
            return 0.0;
        }
        long lowerScores = catalogCompatibilities.stream()
                .filter(score -> score < compatibility)
                .count();
        return round1(100.0 * lowerScores / catalogCompatibilities.size());
    }

    /**
     * Percentis de todas as notas de um catalogo de uma vez: ordena uma vez e
     * localiza cada nota por busca binaria. Mesmo resultado de chamar
     * percentile() para cada uma, mas em O(n log n) em vez de O(n^2).
     */
    public double[] percentiles(List<Double> catalogCompatibilities) {
        int size = catalogCompatibilities.size();
        double[] result = new double[size];
        if (size == 0) {
            return result;
        }
        double[] sorted = catalogCompatibilities.stream().mapToDouble(Double::doubleValue).sorted().toArray();
        for (int i = 0; i < size; i++) {
            result[i] = round1(100.0 * countLower(sorted, catalogCompatibilities.get(i)) / size);
        }
        return result;
    }

    private static int countLower(double[] sorted, double value) {
        int low = 0;
        int high = sorted.length;
        while (low < high) {
            int mid = (low + high) >>> 1;
            if (sorted[mid] < value) {
                low = mid + 1;
            } else {
                high = mid;
            }
        }
        return low;
    }

    public Map<String, Double> neutralVector() {
        Map<String, Double> neutral = new LinkedHashMap<>();
        AXIS_IDS.forEach(axisId -> neutral.put(axisId, CENTER));
        return neutral;
    }

    public List<String> allAxisIds() {
        return AXIS_IDS;
    }

    private double axisSimilarity(
            Map<String, Double> userVector,
            Map<String, Double> targetVector,
            List<String> axisIds,
            Map<String, Double> axisWeights) {
        double totalSimilarity = 0.0;
        double totalWeight = 0.0;
        for (String axisId : axisIds) {
            double weight = axisWeight(axisId, axisWeights);
            double userValue = userVector.getOrDefault(axisId, CENTER);
            double targetValue = targetVector.getOrDefault(axisId, CENTER);
            double diff = Math.abs(userValue - targetValue);
            double similarity = Math.max(0.0, 1.0 - Math.pow(diff / AXIS_SPREAD, 2));

            if ((userValue - CENTER) * (targetValue - CENTER) < 0.0) {
                similarity *= oppositeSideSimilarityFactor(userValue, targetValue);
            }

            totalSimilarity += weight * similarity;
            totalWeight += weight;
        }

        if (totalWeight <= 0.0) {
            return 0.0;
        }
        return 100.0 * totalSimilarity / totalWeight;
    }

    private double directionSimilarity(
            Map<String, Double> userVector,
            Map<String, Double> targetVector,
            List<String> axisIds,
            Map<String, Double> axisWeights) {
        double dotProduct = 0.0;
        double userNormSquared = 0.0;
        double targetNormSquared = 0.0;
        double weightSum = 0.0;
        for (String axisId : axisIds) {
            double weight = axisWeight(axisId, axisWeights);
            // sqrt(w) : cosinus pondéré standard sur les composantes centrées
            double scale = Math.sqrt(weight);
            double centeredUserValue = scale * (userVector.getOrDefault(axisId, CENTER) - CENTER);
            double centeredTargetValue = scale * (targetVector.getOrDefault(axisId, CENTER) - CENTER);
            dotProduct += centeredUserValue * centeredTargetValue;
            userNormSquared += centeredUserValue * centeredUserValue;
            targetNormSquared += centeredTargetValue * centeredTargetValue;
            weightSum += weight;
        }

        // Cosseno aumentado: soma uma componente constante aos dois vetores antes
        // do cosseno. Perto do centro a direção é ruído de resposta, e o termo
        // constante domina (centro x centro = 100); longe do centro converge ao
        // cosseno puro. Mesma fórmula para todo alvo, sem limiar nem caso especial.
        double effectiveAxes = weightSum > 0.0 ? weightSum : axisIds.size();
        double augment = effectiveAxes * DIRECTION_AUGMENT_RADIUS * DIRECTION_AUGMENT_RADIUS;
        double cosine = (dotProduct + augment)
                / Math.sqrt((userNormSquared + augment) * (targetNormSquared + augment));
        return CENTER + CENTER * cosine;
    }

    private double magnitudeSimilarity(
            Map<String, Double> userVector,
            Map<String, Double> targetVector,
            List<String> axisIds,
            Map<String, Double> axisWeights) {
        double userIntensity = averageDistanceFromCenter(userVector, axisIds, axisWeights);
        double targetIntensity = averageDistanceFromCenter(targetVector, axisIds, axisWeights);
        return 100.0 - 2.0 * Math.abs(userIntensity - targetIntensity);
    }

    private double averageDistanceFromCenter(
            Map<String, Double> vector, List<String> axisIds, Map<String, Double> axisWeights) {
        double weighted = 0.0;
        double totalWeight = 0.0;
        for (String axisId : axisIds) {
            double weight = axisWeight(axisId, axisWeights);
            weighted += weight * Math.abs(vector.getOrDefault(axisId, CENTER) - CENTER);
            totalWeight += weight;
        }
        if (totalWeight <= 0.0) {
            return 0.0;
        }
        return weighted / totalWeight;
    }

    private double outlierSimilarity(Map<String, Double> userVector, Map<String, Double> targetVector, List<String> axisIds) {
        double maxDiff = 0.0;
        for (String axisId : axisIds) {
            double userValue = userVector.getOrDefault(axisId, CENTER);
            double targetValue = targetVector.getOrDefault(axisId, CENTER);
            maxDiff = Math.max(maxDiff, Math.abs(userValue - targetValue));
        }
        return 100.0 * Math.max(0.0, 1.0 - Math.pow(maxDiff / OUTLIER_FULL_SPREAD, OUTLIER_EXPONENT));
    }

    private static double axisWeight(String axisId, Map<String, Double> axisWeights) {
        double weight = axisWeights.getOrDefault(axisId, 1.0);
        return weight > 0.0 ? weight : 0.0;
    }

    private double oppositeSideSimilarityFactor(double userValue, double targetValue) {
        double userSide = Math.abs(userValue - CENTER);
        double targetSide = Math.abs(targetValue - CENTER);
        double penalty = OPPOSITE_SIDE_MAX_PENALTY
                * Math.tanh(userSide / OPPOSITE_SIDE_SPREAD)
                * Math.tanh(targetSide / OPPOSITE_SIDE_SPREAD);
        return 1.0 - penalty;
    }

    private double clamp(double value) {
        return Math.max(0.0, Math.min(100.0, value));
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
