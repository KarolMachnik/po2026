package pl.agh.po.diskrak.fleet.state;

public class BrokenDownState implements VehicleState {

    @Override
    public String getStateName() {
        return "BROKEN_DOWN";
    }

    @Override
    public String getBadgeColorHex() {
        return "#ef4444";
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
