package pl.agh.po.diskrak.staff.trait;

public class EcoDriverTrait implements DriverTrait {

    @Override
    public String getTraitName() {
        return "Mistrz Eko-Jazdy";
    }

    @Override
    public String getTraitDescription() {
        return "Dba o płynne ruszanie i hamowanie, obniżając zużycie energii oraz paliwa.";
    }

    @Override
    public double getEnergyConsumptionMultiplier() {
        return 0.85;
    }

    @Override
    public double getSpeedMultiplier() {
        return 1.0;
    }

    @Override
    public double getStressGainMultiplier() {
        return 1.0;
    }

    @Override
    public boolean allowsOvertimeWork() {
        return true;
    }
}
