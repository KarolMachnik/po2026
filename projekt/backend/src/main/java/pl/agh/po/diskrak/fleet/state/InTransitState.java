package pl.agh.po.diskrak.fleet.state;

public class InTransitState implements VehicleState {

    @Override
    public String getStateName() {
        return "IN_TRANSIT";
    }

    @Override
    public String getBadgeColorHex() {
        return "#22c55e";
    }

    @Override
    public boolean canMoveInTick() {
        return true;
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
