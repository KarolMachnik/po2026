package agh.po.symulator;

public class Sprzeglo extends Komponent {

    protected boolean stanSprzegla;

    public Sprzeglo(String producent, String model) {
        super(producent, model);
        this.stanSprzegla = false;
    }

    void sprzeglo() {
        stanSprzegla = !stanSprzegla;
    }

    public boolean isWcisniete() {
        return stanSprzegla;
    }
}
