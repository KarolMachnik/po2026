package pl.agh.po.diskrak.incidents.effect;

import pl.agh.po.diskrak.fleet.Vehicle;
import pl.agh.po.diskrak.fleet.state.BrokenDownState;
import pl.agh.po.diskrak.fleet.state.InTransitState;
import pl.agh.po.diskrak.fleet.state.VehicleState;
import pl.agh.po.diskrak.network.CityGraph;

import java.util.Objects;

public class VehicleBreakdownEffect implements IncidentEffect {

    private final Vehicle targetVehicle;
    private VehicleState previousState;

    public VehicleBreakdownEffect(Vehicle targetVehicle) {
        this.targetVehicle = Objects.requireNonNull(targetVehicle, "targetVehicle");
    }

    @Override
    public void applyEffect(CityGraph graph) {
        this.previousState = targetVehicle.getCurrentState();
        targetVehicle.changeState(new BrokenDownState());
    }

    @Override
    public void revertEffect(CityGraph graph) {
        VehicleState restore = (previousState != null && !(previousState instanceof BrokenDownState))
                ? previousState
                : new InTransitState();
        targetVehicle.changeState(restore);
    }

    @Override
    public String getEffectDescription() {
        return "Awaria pojazdu " + targetVehicle.getSideNumber() + " (" + targetVehicle.getModelName() + ")";
    }

    public Vehicle getTargetVehicle() {
        return targetVehicle;
    }
}
