package pl.agh.po.diskrak.fleet;

public interface EnergyConsumer {

    double calculateEnergyConsumption(double distanceKm, double congestionFactor);

    double getEnergyLevelPercent();
}
