package pl.agh.po.diskrak.staff;

import pl.agh.po.diskrak.staff.trait.CalmVeteranTrait;
import pl.agh.po.diskrak.staff.trait.DriverTrait;
import pl.agh.po.diskrak.staff.trait.EcoDriverTrait;
import pl.agh.po.diskrak.staff.trait.SpeedsterTrait;
import pl.agh.po.diskrak.staff.trait.StrictUnionistTrait;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.EnumSet;
import java.util.List;
import java.util.Objects;
import java.util.Random;
import java.util.Set;
import java.util.UUID;

public class DriverGenerator {

    private static final List<String> FIRST_NAMES = List.of(
            "Marek", "Krzysztof", "Piotr", "Anna", "Katarzyna",
            "Tomasz", "Jan", "Michał", "Agnieszka", "Paweł"
    );

    private static final List<String> LAST_NAMES = List.of(
            "Nowak", "Wójcik", "Kowalczyk", "Mazur", "Krawczyk",
            "Zając", "Król", "Wieczorek", "Wróbel", "Stępień"
    );

    private final Random random;
    private int employeeCounter = 1000;

    public DriverGenerator() {
        this(new Random());
    }

    public DriverGenerator(Random random) {
        this.random = Objects.requireNonNull(random, "random");
    }

    public Driver generateRandomDriver() {
        String firstName = FIRST_NAMES.get(random.nextInt(FIRST_NAMES.size()));
        String lastName = LAST_NAMES.get(random.nextInt(LAST_NAMES.size()));
        int age = 22 + random.nextInt(39);
        BigDecimal hourlyWage = BigDecimal.valueOf(35 + random.nextInt(24)).setScale(2, RoundingMode.HALF_UP);
        int codeNumber = employeeCounter++;
        String employeeCode = "MPK-" + codeNumber;
        String avatarSeed = firstName.toLowerCase() + "-" + lastName.toLowerCase() + "-" + codeNumber;

        return new Driver(
                UUID.randomUUID(),
                employeeCode,
                firstName,
                lastName,
                age,
                avatarSeed,
                hourlyWage,
                randomLicenses(),
                randomTrait(),
                new ShiftTimeTracker(),
                0,
                0,
                DriverState.RESTING,
                null
        );
    }

    private Set<LicenseType> randomLicenses() {
        int roll = random.nextInt(4);
        return switch (roll) {
            case 0 -> EnumSet.of(LicenseType.TRAM);
            case 1 -> EnumSet.of(LicenseType.BUS);
            case 2 -> EnumSet.of(LicenseType.BUS, LicenseType.ARTICULATED_BUS);
            default -> EnumSet.allOf(LicenseType.class);
        };
    }

    private DriverTrait randomTrait() {
        return switch (random.nextInt(4)) {
            case 0 -> new EcoDriverTrait();
            case 1 -> new SpeedsterTrait();
            case 2 -> new CalmVeteranTrait();
            default -> new StrictUnionistTrait();
        };
    }
}
