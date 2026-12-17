package pl.agh.po.diskrak.fleet;

import pl.agh.po.diskrak.fleet.state.InDepotReserveState;
import pl.agh.po.diskrak.network.Coordinates;
import pl.agh.po.diskrak.network.Depot;

import java.math.BigDecimal;
import java.util.Objects;
import java.util.UUID;

public class VehicleFactory {

    private int counter = 0;

    public Vehicle purchaseAndCreateVehicle(String modelCode, Depot targetDepot, BudgetManager budget) {
        Objects.requireNonNull(modelCode, "modelCode");
        Objects.requireNonNull(targetDepot, "targetDepot");
        Objects.requireNonNull(budget, "budget");

        if (!targetDepot.canAcceptVehicle()) {
            throw new IllegalStateException("Zajezdnia " + targetDepot.getName() + " jest pełna");
        }

        String sideNumber = "RG" + (900 + counter);
        Coordinates startPos = targetDepot.getCoordinates();
        Vehicle vehicle = createVehicle(modelCode, sideNumber, startPos);

        budget.spend(vehicle.getPurchasePrice(), "Zakup pojazdu " + vehicle.getModelName());
        targetDepot.parkVehicle(vehicle.getId());
        counter++;
        return vehicle;
    }

    private Vehicle createVehicle(String modelCode, String sideNumber, Coordinates position) {
        UUID id = UUID.randomUUID();
        InDepotReserveState initialState = new InDepotReserveState();

        return switch (modelCode) {
            case "LAJKONIK" -> new Tram(
                    id,
                    sideNumber,
                    "Stadler Tango Lajkonik II",
                    226,
                    new BigDecimal("9500000.00"),
                    new BigDecimal("14.50"),
                    9.5,
                    position,
                    initialState,
                    true,
                    Tram.DEFAULT_AUTONOMOUS_RANGE_KM,
                    3.2
            );
            case "KRAKOWIAK" -> new Tram(
                    id,
                    sideNumber,
                    "PESA 2014N Krakowiak",
                    300,
                    new BigDecimal("11200000.00"),
                    new BigDecimal("18.20"),
                    8.8,
                    position,
                    initialState,
                    false,
                    0.0,
                    4.5
            );
            case "SOLARIS_E18" -> new ElectricBus(
                    id,
                    sideNumber,
                    "Solaris Urbino 18 Electric",
                    130,
                    new BigDecimal("3400000.00"),
                    new BigDecimal("9.80"),
                    9.8,
                    position,
                    initialState,
                    300.0,
                    100.0,
                    1.6
            );
            case "JELCZ_DIESEL" -> new DieselBus(
                    id,
                    sideNumber,
                    "Jelcz M121M",
                    90,
                    new BigDecimal("180000.00"),
                    new BigDecimal("12.00"),
                    2.5,
                    position,
                    initialState,
                    240.0,
                    240.0,
                    "EURO_4",
                    0.42
            );
            default -> throw new IllegalArgumentException("Nieznany kod modelu pojazdu: " + modelCode);
        };
    }
}
