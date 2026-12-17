package pl.agh.po.diskrak.fleet;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import pl.agh.po.diskrak.fleet.state.BrokenDownState;
import pl.agh.po.diskrak.fleet.state.ChargingState;
import pl.agh.po.diskrak.fleet.state.DelayedState;
import pl.agh.po.diskrak.fleet.state.InDepotReserveState;
import pl.agh.po.diskrak.fleet.state.InTransitState;
import pl.agh.po.diskrak.network.Coordinates;
import pl.agh.po.diskrak.network.Depot;
import pl.agh.po.diskrak.network.SegmentType;
import pl.agh.po.diskrak.network.StopNode;
import pl.agh.po.diskrak.network.TrackSegment;

import java.math.BigDecimal;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FleetTest {

    private static final UUID DISTRICT_ID = UUID.randomUUID();

    private StopNode stopA;
    private StopNode stopB;
    private Depot depot;
    private TrackSegment tramPowered;
    private TrackSegment tramUnpoweredShort;
    private TrackSegment tramUnpoweredLong;
    private TrackSegment busLane;
    private TrackSegment mixedRoad;
    private TrackSegment blockedMixed;

    @BeforeEach
    void setUp() {
        stopA = new StopNode(UUID.randomUUID(), "Teatr Bagatela", DISTRICT_ID,
                new Coordinates(50.0635, 19.9330), false, false, false, BigDecimal.ZERO);
        stopB = new StopNode(UUID.randomUUID(), "Basztowa LOT", DISTRICT_ID,
                new Coordinates(50.0659, 19.9422), false, false, false, BigDecimal.ZERO);
        depot = new Depot(UUID.randomUUID(), "Zajezdnia Podgórze", DISTRICT_ID,
                new Coordinates(50.0215, 19.9352), true, 10);

        tramPowered = new TrackSegment(UUID.randomUUID(), stopA, stopB, SegmentType.TRAM_TRACK, 0.8, 30, 1.0, false, true);
        tramUnpoweredShort = new TrackSegment(UUID.randomUUID(), stopA, stopB, SegmentType.TRAM_TRACK, 1.5, 30, 1.0, false, false);
        tramUnpoweredLong = new TrackSegment(UUID.randomUUID(), stopA, stopB, SegmentType.TRAM_TRACK, 4.0, 30, 1.0, false, false);
        busLane = new TrackSegment(UUID.randomUUID(), stopA, stopB, SegmentType.BUS_LANE, 1.2, 40, 1.0, false, false);
        mixedRoad = new TrackSegment(UUID.randomUUID(), stopA, stopB, SegmentType.MIXED_ROAD, 1.0, 35, 1.0, false, true);
        blockedMixed = new TrackSegment(UUID.randomUUID(), stopA, stopB, SegmentType.MIXED_ROAD, 1.0, 35, 1.0, true, true);
    }

    @Test
    void tramTraversalRespectsPowerSupplyAndAutonomousBattery() {
        BudgetManager richBudget = new BudgetManager(new BigDecimal("30000000.00"));
        VehicleFactory factory = new VehicleFactory();

        Tram lajkonik = (Tram) factory.purchaseAndCreateVehicle("LAJKONIK", depot, richBudget);
        Tram krakowiak = (Tram) factory.purchaseAndCreateVehicle("KRAKOWIAK", depot, richBudget);

        assertTrue(lajkonik.canTraverse(tramPowered));
        assertTrue(lajkonik.canTraverse(tramUnpoweredShort));
        assertFalse(lajkonik.canTraverse(tramUnpoweredLong));
        assertTrue(lajkonik.canTraverse(mixedRoad));
        assertFalse(lajkonik.canTraverse(busLane));
        assertFalse(lajkonik.canTraverse(blockedMixed));

        assertTrue(krakowiak.canTraverse(tramPowered));
        assertFalse(krakowiak.canTraverse(tramUnpoweredShort));
        assertFalse(krakowiak.canTraverse(busLane));
    }

    @Test
    void electricBusTraversalConsumptionAndCharging() {
        ElectricBus bus = new ElectricBus(UUID.randomUUID(), "DN001", "Solaris Urbino 18 Electric",
                130, new BigDecimal("3400000.00"), new BigDecimal("9.80"), 9.8,
                stopA.getCoordinates(), new InTransitState(), 100.0, 10.0, 2.0);

        assertFalse(bus.canTraverse(tramPowered));
        assertTrue(bus.canTraverse(busLane));
        assertTrue(bus.canTraverse(mixedRoad));
        assertFalse(bus.canTraverse(blockedMixed));

        bus.consumeEnergyOrFuel(3.0, 1.0);
        assertEquals(4.0, bus.getEnergyLevelPercent(), 1e-6);
        assertFalse(bus.canTraverse(busLane));

        bus.chargeAtPantograph(20);
        assertEquals(34.0, bus.getEnergyLevelPercent(), 1e-6);
        assertTrue(bus.canTraverse(busLane));

        bus.chargeAtPantograph(100);
        assertEquals(100.0, bus.getEnergyLevelPercent(), 1e-6);
    }

    @Test
    void dieselBusTraversalAndFuelConsumption() {
        DieselBus bus = new DieselBus(UUID.randomUUID(), "DJ101", "Jelcz M121M",
                90, new BigDecimal("180000.00"), new BigDecimal("12.00"), 2.5,
                stopA.getCoordinates(), new InTransitState(), 240.0, 3.0, "EURO_4", 0.5);

        assertFalse(bus.canTraverse(tramPowered));
        assertTrue(bus.canTraverse(busLane));
        assertTrue(bus.canTraverse(mixedRoad));

        bus.consumeEnergyOrFuel(2.0, 2.0);
        assertEquals(1.0, bus.getFuelLevelLiters(), 1e-6);
        assertFalse(bus.canTraverse(busLane));
    }

    @Test
    void passengerBoardingAndAlightingRespectsCapacity() {
        DieselBus bus = new DieselBus(UUID.randomUUID(), "DJ102", "Jelcz M121M",
                90, new BigDecimal("180000.00"), new BigDecimal("12.00"), 2.5,
                stopA.getCoordinates(), new InTransitState(), 240.0, "EURO_4");

        assertEquals(60, bus.boardPassengers(60));
        assertEquals(30, bus.boardPassengers(50));
        assertEquals(90, bus.getCurrentPassengers());

        bus.alightPassengers(0.5);
        assertEquals(45, bus.getCurrentPassengers());
    }

    @Test
    void vehicleStatesExposeMovementAndDepotAvailability() {
        InDepotReserveState reserve = new InDepotReserveState();
        InTransitState transit = new InTransitState();
        DelayedState delayed = new DelayedState();
        ChargingState charging = new ChargingState();
        BrokenDownState broken = new BrokenDownState();

        assertTrue(reserve.isAvailableInDepot());
        assertFalse(reserve.canMoveInTick());

        assertTrue(transit.canMoveInTick());
        assertFalse(transit.isAvailableInDepot());

        assertTrue(delayed.canMoveInTick());
        assertFalse(delayed.isAvailableInDepot());

        assertFalse(charging.canMoveInTick());
        assertFalse(charging.isAvailableInDepot());

        assertFalse(broken.canMoveInTick());
        assertEquals("#ef4444", broken.getBadgeColorHex());
    }

    @Test
    void budgetManagerAndVehicleFactoryEnforceFundsAndDepotCapacity() {
        BudgetManager budget = new BudgetManager();
        assertEquals(new BigDecimal("2500000.00"), budget.getCurrentBalance());

        VehicleFactory factory = new VehicleFactory();
        Vehicle jelcz = factory.purchaseAndCreateVehicle("JELCZ_DIESEL", depot, budget);
        assertInstanceOf(DieselBus.class, jelcz);
        assertEquals("RG900", jelcz.getSideNumber());
        assertEquals(new BigDecimal("2320000.00"), budget.getCurrentBalance());
        assertEquals(1, depot.getParkedVehicleIds().size());
        assertTrue(jelcz.getCurrentState().isAvailableInDepot());

        assertThrows(IllegalStateException.class,
                () -> factory.purchaseAndCreateVehicle("SOLARIS_E18", depot, budget));
        assertEquals(1, depot.getParkedVehicleIds().size());

        budget.addRevenue(new BigDecimal("2000000.00"), "Dotacja");
        Vehicle solaris = factory.purchaseAndCreateVehicle("SOLARIS_E18", depot, budget);
        assertInstanceOf(ElectricBus.class, solaris);
        assertEquals("RG901", solaris.getSideNumber());
        assertEquals(new BigDecimal("920000.00"), budget.getCurrentBalance());
        assertEquals(2, depot.getParkedVehicleIds().size());

        assertThrows(IllegalArgumentException.class,
                () -> factory.purchaseAndCreateVehicle("UNKNOWN", depot, budget));
    }
}
