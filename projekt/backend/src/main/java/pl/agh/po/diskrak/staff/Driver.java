package pl.agh.po.diskrak.staff;

import pl.agh.po.diskrak.staff.dto.DriverCardDTO;
import pl.agh.po.diskrak.staff.trait.DriverTrait;

import java.math.BigDecimal;
import java.util.Collections;
import java.util.EnumSet;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

public class Driver {

    private final UUID id;
    private final String employeeCode;
    private final String firstName;
    private final String lastName;
    private final int age;
    private final String avatarSeed;
    private final BigDecimal hourlyWagePln;
    private final Set<LicenseType> licenses;
    private final DriverTrait trait;
    private final ShiftTimeTracker shiftTracker;
    private int fatigueLevel;
    private int stressLevel;
    private DriverState currentState;
    private UUID assignedVehicleId;

    public Driver(UUID id, String employeeCode, String firstName, String lastName, int age, String avatarSeed,
                  BigDecimal hourlyWagePln, Set<LicenseType> licenses, DriverTrait trait, ShiftTimeTracker shiftTracker,
                  int fatigueLevel, int stressLevel, DriverState currentState, UUID assignedVehicleId) {
        this.id = Objects.requireNonNull(id, "id");
        this.employeeCode = Objects.requireNonNull(employeeCode, "employeeCode");
        this.firstName = Objects.requireNonNull(firstName, "firstName");
        this.lastName = Objects.requireNonNull(lastName, "lastName");
        if (age < 18 || age > 75) {
            throw new IllegalArgumentException("Wiek kierowcy musi mieścić się w przedziale 18..75: " + age);
        }
        this.age = age;
        this.avatarSeed = avatarSeed;
        this.hourlyWagePln = Objects.requireNonNull(hourlyWagePln, "hourlyWagePln");
        if (licenses == null || licenses.isEmpty()) {
            throw new IllegalArgumentException("Kierowca musi posiadać co najmniej jedno uprawnienie");
        }
        this.licenses = Collections.unmodifiableSet(EnumSet.copyOf(licenses));
        this.trait = Objects.requireNonNull(trait, "trait");
        this.shiftTracker = shiftTracker != null ? shiftTracker : new ShiftTimeTracker();
        this.fatigueLevel = clampPercent(fatigueLevel);
        this.stressLevel = clampPercent(stressLevel);
        this.currentState = currentState != null ? currentState : DriverState.RESTING;
        this.assignedVehicleId = assignedVehicleId;
    }

    public void updateWorkTick(int simulatedMinutes) {
        if (simulatedMinutes <= 0 || currentState == DriverState.REFUSED_TO_WORK) {
            return;
        }
        if (currentState == DriverState.ON_MANDATORY_BREAK) {
            shiftTracker.recordBreak(simulatedMinutes);
            fatigueLevel = clampPercent(fatigueLevel - Math.max(1, simulatedMinutes / 3));
            if (shiftTracker.getMandatoryBreakRemainingMinutes() == 0) {
                currentState = DriverState.ON_DUTY_DRIVING;
            }
            return;
        }

        shiftTracker.recordDriving(simulatedMinutes);
        int fatigueDelta = Math.max(1, simulatedMinutes / 6);
        int stressDelta = (int) Math.round(Math.max(1.0, simulatedMinutes / 8.0) * trait.getStressGainMultiplier());
        fatigueLevel = clampPercent(fatigueLevel + fatigueDelta);
        stressLevel = clampPercent(stressLevel + stressDelta);

        if (shiftTracker.isHardLimitExceeded()) {
            currentState = DriverState.REFUSED_TO_WORK;
        } else if (shiftTracker.getTotalShiftMinutesToday() > ShiftTimeTracker.STANDARD_SHIFT_MINUTES) {
            currentState = trait.allowsOvertimeWork() ? DriverState.OVERTIME : DriverState.REFUSED_TO_WORK;
        } else if (shiftTracker.requiresImmediateBreak()) {
            currentState = DriverState.ON_MANDATORY_BREAK;
        } else {
            currentState = DriverState.ON_DUTY_DRIVING;
        }
    }

    public boolean canContinueDriving() {
        return currentState != DriverState.ON_MANDATORY_BREAK
                && currentState != DriverState.REFUSED_TO_WORK
                && !shiftTracker.isHardLimitExceeded()
                && !shiftTracker.requiresImmediateBreak();
    }

    public DriverCardDTO toDriverCardDTO() {
        return new DriverCardDTO(
                id,
                employeeCode,
                firstName,
                lastName,
                age,
                avatarSeed,
                hourlyWagePln,
                licenses,
                trait.getTraitName(),
                trait.getTraitDescription(),
                shiftTracker.getContinuousDrivingMinutes(),
                shiftTracker.getTotalShiftMinutesToday(),
                shiftTracker.getMandatoryBreakRemainingMinutes(),
                fatigueLevel,
                stressLevel,
                currentState,
                assignedVehicleId
        );
    }

    private static int clampPercent(int value) {
        return Math.max(0, Math.min(100, value));
    }

    public UUID getId() {
        return id;
    }

    public String getEmployeeCode() {
        return employeeCode;
    }

    public String getFirstName() {
        return firstName;
    }

    public String getLastName() {
        return lastName;
    }

    public int getAge() {
        return age;
    }

    public String getAvatarSeed() {
        return avatarSeed;
    }

    public BigDecimal getHourlyWagePln() {
        return hourlyWagePln;
    }

    public Set<LicenseType> getLicenses() {
        return licenses;
    }

    public DriverTrait getTrait() {
        return trait;
    }

    public ShiftTimeTracker getShiftTracker() {
        return shiftTracker;
    }

    public int getFatigueLevel() {
        return fatigueLevel;
    }

    public int getStressLevel() {
        return stressLevel;
    }

    public DriverState getCurrentState() {
        return currentState;
    }

    public void setCurrentState(DriverState currentState) {
        this.currentState = Objects.requireNonNull(currentState, "currentState");
    }

    public UUID getAssignedVehicleId() {
        return assignedVehicleId;
    }

    public void setAssignedVehicleId(UUID assignedVehicleId) {
        this.assignedVehicleId = assignedVehicleId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof Driver other)) {
            return false;
        }
        return id.equals(other.id);
    }

    @Override
    public int hashCode() {
        return id.hashCode();
    }

    @Override
    public String toString() {
        return "Driver{" + employeeCode + ", " + firstName + " " + lastName + "}";
    }
}
