package pl.agh.po.diskrak.incidents;

import pl.agh.po.diskrak.incidents.effect.CongestionSpikeEffect;
import pl.agh.po.diskrak.incidents.effect.PassengerSurgeEffect;
import pl.agh.po.diskrak.incidents.effect.PowerGridFailureEffect;
import pl.agh.po.diskrak.incidents.effect.TrackBlockageEffect;
import pl.agh.po.diskrak.network.CityGraph;
import pl.agh.po.diskrak.network.Coordinates;
import pl.agh.po.diskrak.network.SegmentType;
import pl.agh.po.diskrak.network.StopNode;
import pl.agh.po.diskrak.network.TrackSegment;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public class ScenarioGenerator {

    public ModularIncident createScenario(ScenarioType type, CityGraph graph) {
        Objects.requireNonNull(type, "type");
        Objects.requireNonNull(graph, "graph");
        if (graph.getNodes().isEmpty() || graph.getSegments().isEmpty()) {
            throw new IllegalStateException("Graf miasta nie zawiera przystanków ani odcinków");
        }

        return switch (type) {
            case DLUGA_TRAM_BLOCKAGE -> createDlugaBlockage(graph);
            case BASZTOWA_RAIL_BUCKLING -> createBasztowaRailBuckling(graph);
            case MOGILSKIE_POWER_FAILURE -> createMogilskiePowerFailure(graph);
            case TAURON_ARENA_CONCERT -> createTauronArenaConcert(graph);
            case ALEJE_BUS_BUNCHING -> createAlejeBusBunching(graph);
        };
    }

    private ModularIncident createDlugaBlockage(CityGraph graph) {
        StopNode bagatela = findStopOrFallback(graph, "Teatr Bagatela");
        StopNode kleparz = findStopOrFallback(graph, "Nowy Kleparz", "Stary Kleparz");
        TrackSegment target = findSegmentBetween(graph, bagatela, kleparz, SegmentType.TRAM_TRACK);

        ModularIncident incident = new ModularIncident(
                UUID.randomUUID(),
                "Klątwa ulicy Długiej",
                "Źle zaparkowany samochód zablokował torowisko na ul. Długiej między Teatrem Bagatela a Nowym Kleparzem.",
                IncidentSeverity.HIGH,
                target.getFromNode().getCoordinates(),
                60
        );
        incident.addEffect(new TrackBlockageEffect(target.getId()));
        incident.addEffect(new CongestionSpikeEffect(target.getId(), 2.2));
        return incident;
    }

    private ModularIncident createBasztowaRailBuckling(CityGraph graph) {
        StopNode bagatela = findStopOrFallback(graph, "Teatr Bagatela");
        StopNode dworzec = findStopOrFallback(graph, "Dworzec Główny Zachód", "Dworzec Główny", "Basztowa LOT");
        TrackSegment target = findSegmentBetween(graph, bagatela, dworzec, SegmentType.TRAM_TRACK);

        ModularIncident incident = new ModularIncident(
                UUID.randomUUID(),
                "Wybrzuszenie szyny na ul. Basztowej (34°C)",
                "Wysoka temperatura doprowadziła do wybrzuszenia torowiska na ul. Basztowej. Ruch tramwajowy wstrzymany.",
                IncidentSeverity.CRITICAL,
                bagatela.getCoordinates(),
                120
        );
        incident.addEffect(new TrackBlockageEffect(target.getId()));
        incident.addEffect(new PassengerSurgeEffect(bagatela.getId(), 350));
        return incident;
    }

    private ModularIncident createMogilskiePowerFailure(CityGraph graph) {
        StopNode mogilskie = findStopOrFallback(graph, "Rondo Mogilskie");
        StopNode grzegorzeckie = findStopOrFallback(graph, "Rondo Grzegórzeckie");

        Set<UUID> affectedIds = new LinkedHashSet<>();
        collectTramSegments(graph, mogilskie, affectedIds);
        collectTramSegments(graph, grzegorzeckie, affectedIds);
        if (affectedIds.isEmpty()) {
            affectedIds.add(graph.getSegments().get(0).getId());
        }

        ModularIncident incident = new ModularIncident(
                UUID.randomUUID(),
                "Awaria podstacji trakcyjnej Rondo Mogilskie",
                "Brak napięcia w sieci trakcyjnej wokół Ronda Mogilskiego i Grzegórzeckiego. Przejadą tylko Lajkoniki z baterią.",
                IncidentSeverity.CRITICAL,
                mogilskie.getCoordinates(),
                90
        );
        incident.addEffect(new PowerGridFailureEffect(new ArrayList<>(affectedIds)));
        return incident;
    }

    private ModularIncident createTauronArenaConcert(CityGraph graph) {
        StopNode arena = findStopOrFallback(graph, "TAURON Arena Kraków Wieczysta", "TAURON Arena Kraków", "Tauron Arena");
        TrackSegment adjacent = graph.getOutgoingSegments(arena).stream()
                .filter(s -> s.getType() != SegmentType.TRAM_TRACK)
                .findFirst()
                .orElseGet(() -> graph.getOutgoingSegments(arena).stream()
                        .findFirst()
                        .orElse(graph.getSegments().get(0)));

        ModularIncident incident = new ModularIncident(
                UUID.randomUUID(),
                "Koniec koncertu w Tauron Arenie Kraków",
                "Tłum uczestników opuszcza halę, powodując gwałtowny napływ pasażerów i zator na drogach dojazdowych.",
                IncidentSeverity.MEDIUM,
                arena.getCoordinates(),
                45
        );
        incident.addEffect(new PassengerSurgeEffect(arena.getId(), 1800));
        incident.addEffect(new CongestionSpikeEffect(adjacent.getId(), 2.8));
        return incident;
    }

    private ModularIncident createAlejeBusBunching(CityGraph graph) {
        StopNode agh = findStopOrFallback(graph, "AGH / UR");
        StopNode inwalidow = findStopOrFallback(graph, "Plac Inwalidów");
        StopNode kleparz = findStopOrFallback(graph, "Nowy Kleparz");

        Set<UUID> segmentIds = new LinkedHashSet<>();
        segmentIds.add(findSegmentBetween(graph, agh, inwalidow, SegmentType.BUS_LANE).getId());
        segmentIds.add(findSegmentBetween(graph, inwalidow, kleparz, SegmentType.BUS_LANE).getId());

        Coordinates epicentrum = inwalidow.getCoordinates();
        ModularIncident incident = new ModularIncident(
                UUID.randomUUID(),
                "Paraliż i stadne kursowanie na Alejach",
                "Zator na Alejach Trzech Wieszczów pomiędzy AGH/UR, Placem Inwalidów i Nowym Kleparzem.",
                IncidentSeverity.HIGH,
                epicentrum,
                75
        );
        for (UUID segmentId : segmentIds) {
            incident.addEffect(new CongestionSpikeEffect(segmentId, 3.9));
        }
        return incident;
    }

    private StopNode findStopOrFallback(CityGraph graph, String... candidates) {
        for (String candidate : candidates) {
            Optional<StopNode> exact = graph.getNodes().values().stream()
                    .filter(node -> node.getName().equalsIgnoreCase(candidate))
                    .findFirst();
            if (exact.isPresent()) {
                return exact.get();
            }
        }
        for (String candidate : candidates) {
            String needle = candidate.toLowerCase(Locale.ROOT);
            Optional<StopNode> partial = graph.getNodes().values().stream()
                    .filter(node -> node.getName().toLowerCase(Locale.ROOT).contains(needle))
                    .findFirst();
            if (partial.isPresent()) {
                return partial.get();
            }
        }
        return graph.getNodes().values().iterator().next();
    }

    private TrackSegment findSegmentBetween(CityGraph graph, StopNode from, StopNode to, SegmentType preferredType) {
        if (!from.equals(to)) {
            Optional<TrackSegment> direct = graph.getOutgoingSegments(from).stream()
                    .filter(s -> s.getToNode().equals(to))
                    .filter(s -> preferredType == null || s.getType() == preferredType)
                    .findFirst();
            if (direct.isPresent()) {
                return direct.get();
            }
            List<TrackSegment> path = graph.findShortestPath(from, to,
                    s -> preferredType == null || s.getType() == preferredType);
            if (!path.isEmpty()) {
                return path.get(0);
            }
            List<TrackSegment> anyPath = graph.findShortestPath(from, to, s -> true);
            if (!anyPath.isEmpty()) {
                return anyPath.get(0);
            }
        }
        return graph.getOutgoingSegments(from).stream()
                .filter(s -> preferredType == null || s.getType() == preferredType)
                .findFirst()
                .orElse(graph.getSegments().get(0));
    }

    private void collectTramSegments(CityGraph graph, StopNode hub, Set<UUID> targetIds) {
        for (TrackSegment segment : graph.getSegments()) {
            boolean touchesHub = segment.getFromNode().equals(hub) || segment.getToNode().equals(hub);
            if (touchesHub && segment.getType() == SegmentType.TRAM_TRACK) {
                targetIds.add(segment.getId());
            }
        }
    }
}
