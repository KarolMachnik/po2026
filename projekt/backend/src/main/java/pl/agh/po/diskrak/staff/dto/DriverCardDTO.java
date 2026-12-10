package pl.agh.po.diskrak.staff.dto;

import pl.agh.po.diskrak.staff.DriverState;
import pl.agh.po.diskrak.staff.LicenseType;

import java.math.BigDecimal;
import java.util.Set;
import java.util.UUID;

public record DriverCardDTO(
        UUID id,
        String employeeCode,
        String firstName,
        String lastName,
        int age,
        String avatarSeed,
        BigDecimal hourlyWagePln,
        Set<LicenseType> licenses,
        String traitName,
        String traitDescription,
        int continuousDrivingMinutes,
        int totalShiftMinutesToday,
        int mandatoryBreakRemainingMinutes,
        int fatigueLevel,
        int stressLevel,
        DriverState currentState,
        UUID assignedVehicleId
) {
}
