package pl.agh.po.diskrak.gamification;

public class DistrictPreferenceWeights {

    private final double punctualityWeight;
    private final double ecoFleetWeight;
    private final double overcrowdingWeight;
    private final double replacementSpeedWeight;

    public DistrictPreferenceWeights(double punctualityWeight, double ecoFleetWeight,
                                     double overcrowdingWeight, double replacementSpeedWeight) {
        this.punctualityWeight = validateWeight(punctualityWeight, "punctualityWeight");
        this.ecoFleetWeight = validateWeight(ecoFleetWeight, "ecoFleetWeight");
        this.overcrowdingWeight = validateWeight(overcrowdingWeight, "overcrowdingWeight");
        this.replacementSpeedWeight = validateWeight(replacementSpeedWeight, "replacementSpeedWeight");
    }

    private static double validateWeight(double value, String name) {
        if (value < 0.0) {
            throw new IllegalArgumentException("Waga " + name + " nie może być ujemna: " + value);
        }
        return value;
    }

    public double getPunctualityWeight() {
        return punctualityWeight;
    }

    public double getEcoFleetWeight() {
        return ecoFleetWeight;
    }

    public double getOvercrowdingWeight() {
        return overcrowdingWeight;
    }

    public double getReplacementSpeedWeight() {
        return replacementSpeedWeight;
    }
}
