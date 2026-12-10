package pl.agh.po.diskrak.fleet;

import pl.agh.po.diskrak.fleet.state.VehicleState;
import pl.agh.po.diskrak.network.Coordinates;
import pl.agh.po.diskrak.network.SegmentType;
import pl.agh.po.diskrak.network.TrackSegment;

import java.math.BigDecimal;
import java.util.UUID;

public class Tram extends Vehicle {

    public static final double DEFAULT_AUTONOMOUS_RANGE_KM = 3.0;
    public static final double DEFAULT_ENERGY_CONSUMPTION_KWH_PER_KM = 3.5;

    private boolean hasAutonomousBatteryPack;
    private double batteryRangeRemainingKm;
    private final double maxBatteryRangeKm;
    private final double energyConsumptionPerKm;
    private double totalEnergyConsumedKwh;

    public Tram(UUID id, String sideNumber, String modelName, int maxCapacity, BigDecimal purchasePrice,
                BigDecimal costPerKm, double ecoScore, Coordinates currentPosition, VehicleState currentState,
                boolean hasAutonomousBatteryPack, double batteryRangeRemainingKm, double energyConsumptionPerKm) {
        super(id, sideNumber, modelName, maxCapacity, purchasePrice, costPerKm, ecoScore, currentPosition, currentState);
        this.hasAutonomousBatteryPack = hasAutonomousBatteryPack;
        this.maxBatteryRangeKm = hasAutonomousBatteryPack ? Math.max(DEFAULT_AUTONOMOUS_RANGE_KM, batteryRangeRemainingKm) : 0.0;
        this.batteryRangeRemainingKm = hasAutonomousBatteryPack ? Math.max(0.0, batteryRangeRemainingKm) : 0.0;
        this.energyConsumptionPerKm = energyConsumptionPerKm > 0 ? energyConsumptionPerKm : DEFAULT_ENERGY_CONSUMPTION_KWH_PER_KM;
    }

    public Tram(UUID id, String sideNumber, String modelName, int maxCapacity, BigDecimal purchasePrice,
                BigDecimal costPerKm, double ecoScore, Coordinates currentPosition, VehicleState currentState,
                boolean hasAutonomousBatteryPack) {
        this(id, sideNumber, modelName, maxCapacity, purchasePrice, costPerKm, ecoScore, currentPosition, currentState,
                hasAutonomousBatteryPack, hasAutonomousBatteryPack ? DEFAULT_AUTONOMOUS_RANGE_KM : 0.0,
                DEFAULT_ENERGY_CONSUMPTION_KWH_PER_KM);
    }

    @Override
    public boolean canTraverse(TrackSegment segment) {
        if (segment == null || segment.isBlocked()) {
            return false;
        }
        if (segment.getType() != SegmentType.TRAM_TRACK && segment.getType() != SegmentType.MIXED_ROAD) {
            return false;
        }
        return segment.isHasPowerSupply()
                || (this.hasAutonomousBatteryPack && this.batteryRangeRemainingKm > segment.getLengthKm());
    }

    @Override
    public double calculateEnergyConsumption(double distanceKm, double congestionFactor) {
        if (distanceKm <= 0) {
            return 0.0;
        }
        return distanceKm * energyConsumptionPerKm * Math.max(1.0, congestionFactor);
    }

    @Override
    public void consumeEnergyOrFuel(double distanceKm, double congestionFactor) {
        totalEnergyConsumedKwh += calculateEnergyConsumption(distanceKm, congestionFactor);
    }

    public void consumeAutonomousBattery(double distanceKm) {
        if (!hasAutonomousBatteryPack || distanceKm <= 0) {
            return;
        }
        batteryRangeRemainingKm = Math.max(0.0, batteryRangeRemainingKm - distanceKm);
    }

    public void rechargeAutonomousBattery(double rangeKm) {
        if (!hasAutonomousBatteryPack || rangeKm <= 0) {
            return;
        }
        batteryRangeRemainingKm = Math.min(maxBatteryRangeKm, batteryRangeRemainingKm + rangeKm);
    }

    @Override
    public double getEnergyLevelPercent() {
        if (!hasAutonomousBatteryPack || maxBatteryRangeKm <= 0.0) {
            return 100.0;
        }
        return Math.max(0.0, Math.min(100.0, (batteryRangeRemainingKm / maxBatteryRangeKm) * 100.0));
    }

    public boolean hasAutonomousBatteryPack() {
        return hasAutonomousBatteryPack;
    }

    public double getBatteryRangeRemainingKm() {
        return batteryRangeRemainingKm;
    }

    public double getTotalEnergyConsumedKwh() {
        return totalEnergyConsumedKwh;
    }
}
