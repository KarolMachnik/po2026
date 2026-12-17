package pl.agh.po.diskrak.gamification;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

public class DispatcherRatingService implements SimulationEventListener {

    private static final int MAX_RECENT_COMMENTS = 50;

    private double overallScore = 75.0;
    private int experiencePoints = 0;
    private DispatcherRank currentRank = DispatcherRank.JUNIOR_DISPATCHER;
    private final List<CitizenComment> recentComments = new ArrayList<>();
    private final List<District> districts = new ArrayList<>();
    private final CitizenFeedbackGenerator feedbackGenerator;

    public DispatcherRatingService() {
        this(new CitizenFeedbackGenerator());
    }

    public DispatcherRatingService(CitizenFeedbackGenerator feedbackGenerator) {
        this.feedbackGenerator = Objects.requireNonNull(feedbackGenerator, "feedbackGenerator");
    }

    public void registerDistrict(District district) {
        Objects.requireNonNull(district, "district");
        if (!districts.contains(district)) {
            districts.add(district);
        }
    }

    @Override
    public void onDispatchEvent(District district, DispatchEventType eventType, double baseDelta) {
        Objects.requireNonNull(district, "district");
        Objects.requireNonNull(eventType, "eventType");

        double weightedDelta = district.applyEventImpact(eventType, baseDelta);
        CitizenComment comment = feedbackGenerator.generateComment(district, eventType, weightedDelta);
        addComment(comment);

        if (districts.contains(district)) {
            this.overallScore = calculateWeightedCitySatisfaction(districts);
        } else {
            this.overallScore = clampScore(this.overallScore + weightedDelta);
        }

        if (weightedDelta > 0) {
            this.experiencePoints += Math.max(10, (int) Math.round(weightedDelta * 10));
        } else {
            this.experiencePoints += 5;
        }
        updateRank();
    }

    public void onEvent(DispatchEventType eventType) {
        Objects.requireNonNull(eventType, "eventType");
        double baseDelta = defaultDeltaFor(eventType);
        if (districts.isEmpty()) {
            this.overallScore = clampScore(this.overallScore + baseDelta);
            this.experiencePoints += baseDelta > 0 ? 20 : 5;
            updateRank();
            return;
        }
        for (District district : districts) {
            onDispatchEvent(district, eventType, baseDelta);
        }
    }

    public double calculateWeightedCitySatisfaction(Collection<District> targetDistricts) {
        if (targetDistricts == null || targetDistricts.isEmpty()) {
            return overallScore;
        }
        double weightedSum = 0.0;
        double totalWeight = 0.0;
        for (District district : targetDistricts) {
            weightedSum += district.getSatisfactionScore() * district.getPopulationWeight();
            totalWeight += district.getPopulationWeight();
        }
        if (totalWeight <= 0.0) {
            return overallScore;
        }
        return clampScore(weightedSum / totalWeight);
    }

    public BigDecimal calculateHourlyCitySubsidy() {
        return BigDecimal.valueOf(overallScore * 450.0).setScale(2, RoundingMode.HALF_UP);
    }

    private void updateRank() {
        if (overallScore > 85.0) {
            currentRank = DispatcherRank.MPK_PRESIDENT;
        } else if (overallScore > 75.0) {
            currentRank = DispatcherRank.CHIEF_TRAFFIC_ENGINEER;
        } else if (overallScore > 60.0) {
            currentRank = DispatcherRank.SHIFT_COMMANDER;
        } else if (overallScore > 40.0) {
            currentRank = DispatcherRank.JUNIOR_DISPATCHER;
        } else {
            currentRank = DispatcherRank.TRAINEE;
        }
    }

    private void addComment(CitizenComment comment) {
        recentComments.add(0, comment);
        if (recentComments.size() > MAX_RECENT_COMMENTS) {
            recentComments.remove(recentComments.size() - 1);
        }
    }

    private static double defaultDeltaFor(DispatchEventType eventType) {
        return switch (eventType) {
            case TEMP_LINE_LAUNCHED -> 4.0;
            case STOP_BUILT -> 3.5;
            case ECO_VEHICLE_DEPLOYED -> 3.0;
            case DELAY_OCCURRED -> -3.0;
            case OVERCROWDING -> -3.5;
            case DIESEL_IN_CENTER -> -4.0;
        };
    }

    private static double clampScore(double score) {
        return Math.max(0.0, Math.min(100.0, score));
    }

    public double getOverallScore() {
        return overallScore;
    }

    public int getExperiencePoints() {
        return experiencePoints;
    }

    public DispatcherRank getCurrentRank() {
        return currentRank;
    }

    public List<CitizenComment> getRecentComments() {
        return Collections.unmodifiableList(recentComments);
    }

    public List<District> getDistricts() {
        return Collections.unmodifiableList(districts);
    }
}
