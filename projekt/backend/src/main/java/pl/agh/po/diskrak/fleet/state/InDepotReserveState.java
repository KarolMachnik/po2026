package pl.agh.po.diskrak.fleet.state;

public class InDepotReserveState implements VehicleState {

    @Override
    public String getStateName() {
        return "IN_DEPOT_RESERVE";
    }

    @Override
    public String getBadgeColorHex() {
        return "#64748b";
    }

    @Override
    public boolean canMoveInTick() {
        return false;
    }

    @Override
    public boolean isAvailableInDepot() {
        return true;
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
