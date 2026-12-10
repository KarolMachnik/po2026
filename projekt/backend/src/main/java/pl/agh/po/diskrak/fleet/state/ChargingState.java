package pl.agh.po.diskrak.fleet.state;

public class ChargingState implements VehicleState {

    @Override
    public String getStateName() {
        return "CHARGING";
    }

    @Override
    public String getBadgeColorHex() {
        return "#3b82f6";
    }

    @Override
    public boolean canMoveInTick() {
        return false;
    }

    @Override
    public boolean isAvailableInDepot() {
        return false;
    }

    @Override
    public boolean equals(Object o) {
        return this == o || (o != null && getClass() == o.getClass());
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Override
    public String toString() {
        return getStateName();
    }
}
