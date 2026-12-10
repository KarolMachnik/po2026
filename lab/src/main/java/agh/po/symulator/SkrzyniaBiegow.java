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

    public void zwiekszBieg() throws ZmianaBieguException {
        if (!sprzeglo.isWcisniete()) {
            throw new ZmianaBieguException("Nie można zmienić biegu bez wciśniętego sprzęgła.");
        }
        if (aktualnyBieg >= iloscBiegow) {
            throw new ZmianaBieguException("Jesteś już na najwyższym biegu (" + iloscBiegow + ").");
        }
        aktualnyBieg++;
    }

    public void zmniejszBieg() throws ZmianaBieguException {
        if (!sprzeglo.isWcisniete()) {
            throw new ZmianaBieguException("Nie można zmienić biegu bez wciśniętego sprzęgła.");
        }
        if (aktualnyBieg <= 0) {
            throw new ZmianaBieguException("Jesteś już na luzie.");
        }
        aktualnyBieg--;
    }

    public int getAktualnyBieg() {
        return aktualnyBieg;
    }

    public Sprzeglo getSprzeglo() {
        return sprzeglo;
    }
}
