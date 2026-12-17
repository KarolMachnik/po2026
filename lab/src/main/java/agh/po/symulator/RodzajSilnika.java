package agh.po.symulator;

public enum RodzajSilnika {
    BENZYNOWY("Benzyna", "1.6 16V", 1200, 6500),
    DIESEL("Diesel", "2.0 TDI", 1450, 4500);

    private final String producent;
    private final String model;
    private final int waga;
    private final int maxObroty;

    RodzajSilnika(String producent, String model, int waga, int maxObroty) {
        this.producent = producent;
        this.model = model;
        this.waga = waga;
        this.maxObroty = maxObroty;
    }

    public Silnik utworz() {
        return new Silnik(producent, model, maxObroty);
    }

    public int getWaga() {
        return waga;
    }

    @Override
    public String toString() {
        return producent + " " + model;
    }
}
