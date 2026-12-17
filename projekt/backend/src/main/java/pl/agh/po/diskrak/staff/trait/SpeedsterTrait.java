package pl.agh.po.diskrak.staff.trait;

public class SpeedsterTrait implements DriverTrait {

    @Override
    public String getTraitName() {
        return "Rajdowiec z Alej";
    }

    @Override
    public String getTraitDescription() {
        return "Dynamicznie nadrabia opóźnienia na trasie kosztem wyższego zużycia energii.";
    }

    @Override
    public double getEnergyConsumptionMultiplier() {
        return 1.20;
    }

    @Override
    public double getSpeedMultiplier() {
        return 1.18;
    }

    @Override
    public double getStressGainMultiplier() {
        return 1.15;
    }

    @Override
    public boolean allowsOvertimeWork() {
        return true;
    }
}
