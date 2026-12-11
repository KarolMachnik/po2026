package pl.agh.po.diskrak.incidents.effect;

import pl.agh.po.diskrak.network.CityGraph;
import pl.agh.po.diskrak.network.TrackSegment;

import java.util.Objects;
import java.util.UUID;

public class TrackBlockageEffect implements IncidentEffect {

    private final UUID targetSegmentId;
    private boolean previousBlockedState;
    private String segmentLabel;

    public TrackBlockageEffect(UUID targetSegmentId) {
        this.targetSegmentId = Objects.requireNonNull(targetSegmentId, "targetSegmentId");
    }

    @Override
    public void applyEffect(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        TrackSegment segment = graph.findSegment(targetSegmentId)
                .orElseThrow(() -> new IllegalArgumentException("Nie znaleziono odcinka o id " + targetSegmentId));
        this.previousBlockedState = segment.isBlocked();
        this.segmentLabel = segment.getFromNode().getName() + " -> " + segment.getToNode().getName();
        segment.setBlocked(true);
    }

    @Override
    public void revertEffect(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        graph.findSegment(targetSegmentId).ifPresent(segment -> segment.setBlocked(previousBlockedState));
    }

    @Override
    public String getEffectDescription() {
        String target = segmentLabel != null ? segmentLabel : targetSegmentId.toString();
        return "Całkowita blokada przejazdu na odcinku: " + target;
    }

    public UUID getTargetSegmentId() {
        return targetSegmentId;
    }
}
