package agh.po.symulator;

public class Samochod {

    protected Silnik silnik;
    protected SkrzyniaBiegow skrzynia;
    protected Sprzeglo sprzeglo;
    protected Pozycja pozycja;

    public Samochod() {
        this.silnik = new Silnik("Toyota", "2.0", 6000);
        this.sprzeglo = new Sprzeglo("Corolla", "S1");
        this.skrzynia = new SkrzyniaBiegow("Toyota", "M5", 5, sprzeglo);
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
        return skrzynia.zmienBieg(bieg);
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
