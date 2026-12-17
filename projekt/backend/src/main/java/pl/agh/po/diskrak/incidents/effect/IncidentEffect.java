package pl.agh.po.diskrak.incidents.effect;

import pl.agh.po.diskrak.network.CityGraph;

public interface IncidentEffect {

    void applyEffect(CityGraph graph);

    void revertEffect(CityGraph graph);

    String getEffectDescription();
}
