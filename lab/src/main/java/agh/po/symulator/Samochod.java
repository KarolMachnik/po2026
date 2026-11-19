package agh.po.symulator;

public class Samochod {

    protected Silnik silnik;
    protected SkrzyniaBiegow skrzynia;
    protected Sprzeglo sprzeglo;
    protected Pozycja pozycja;

    public Samochod() {
        this.silnik = new Silnik("Fiat", "1.2", 6000);
        this.skrzynia = new SkrzyniaBiegow("Fiat", "M5", 5);
        this.sprzeglo = new Sprzeglo("Valeo", "S1");
        this.pozycja = new Pozycja();
    }

    void silnik() {
        silnik.silnik();
    }

    void skrzynia() {
        skrzynia.zmienBieg(1);
    }

    void sprzeglo() {
        sprzeglo.sprzeglo();
    }

    boolean zmienBieg(int bieg) {
        if (!sprzeglo.isWcisniete()) {
            return false;
        }
        skrzynia.zmienBieg(bieg);
        return skrzynia.getAktualnyBieg() == bieg;
    }

    void dodajGazu(int obroty) {
        silnik.zmienObroty(obroty);
    }

    double getPredkosc() {
        if (!silnik.isWlaczony() || sprzeglo.isWcisniete() || skrzynia.getAktualnyBieg() == 0) {
            return 0;
        }
        return silnik.getObroty() * skrzynia.getAktualnyBieg() / 1000.0;
    }

    void jedz(double sekundy) {
        pozycja.aktualizujPozycje(pozycja.x + getPredkosc() * sekundy, pozycja.y);
    }

    double getX() {
        return pozycja.x;
    }

    @Override
    public String toString() {
        return "silnik: " + silnik.isWlaczony()
                + ", obroty: " + silnik.getObroty()
                + ", bieg: " + skrzynia.getAktualnyBieg()
                + ", sprzeglo: " + sprzeglo.isWcisniete()
                + ", v: " + getPredkosc()
                + ", " + pozycja.getPozycja();
    }
}
