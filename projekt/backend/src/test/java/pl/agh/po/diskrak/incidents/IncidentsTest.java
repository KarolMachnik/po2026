package pl.agh.po.diskrak.incidents;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pl.agh.po.diskrak.fleet.DieselBus;
import pl.agh.po.diskrak.fleet.state.BrokenDownState;
import pl.agh.po.diskrak.fleet.state.InTransitState;
import pl.agh.po.diskrak.incidents.effect.CongestionSpikeEffect;
import pl.agh.po.diskrak.incidents.effect.PassengerSurgeEffect;
import pl.agh.po.diskrak.incidents.effect.PowerGridFailureEffect;
import pl.agh.po.diskrak.incidents.effect.TrackBlockageEffect;
import pl.agh.po.diskrak.incidents.effect.VehicleBreakdownEffect;
import pl.agh.po.diskrak.network.CityGraph;
import pl.agh.po.diskrak.network.Coordinates;
import pl.agh.po.diskrak.network.SegmentType;
import pl.agh.po.diskrak.network.StopNode;
import pl.agh.po.diskrak.network.TrackSegment;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;

class IncidentsTest {

    private static final UUID DISTRICT = UUID.randomUUID();

    private CityGraph graph;
    private StopNode bagatela;
    private StopNode kleparz;
    private StopNode dworzec;
    private StopNode mogilskie;
    private StopNode grzegorzeckie;
    private StopNode arena;
    private StopNode agh;
    private StopNode inwalidow;
    private TrackSegment bagatelaKleparz;
    private TrackSegment bagatelaDworzec;
    private TrackSegment mogilskieGrzegorzeckie;
    private TrackSegment aghInwalidow;
    private TrackSegment inwalidowKleparz;

    @BeforeEach
    void setUp() {
        graph = new CityGraph();
        bagatela = stop("Teatr Bagatela", 50.063454, 19.933007);
        kleparz = stop("Nowy Kleparz", 50.074244, 19.936072);
        dworzec = stop("Dworzec Główny Zachód", 50.067958, 19.944909);
        mogilskie = stop("Rondo Mogilskie", 50.065863, 19.959233);
        grzegorzeckie = stop("Rondo Grzegórzeckie", 50.057762, 19.958940);
        arena = stop("TAURON Arena Kraków Wieczysta", 50.071550, 19.983459);
        agh = stop("AGH / UR", 50.063555, 19.923750);
        inwalidow = stop("Plac Inwalidów", 50.069377, 19.926092);

        List.of(bagatela, kleparz, dworzec, mogilskie, grzegorzeckie, arena, agh, inwalidow)
                .forEach(graph::addNode);

        bagatelaKleparz = addSeg(bagatela, kleparz, SegmentType.TRAM_TRACK, 1.1, 30, true);
        bagatelaDworzec = addSeg(bagatela, dworzec, SegmentType.TRAM_TRACK, 1.0, 30, true);
        mogilskieGrzegorzeckie = addSeg(mogilskie, grzegorzeckie, SegmentType.TRAM_TRACK, 0.9, 35, true);
        addSeg(arena, mogilskie, SegmentType.MIXED_ROAD, 2.0, 40, false);
        aghInwalidow = addSeg(agh, inwalidow, SegmentType.BUS_LANE, 0.7, 35, false);
        inwalidowKleparz = addSeg(inwalidow, kleparz, SegmentType.BUS_LANE, 0.9, 35, false);
    }

    @Test
    void modularIncidentAppliesAndRevertsAllEffectsOnTickExpiration() {
        DieselBus bus = new DieselBus(UUID.randomUUID(), "DJ201", "Jelcz M121M", 90,
                new BigDecimal("180000.00"), new BigDecimal("12.00"), 2.5,
                agh.getCoordinates(), new InTransitState(), 240.0, "EURO_4");

        ModularIncident incident = new ModularIncident(UUID.randomUUID(), "Testowy incydent", "Opis",
                IncidentSeverity.HIGH, bagatela.getCoordinates(), 2);
        incident.addEffect(new TrackBlockageEffect(bagatelaKleparz.getId()));
        incident.addEffect(new CongestionSpikeEffect(aghInwalidow.getId(), 3.2));
        incident.addEffect(new PowerGridFailureEffect(List.of(mogilskieGrzegorzeckie.getId())));
        incident.addEffect(new PassengerSurgeEffect(bagatela.getId(), 120));
        incident.addEffect(new VehicleBreakdownEffect(bus));

        incident.activate(graph);
        assertTrue(incident.isActive());
        assertTrue(bagatelaKleparz.isBlocked());
        assertEquals(3.2, aghInwalidow.getCurrentCongestionFactor());
        assertFalse(mogilskieGrzegorzeckie.isHasPowerSupply());
        assertEquals(120, bagatela.getWaitingPassengers());
        assertInstanceOf(BrokenDownState.class, bus.getCurrentState());

        incident.tick(graph);
        assertTrue(incident.isActive());
        assertEquals(1, incident.getRemainingDurationTicks());

        incident.tick(graph);
        assertFalse(incident.isActive());
        assertFalse(bagatelaKleparz.isBlocked());
        assertEquals(1.0, aghInwalidow.getCurrentCongestionFactor());
        assertTrue(mogilskieGrzegorzeckie.isHasPowerSupply());
        assertInstanceOf(InTransitState.class, bus.getCurrentState());
    }

    @Test
    void scenarioGeneratorBuildsAllKrakowScenarios() {
        ScenarioGenerator generator = new ScenarioGenerator();

        ModularIncident dluga = generator.createScenario(ScenarioType.DLUGA_TRAM_BLOCKAGE, graph);
        dluga.activate(graph);
        assertTrue(bagatelaKleparz.isBlocked());
        assertEquals(2.2, bagatelaKleparz.getCurrentCongestionFactor());
        dluga.resolve(graph);

        ModularIncident basztowa = generator.createScenario(ScenarioType.BASZTOWA_RAIL_BUCKLING, graph);
        basztowa.activate(graph);
        assertEquals(IncidentSeverity.CRITICAL, basztowa.getSeverity());
        assertTrue(bagatelaDworzec.isBlocked());
        assertEquals(350, bagatela.getWaitingPassengers());
        basztowa.resolve(graph);

        ModularIncident mogilskieFail = generator.createScenario(ScenarioType.MOGILSKIE_POWER_FAILURE, graph);
        mogilskieFail.activate(graph);
        assertFalse(mogilskieGrzegorzeckie.isHasPowerSupply());
        mogilskieFail.resolve(graph);

        ModularIncident arenaConcert = generator.createScenario(ScenarioType.TAURON_ARENA_CONCERT, graph);
        arenaConcert.activate(graph);
        assertEquals(1800, arena.getWaitingPassengers());
        arenaConcert.resolve(graph);

        ModularIncident aleje = generator.createScenario(ScenarioType.ALEJE_BUS_BUNCHING, graph);
        aleje.activate(graph);
        assertEquals(3.9, aghInwalidow.getCurrentCongestionFactor());
        assertEquals(3.9, inwalidowKleparz.getCurrentCongestionFactor());
        aleje.resolve(graph);
        assertEquals(1.0, aghInwalidow.getCurrentCongestionFactor());
    }

    private StopNode stop(String name, double lat, double lng) {
        return new StopNode(UUID.randomUUID(), name, DISTRICT, new Coordinates(lat, lng), false, false, false, BigDecimal.ZERO);
    }

    private TrackSegment addSeg(StopNode a, StopNode b, SegmentType type, double km, double speed, boolean powered) {
        TrackSegment seg = new TrackSegment(UUID.randomUUID(), a, b, type, km, speed, 1.0, false, powered);
        graph.addSegment(seg);
        return seg;
    }
}
