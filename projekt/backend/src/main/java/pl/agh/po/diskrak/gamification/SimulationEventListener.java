package pl.agh.po.diskrak.gamification;

public interface SimulationEventListener {

    void onDispatchEvent(District district, DispatchEventType eventType, double baseDelta);
}
