package pl.agh.po.diskrak.fleet.state;

public interface VehicleState {

    String getStateName();

    String getBadgeColorHex();

    boolean canMoveInTick();

    boolean isAvailableInDepot();
}
