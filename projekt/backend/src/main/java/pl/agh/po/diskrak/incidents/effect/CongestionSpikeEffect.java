package pl.agh.po.diskrak.incidents.effect;

import pl.agh.po.diskrak.network.CityGraph;
import pl.agh.po.diskrak.network.TrackSegment;

import java.util.Objects;
import java.util.UUID;

public class CongestionSpikeEffect implements IncidentEffect {

    private final UUID segmentId;
    private final double congestionMultiplier;
    private double originalCongestionFactor = 1.0;
    private String segmentLabel;

    public CongestionSpikeEffect(UUID segmentId, double congestionMultiplier) {
        this.segmentId = Objects.requireNonNull(segmentId, "segmentId");
        if (congestionMultiplier < 1.0) {
            throw new IllegalArgumentException("Mnożnik korka nie może być mniejszy niż 1.0: " + congestionMultiplier);
        }
        this.congestionMultiplier = congestionMultiplier;
    }

    @Override
    public void applyEffect(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        TrackSegment segment = graph.findSegment(segmentId)
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono odcinka o id " + segmentId));
        this.originalCongestionFactor = segment.getCurrentCongestionFactor();
        this.segmentLabel = segment.getFromNode().getName() + " -> " + segment.getToNode().getName();
        segment.setCurrentCongestionFactor(congestionMultiplier);
    }

    @Override
    public void revertEffect(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        graph.findSegment(segmentId)
                .ifPresent(segment -> segment.setCurrentCongestionFactor(originalCongestionFactor));
    }

    @Override
    public String getEffectDescription() {
        String target = segmentLabel != null ? segmentLabel : segmentId.toString();
        return String.format("Wzrost zatłoczenia (x%.1f) na odcinku: %s", congestionMultiplier, target);
    }

    public UUID getSegmentId() {
        return segmentId;
    }

    public double getCongestionMultiplier() {
        return congestionMultiplier;
    }
}
