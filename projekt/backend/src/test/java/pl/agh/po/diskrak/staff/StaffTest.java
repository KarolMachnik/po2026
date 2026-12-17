package pl.agh.po.diskrak.staff;

import org.junit.jupiter.api.Test;
import pl.agh.po.diskrak.staff.dto.DriverCardDTO;
import pl.agh.po.diskrak.staff.trait.CalmVeteranTrait;
import pl.agh.po.diskrak.staff.trait.EcoDriverTrait;
import pl.agh.po.diskrak.staff.trait.SpeedsterTrait;
import pl.agh.po.diskrak.staff.trait.StrictUnionistTrait;

import java.math.BigDecimal;
import java.util.EnumSet;
import java.util.Random;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StaffTest {

    @Test
    void shiftTimeTrackerEnforcesContinuousAndDailyLimits() {
        ShiftTimeTracker tracker = new ShiftTimeTracker();
        tracker.recordDriving(250);
        assertTrue(tracker.isApproachingLimit());
        assertFalse(tracker.requiresImmediateBreak());

        tracker.recordDriving(20);
        assertTrue(tracker.requiresImmediateBreak());
        assertEquals(45, tracker.getMandatoryBreakRemainingMinutes());

        tracker.recordBreak(20);
        assertEquals(25, tracker.getMandatoryBreakRemainingMinutes());
        assertEquals(270, tracker.getContinuousDrivingMinutes());

        tracker.recordBreak(25);
        assertEquals(0, tracker.getMandatoryBreakRemainingMinutes());
        assertEquals(0, tracker.getContinuousDrivingMinutes());

        tracker.recordDriving(220);
        assertTrue(tracker.isInOvertime());
        assertFalse(tracker.isHardLimitExceeded());

        tracker.recordDriving(120);
        assertTrue(tracker.isHardLimitExceeded());
    }

    @Test
    void driverTraitsProvideExpectedMultipliers() {
        EcoDriverTrait eco = new EcoDriverTrait();
        assertEquals(0.85, eco.getEnergyConsumptionMultiplier());
        assertTrue(eco.allowsOvertimeWork());

        SpeedsterTrait speedster = new SpeedsterTrait();
        assertEquals(1.20, speedster.getEnergyConsumptionMultiplier());
        assertEquals(1.18, speedster.getSpeedMultiplier());
        assertEquals(1.15, speedster.getStressGainMultiplier());

        CalmVeteranTrait veteran = new CalmVeteranTrait();
        assertEquals(0.50, veteran.getStressGainMultiplier());

        StrictUnionistTrait unionist = new StrictUnionistTrait();
        assertEquals(0.90, unionist.getStressGainMultiplier());
        assertFalse(unionist.allowsOvertimeWork());
    }

    @Test
    void unionistRefusesOvertimeWhileNormalDriverEntersOvertime() {
        Driver unionist = new Driver(UUID.randomUUID(), "MPK-1042", "Marek", "Nowak", 45,
                "seed", new BigDecimal("45.00"), EnumSet.of(LicenseType.TRAM),
                new StrictUnionistTrait(), new ShiftTimeTracker(), 0, 0, DriverState.ON_DUTY_DRIVING, null);

        Driver veteran = new Driver(UUID.randomUUID(), "MPK-1043", "Anna", "Wójcik", 38,
                "seed2", new BigDecimal("48.00"), EnumSet.of(LicenseType.BUS),
                new CalmVeteranTrait(), new ShiftTimeTracker(), 0, 0, DriverState.ON_DUTY_DRIVING, null);

        unionist.updateWorkTick(240);
        unionist.updateWorkTick(250);
        assertEquals(DriverState.REFUSED_TO_WORK, unionist.getCurrentState());
        assertFalse(unionist.canContinueDriving());

        veteran.updateWorkTick(240);
        veteran.updateWorkTick(250);
        assertEquals(DriverState.OVERTIME, veteran.getCurrentState());
        assertTrue(veteran.canContinueDriving());

        DriverCardDTO dto = veteran.toDriverCardDTO();
        assertEquals("MPK-1043", dto.employeeCode());
        assertEquals("Oaza Spokoju", dto.traitName());
        assertEquals(490, dto.totalShiftMinutesToday());
    }

    @Test
    void driverGeneratorProducesValidDriversInExpectedRanges() {
        DriverGenerator generator = new DriverGenerator(new Random(42));
        for (int i = 0; i < 20; i++) {
            Driver driver = generator.generateRandomDriver();
            assertNotNull(driver.getId());
            assertTrue(driver.getEmployeeCode().startsWith("MPK-"));
            assertTrue(driver.getAge() >= 22 && driver.getAge() <= 60);
            assertTrue(driver.getHourlyWagePln().compareTo(new BigDecimal("35.00")) >= 0);
            assertTrue(driver.getHourlyWagePln().compareTo(new BigDecimal("58.00")) <= 0);
            assertFalse(driver.getLicenses().isEmpty());
            assertNotNull(driver.getTrait());
            assertEquals(DriverState.RESTING, driver.getCurrentState());
        }
    }
}
