package agh.po.symulator;

public class SkrzyniaBiegow extends Komponent {

    protected int aktualnyBieg;
    protected int iloscBiegow;
    protected Sprzeglo sprzeglo;

    public SkrzyniaBiegow(String producent, String model, int iloscBiegow, Sprzeglo sprzeglo) {
        super(producent, model);
        this.iloscBiegow = iloscBiegow;
        this.aktualnyBieg = 0;
        this.sprzeglo = sprzeglo;
    }

    boolean zmienBieg(int bieg) {
        if (!sprzeglo.isWcisniete()) {
            return false;
        }
        if (bieg < 0 || bieg > iloscBiegow) {
            return false;
        }
        aktualnyBieg = bieg;
        return true;
    }

    public int getAktualnyBieg() {
        return aktualnyBieg;
    }
}
