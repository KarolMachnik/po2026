package pl.agh.po.diskrak.staff.trait;

public class StrictUnionistTrait implements DriverTrait {

    @Override
    public String getTraitName() {
        return "Twardy Związkowiec";
    }

    @Override
    public String getTraitDescription() {
        return "Ściśle przestrzega czasu pracy i odmawia jazdy w nadgodzinach po 8h zmiany.";
    }

    @Override
    public double getEnergyConsumptionMultiplier() {
        return 1.0;
    }

    @Override
    public double getSpeedMultiplier() {
        return 1.0;
    }

    @Override
    public double getStressGainMultiplier() {
        return 0.90;
    }

    @Override
    public boolean allowsOvertimeWork() {
        return false;
    }
}
