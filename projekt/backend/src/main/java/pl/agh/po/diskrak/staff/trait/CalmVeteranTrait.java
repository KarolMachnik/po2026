package pl.agh.po.diskrak.staff.trait;

public class CalmVeteranTrait implements DriverTrait {

    @Override
    public String getTraitName() {
        return "Oaza Spokoju";
    }

    @Override
    public String getTraitDescription() {
        return "Wieloletnie doświadczenie pozwala zachować spokój nawet w największych korkach.";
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
        return 0.50;
    }

    @Override
    public boolean allowsOvertimeWork() {
        return true;
    }
}
