package pl.agh.po.diskrak.gamification;

import java.util.Objects;
import java.util.UUID;

public class District {

    public static final double DEFAULT_SATISFACTION = 78.0;

    private final UUID id;
    private final String name;
    private final double populationWeight;
    private double satisfactionScore;
    private final DistrictPreferenceWeights weights;

    public District(UUID id, String name, double populationWeight, double satisfactionScore,
                    DistrictPreferenceWeights weights) {
        this.id = Objects.requireNonNull(id, "id");
        this.name = Objects.requireNonNull(name, "name");
        if (populationWeight <= 0.0) {
            throw new IllegalArgumentException("Waga populacji musi być dodatnia: " + populationWeight);
        }
        this.populationWeight = populationWeight;
        this.satisfactionScore = clampScore(satisfactionScore);
        this.weights = Objects.requireNonNull(weights, "weights");
    }

    public District(UUID id, String name, double populationWeight, DistrictPreferenceWeights weights) {
        this(id, name, populationWeight, DEFAULT_SATISFACTION, weights);
    }

    public double applyEventImpact(DispatchEventType eventType, double baseDelta) {
        Objects.requireNonNull(eventType, "eventType");
        double multiplier = switch (eventType) {
            case DELAY_OCCURRED -> weights.getPunctualityWeight();
            case ECO_VEHICLE_DEPLOYED, DIESEL_IN_CENTER -> weights.getEcoFleetWeight();
            case OVERCROWDING -> weights.getOvercrowdingWeight();
            case TEMP_LINE_LAUNCHED, STOP_BUILT -> weights.getReplacementSpeedWeight();
        };
        double weightedDelta = baseDelta * multiplier;
        this.satisfactionScore = clampScore(this.satisfactionScore + weightedDelta);
        return weightedDelta;
    }

    private static double clampScore(double score) {
        return Math.max(0.0, Math.min(100.0, score));
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public double getPopulationWeight() {
        return populationWeight;
    }

    public double getSatisfactionScore() {
        return satisfactionScore;
    }

    public void setSatisfactionScore(double satisfactionScore) {
        this.satisfactionScore = clampScore(satisfactionScore);
    }

    public DistrictPreferenceWeights getWeights() {
        return weights;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof District other)) {
            return false;
        }
        return id.equals(other.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }
}
