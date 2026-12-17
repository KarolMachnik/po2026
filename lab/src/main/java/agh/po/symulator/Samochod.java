package agh.po.symulator;

import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;

public class Samochod extends Thread {

    protected String model;
    protected String rejestracja;
    protected double waga;
    protected Silnik silnik;
    protected SkrzyniaBiegow skrzynia;
    protected Sprzeglo sprzeglo;
    protected Pozycja pozycja;

    private final List<SamochodListener> listeners = new CopyOnWriteArrayList<>();
    private volatile Pozycja cel;

    public Samochod() {
        this.model = "Toyota Corolla";
        this.rejestracja = "KR 1234 AB";
        this.waga = 1320;
        this.silnik = new Silnik("Toyota", "2.0", 6000);
        this.sprzeglo = new Sprzeglo("Corolla", "S1");
        this.skrzynia = new SkrzyniaBiegow("Toyota", "M5", 5, sprzeglo);
        this.pozycja = new Pozycja();
        setDaemon(true);
        start();
    }

    public Samochod(String model, String rejestracja, double waga, Silnik silnik, SkrzyniaBiegow skrzynia) {
        this.model = model;
        this.rejestracja = rejestracja;
        this.waga = waga;
        this.silnik = silnik;
        this.skrzynia = skrzynia;
        this.sprzeglo = skrzynia.getSprzeglo();
        this.pozycja = new Pozycja();
        setDaemon(true);
        start();
    }

    public void addListener(SamochodListener l) {
        listeners.add(l);
    }

    public void removeListener(SamochodListener l) {
        listeners.remove(l);
    }

    private void notifyListeners() {
        for (SamochodListener l : listeners) {
            l.update();
        }
    }

    public void jedzDo(Pozycja nowyCel) {
        this.cel = nowyCel;
    }

    @Override
    public void run() {
        double dt = 0.1;
        while (true) {
            Pozycja docelowa = cel;
            if (docelowa != null && getPredkosc() > 0 && !pozycja.rowna(docelowa)) {
                pozycja.przemiesc(dt, getPredkosc(), docelowa);
                notifyListeners();
            }
            try {
                Thread.sleep(100);
            } catch (InterruptedException e) {
                return;
            }
        }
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

    public void wlacz() {
        if (!silnik.isWlaczony()) {
            silnik.silnik();
        }
        notifyListeners();
    }

    public void wylacz() {
        if (silnik.isWlaczony()) {
            silnik.silnik();
        }
        notifyListeners();
    }

    public void wcisnijSprzeglo() {
        if (!sprzeglo.isWcisniete()) {
            sprzeglo.sprzeglo();
        }
        notifyListeners();
    }

    public void zwolnijSprzeglo() {
        if (sprzeglo.isWcisniete()) {
            sprzeglo.sprzeglo();
        }
        notifyListeners();
    }

    public void zwiekszBieg() throws ZmianaBieguException {
        skrzynia.zwiekszBieg();
        notifyListeners();
    }

    public void zmniejszBieg() throws ZmianaBieguException {
        skrzynia.zmniejszBieg();
        notifyListeners();
    }

    boolean zmienBieg(int bieg) {
        return skrzynia.zmienBieg(bieg);
    }

    public void dodajGazu(int obroty) {
        silnik.zmienObroty(obroty);
        notifyListeners();
    }

    public void ujmijGazu(int obroty) {
        silnik.zmienObroty(-obroty);
        notifyListeners();
    }

    public double getPredkosc() {
        if (!silnik.isWlaczony() || sprzeglo.isWcisniete() || skrzynia.getAktualnyBieg() == 0) {
            return 0;
        }
        return silnik.getObroty() * skrzynia.getAktualnyBieg() / 1000.0;
    }

    void jedz(double sekundy) {
        pozycja.aktualizujPozycje(pozycja.x + getPredkosc() * sekundy, pozycja.y);
    }

    public void jedzDoCelu(Pozycja cel, int kroki, double dt) {
        for (int i = 0; i < kroki; i++) {
            pozycja.przemiesc(dt, getPredkosc(), cel);
        }
    }

    double getX() {
        return pozycja.x;
    }

    public String getModel() {
        return model;
    }

    public String getRejestracja() {
        return rejestracja;
    }

    public double getWaga() {
        return waga;
    }

    public boolean isWlaczony() {
        return silnik.isWlaczony();
    }

    public Silnik getSilnik() {
        return silnik;
    }

    public SkrzyniaBiegow getSkrzynia() {
        return skrzynia;
    }

    public Sprzeglo getSprzeglo() {
        return sprzeglo;
    }

    public Pozycja getPozycja() {
        return pozycja;
    }

    public String getOpisStanu() {
        return "silnik: " + silnik.isWlaczony()
                + ", obroty: " + silnik.getObroty()
                + ", bieg: " + skrzynia.getAktualnyBieg()
                + ", sprzeglo: " + sprzeglo.isWcisniete()
                + ", v: " + getPredkosc()
                + ", " + pozycja.getPozycja();
    }

    @Override
    public String toString() {
        return model + " (" + rejestracja + ")";
    }
}
