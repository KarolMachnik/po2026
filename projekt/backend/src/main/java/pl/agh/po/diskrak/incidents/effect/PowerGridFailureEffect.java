package pl.agh.po.diskrak.incidents.effect;

import pl.agh.po.diskrak.network.CityGraph;
import pl.agh.po.diskrak.network.TrackSegment;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

public class PowerGridFailureEffect implements IncidentEffect {

    private final List<UUID> segmentIds;
    private final Map<UUID, Boolean> previousPowerStates = new HashMap<>();

    public PowerGridFailureEffect(List<UUID> segmentIds) {
        Objects.requireNonNull(segmentIds, "segmentIds");
        this.segmentIds = List.copyOf(segmentIds);
    }

    @Override
    public void applyEffect(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        previousPowerStates.clear();
        for (UUID segmentId : segmentIds) {
            graph.findSegment(segmentId).ifPresent(segment -> {
                previousPowerStates.put(segmentId, segment.isHasPowerSupply());
                segment.setHasPowerSupply(false);
            });
        }
    }

    @Override
    public void revertEffect(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        for (UUID segmentId : segmentIds) {
            graph.findSegment(segmentId).ifPresent(segment -> {
                boolean restore = previousPowerStates.getOrDefault(segmentId, true);
                segment.setHasPowerSupply(restore);
            });
        }
    }

    @Override
    public String getEffectDescription() {
        return "Zanik napięcia w sieci trakcyjnej na " + segmentIds.size() + " odcinkach";
    }

    public List<UUID> getSegmentIds() {
        return segmentIds;
    }
}
