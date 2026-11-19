package agh.po.symulator;

public class SkrzyniaBiegow extends Komponent {

    protected int aktualnyBieg;
    protected int iloscBiegow;

    public SkrzyniaBiegow(String producent, String model, int iloscBiegow) {
        super(producent, model);
        this.iloscBiegow = iloscBiegow;
        this.aktualnyBieg = 0;
    }

    void zmienBieg(int bieg) {
        if (bieg >= 0 && bieg <= iloscBiegow) {
            aktualnyBieg = bieg;
        }
    }

    public int getAktualnyBieg() {
        return aktualnyBieg;
    }
}
