package pl.agh.po.diskrak.fleet;

import pl.agh.po.diskrak.fleet.state.InDepotReserveState;
import pl.agh.po.diskrak.fleet.state.VehicleState;
import pl.agh.po.diskrak.network.Coordinates;
import pl.agh.po.diskrak.network.TrackSegment;

import java.math.BigDecimal;
import java.util.Objects;
import java.util.UUID;

public abstract class Vehicle implements EnergyConsumer {

    protected UUID id;
    protected String sideNumber;
    protected String modelName;
    protected int maxCapacity;
    protected int currentPassengers;
    protected BigDecimal purchasePrice;
    protected BigDecimal costPerKm;
    protected double ecoScore;
    protected Coordinates currentPosition;
    protected VehicleState currentState;
    protected UUID assignedRouteId;
    protected UUID assignedDriverId;

    protected Vehicle(UUID id, String sideNumber, String modelName, int maxCapacity, BigDecimal purchasePrice,
                      BigDecimal costPerKm, double ecoScore, Coordinates currentPosition, VehicleState currentState) {
        this.id = Objects.requireNonNull(id, "id");
        this.sideNumber = Objects.requireNonNull(sideNumber, "sideNumber");
        this.modelName = Objects.requireNonNull(modelName, "modelName");
        if (maxCapacity <= 0) {
            throw new IllegalArgumentException("Pojemność pojazdu musi być dodatnia: " + maxCapacity);
        }
        this.maxCapacity = maxCapacity;
        this.currentPassengers = 0;
        this.purchasePrice = Objects.requireNonNull(purchasePrice, "purchasePrice");
        this.costPerKm = Objects.requireNonNull(costPerKm, "costPerKm");
        this.ecoScore = ecoScore;
        this.currentPosition = currentPosition;
        this.currentState = currentState != null ? currentState : new InDepotReserveState();
    }

    public abstract boolean canTraverse(TrackSegment segment);

    public abstract void consumeEnergyOrFuel(double distanceKm, double congestionFactor);

    public void changeState(VehicleState newState) {
        this.currentState = Objects.requireNonNull(newState, "newState");
    }

    public int boardPassengers(int waitingAtStop) {
        int freeSeats = Math.max(0, maxCapacity - currentPassengers);
        int boarding = Math.min(Math.max(0, waitingAtStop), freeSeats);
        currentPassengers += boarding;
        return boarding;
    }

    public void alightPassengers(double fraction) {
        double clamped = Math.max(0.0, Math.min(1.0, fraction));
        int alighting = (int) Math.round(currentPassengers * clamped);
        currentPassengers = Math.max(0, currentPassengers - alighting);
    }

    public int getAvailableSeats() {
        return Math.max(0, maxCapacity - currentPassengers);
    }

    public UUID getId() {
        return id;
    }

    public String getSideNumber() {
        return sideNumber;
    }

    public String getModelName() {
        return modelName;
    }

    public int getMaxCapacity() {
        return maxCapacity;
    }

    public int getCurrentPassengers() {
        return currentPassengers;
    }

    public BigDecimal getPurchasePrice() {
        return purchasePrice;
    }

    public BigDecimal getCostPerKm() {
        return costPerKm;
    }

    public double getEcoScore() {
        return ecoScore;
    }

    public Coordinates getCurrentPosition() {
        return currentPosition;
    }

    public void setCurrentPosition(Coordinates currentPosition) {
        this.currentPosition = currentPosition;
    }

    public VehicleState getCurrentState() {
        return currentState;
    }

    public UUID getAssignedRouteId() {
        return assignedRouteId;
    }

    public void setAssignedRouteId(UUID assignedRouteId) {
        this.assignedRouteId = assignedRouteId;
    }

    public UUID getAssignedDriverId() {
        return assignedDriverId;
    }

    public void setAssignedDriverId(UUID assignedDriverId) {
        this.assignedDriverId = assignedDriverId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Vehicle other)) {
            return false;
        }
        return id.equals(other.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }

    @Override
    public String toString() {
        return getClass().getSimpleName() + "{" + sideNumber + ", " + modelName + "}";
    }
}
