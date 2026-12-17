package pl.agh.po.diskrak.fleet;

import pl.agh.po.diskrak.fleet.state.VehicleState;
import pl.agh.po.diskrak.network.Coordinates;
import pl.agh.po.diskrak.network.SegmentType;
import pl.agh.po.diskrak.network.TrackSegment;

import java.math.BigDecimal;
import java.util.Objects;
import java.util.UUID;

public class DieselBus extends Vehicle {

    public static final double MIN_OPERATING_FUEL_LITERS = 2.0;
    public static final double DEFAULT_TANK_CAPACITY_LITERS = 250.0;
    public static final double DEFAULT_FUEL_CONSUMPTION_LITERS_PER_KM = 0.42;

    private double fuelLevelLiters;
    private final double fuelTankCapacityLiters;
    private String euroStandard;
    private final double fuelConsumptionPerKm;

    public DieselBus(UUID id, String sideNumber, String modelName, int maxCapacity, BigDecimal purchasePrice,
                     BigDecimal costPerKm, double ecoScore, Coordinates currentPosition, VehicleState currentState,
                     double fuelTankCapacityLiters, double fuelLevelLiters, String euroStandard,
                     double fuelConsumptionPerKm) {
        super(id, sideNumber, modelName, maxCapacity, purchasePrice, costPerKm, ecoScore, currentPosition, currentState);
        if (fuelTankCapacityLiters <= 0) {
            throw new IllegalArgumentException("Pojemność zbiornika musi być dodatnia: " + fuelTankCapacityLiters);
        }
        this.fuelTankCapacityLiters = fuelTankCapacityLiters;
        this.fuelLevelLiters = Math.max(0.0, Math.min(fuelTankCapacityLiters, fuelLevelLiters));
        this.euroStandard = Objects.requireNonNull(euroStandard, "euroStandard");
        this.fuelConsumptionPerKm = fuelConsumptionPerKm > 0 ? fuelConsumptionPerKm : DEFAULT_FUEL_CONSUMPTION_LITERS_PER_KM;
    }

    public DieselBus(UUID id, String sideNumber, String modelName, int maxCapacity, BigDecimal purchasePrice,
                     BigDecimal costPerKm, double ecoScore, Coordinates currentPosition, VehicleState currentState,
                     double fuelLevelLiters, String euroStandard) {
        this(id, sideNumber, modelName, maxCapacity, purchasePrice, costPerKm, ecoScore, currentPosition, currentState,
                Math.max(DEFAULT_TANK_CAPACITY_LITERS, fuelLevelLiters), fuelLevelLiters, euroStandard,
                DEFAULT_FUEL_CONSUMPTION_LITERS_PER_KM);
    }

    @Override
    public boolean canTraverse(TrackSegment segment) {
        if (segment == null || segment.isBlocked()) {
            return false;
        }
        if (segment.getType() != SegmentType.BUS_LANE && segment.getType() != SegmentType.MIXED_ROAD) {
            return false;
        }
        return fuelLevelLiters > MIN_OPERATING_FUEL_LITERS;
    }

    @Override
    public double calculateEnergyConsumption(double distanceKm, double congestionFactor) {
        if (distanceKm <= 0) {
            return 0.0;
        }
        return distanceKm * fuelConsumptionPerKm * Math.max(1.0, congestionFactor);
    }

    @Override
    public void consumeEnergyOrFuel(double distanceKm, double congestionFactor) {
        double consumedLiters = calculateEnergyConsumption(distanceKm, congestionFactor);
        fuelLevelLiters = Math.max(0.0, fuelLevelLiters - consumedLiters);
    }

    public void refuel(double liters) {
        if (liters <= 0) {
            return;
        }
        fuelLevelLiters = Math.min(fuelTankCapacityLiters, fuelLevelLiters + liters);
    }

    @Override
    public double getEnergyLevelPercent() {
        return Math.max(0.0, Math.min(100.0, (fuelLevelLiters / fuelTankCapacityLiters) * 100.0));
    }

    public double getFuelLevelLiters() {
        return fuelLevelLiters;
    }

    public double getFuelTankCapacityLiters() {
        return fuelTankCapacityLiters;
    }

    public String getEuroStandard() {
        return euroStandard;
    }
}
