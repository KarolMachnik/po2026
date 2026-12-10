package pl.agh.po.diskrak.fleet;

import pl.agh.po.diskrak.fleet.state.VehicleState;
import pl.agh.po.diskrak.network.Coordinates;
import pl.agh.po.diskrak.network.SegmentType;
import pl.agh.po.diskrak.network.TrackSegment;

import java.math.BigDecimal;
import java.util.UUID;

public class ElectricBus extends Vehicle {

    public static final double MIN_OPERATING_CHARGE_PERCENT = 5.0;
    public static final double PANTOGRAPH_CHARGE_RATE_PERCENT_PER_SEC = 1.5;
    public static final double DEFAULT_ENERGY_CONSUMPTION_KWH_PER_KM = 1.6;

    private double batteryCapacityKwh;
    private double currentChargePercent;
    private final double energyConsumptionPerKm;

    public ElectricBus(UUID id, String sideNumber, String modelName, int maxCapacity, BigDecimal purchasePrice,
                       BigDecimal costPerKm, double ecoScore, Coordinates currentPosition, VehicleState currentState,
                       double batteryCapacityKwh, double currentChargePercent, double energyConsumptionPerKm) {
        super(id, sideNumber, modelName, maxCapacity, purchasePrice, costPerKm, ecoScore, currentPosition, currentState);
        if (batteryCapacityKwh <= 0) {
            throw new IllegalArgumentException("Pojemność baterii musi być dodatnia: " + batteryCapacityKwh);
        }
        this.batteryCapacityKwh = batteryCapacityKwh;
        this.currentChargePercent = Math.max(0.0, Math.min(100.0, currentChargePercent));
        this.energyConsumptionPerKm = energyConsumptionPerKm > 0 ? energyConsumptionPerKm : DEFAULT_ENERGY_CONSUMPTION_KWH_PER_KM;
    }

    public ElectricBus(UUID id, String sideNumber, String modelName, int maxCapacity, BigDecimal purchasePrice,
                       BigDecimal costPerKm, double ecoScore, Coordinates currentPosition, VehicleState currentState,
                       double batteryCapacityKwh) {
        this(id, sideNumber, modelName, maxCapacity, purchasePrice, costPerKm, ecoScore, currentPosition, currentState,
                batteryCapacityKwh, 100.0, DEFAULT_ENERGY_CONSUMPTION_KWH_PER_KM);
    }

    @Override
    public boolean canTraverse(TrackSegment segment) {
        if (segment == null || segment.isBlocked()) {
            return false;
        }
        if (segment.getType() != SegmentType.BUS_LANE && segment.getType() != SegmentType.MIXED_ROAD) {
            return false;
        }
        return currentChargePercent > MIN_OPERATING_CHARGE_PERCENT;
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
        double consumedKwh = calculateEnergyConsumption(distanceKm, congestionFactor);
        double percentUsed = (consumedKwh / batteryCapacityKwh) * 100.0;
        currentChargePercent = Math.max(0.0, currentChargePercent - percentUsed);
    }

    public void chargeAtPantograph(int seconds) {
        if (seconds <= 0) {
            return;
        }
        currentChargePercent = Math.min(100.0, currentChargePercent + seconds * PANTOGRAPH_CHARGE_RATE_PERCENT_PER_SEC);
    }

    @Override
    public double getEnergyLevelPercent() {
        return currentChargePercent;
    }

    public double getBatteryCapacityKwh() {
        return batteryCapacityKwh;
    }

    public double getCurrentChargePercent() {
        return currentChargePercent;
    }
}
