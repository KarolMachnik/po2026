package pl.agh.po.diskrak.staff.trait;

public interface DriverTrait {

    String getTraitName();

    String getTraitDescription();

    double getEnergyConsumptionMultiplier();

    double getSpeedMultiplier();

    double getStressGainMultiplier();

    boolean allowsOvertimeWork();
}
