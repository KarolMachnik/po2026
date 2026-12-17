package pl.agh.po.diskrak.incidents.effect;

import pl.agh.po.diskrak.network.CityGraph;
import pl.agh.po.diskrak.network.StopNode;

import java.util.Objects;
import java.util.UUID;

public class PassengerSurgeEffect implements IncidentEffect {

    private final UUID stopNodeId;
    private final int extraPassengers;
    private String stopName;

    public PassengerSurgeEffect(UUID stopNodeId, int extraPassengers) {
        this.stopNodeId = Objects.requireNonNull(stopNodeId, "stopNodeId");
        if (extraPassengers <= 0) {
            throw new IllegalArgumentException("Liczba dodatkowych pasażerów musi być dodatnia: " + extraPassengers);
        }
        this.extraPassengers = extraPassengers;
    }

    @Override
    public void applyEffect(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        StopNode stop = graph.getNode(stopNodeId)
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono przystanku o id " + stopNodeId));
        this.stopName = stop.getName();
        stop.addPassengers(extraPassengers);
    }

    @Override
    public void revertEffect(CityGraph graph) {
        // Pasażerowie pojawili się na przystanku i muszą zostać obsłużeni przez tabor.
    }

    @Override
    public String getEffectDescription() {
        String target = stopName != null ? stopName : stopNodeId.toString();
        return "Napływ " + extraPassengers + " pasażerów na przystanek: " + target;
    }

    public UUID getStopNodeId() {
        return stopNodeId;
    }

    public int getExtraPassengers() {
        return extraPassengers;
    }
}
