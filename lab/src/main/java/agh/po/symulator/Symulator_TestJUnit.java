package agh.po.symulator;

import org.junit.Before;
import org.junit.Test;
import static org.junit.Assert.*;

public class Symulator_TestJUnit {

    private static final double EPS = 1e-9;

    private Pozycja pozycja;
    private Silnik silnik;
    private Sprzeglo sprzeglo;
    private SkrzyniaBiegow skrzynia;

    @Before
    public void setUp() {
        pozycja = new Pozycja(0, 0);
        silnik = new Silnik("Toyota", "2.0", 6000);
        sprzeglo = new Sprzeglo("Corolla", "S1");
        skrzynia = new SkrzyniaBiegow("Toyota", "M5", 5, sprzeglo);
    }

    @Test
    public void przemiescWzdluzOsiX() {
        pozycja.przemiesc(2, 3, new Pozycja(100, 0));
        assertEquals(6, pozycja.getX(), EPS);
        assertEquals(0, pozycja.getY(), EPS);
    }

    @Test
    public void przemiescPoSkosie() {
        pozycja.przemiesc(2, 5, new Pozycja(30, 40));
        assertEquals(6, pozycja.getX(), EPS);
        assertEquals(8, pozycja.getY(), EPS);
    }

    @Test
    public void przemiescNieMijaCelu() {
        pozycja.przemiesc(10, 100, new Pozycja(3, 4));
        assertEquals(3, pozycja.getX(), EPS);
        assertEquals(4, pozycja.getY(), EPS);
    }

    @Test
    public void przemiescKilkaRazyDochodziDoCelu() {
        Pozycja cel = new Pozycja(10, 0);
        pozycja.przemiesc(1, 4, cel);
        assertEquals(4, pozycja.getX(), EPS);
        pozycja.przemiesc(1, 4, cel);
        assertEquals(8, pozycja.getX(), EPS);
        pozycja.przemiesc(1, 4, cel);
        assertEquals(10, pozycja.getX(), EPS);
    }

    @Test
    public void przemiescZerowaPredkoscNieRusza() {
        pozycja.przemiesc(5, 0, new Pozycja(10, 10));
        assertEquals(0, pozycja.getX(), EPS);
        assertEquals(0, pozycja.getY(), EPS);
    }

    @Test
    public void przemiescGdyJuzWCelu() {
        Pozycja p = new Pozycja(5, 5);
        p.przemiesc(1, 10, new Pozycja(5, 5));
        assertEquals(5, p.getX(), EPS);
        assertEquals(5, p.getY(), EPS);
    }

    @Test
    public void silnikDomyslnieWylaczony() {
        assertFalse(silnik.isWlaczony());
        assertEquals(0, silnik.getObroty());
    }

    @Test
    public void wlaczenieSilnikaDajeObrotyJalowe() {
        silnik.silnik();
        assertTrue(silnik.isWlaczony());
        assertEquals(800, silnik.getObroty());
    }

    @Test
    public void wylaczenieSilnikaZerujeObroty() {
        silnik.silnik();
        silnik.zmienObroty(1000);
        silnik.silnik();
        assertFalse(silnik.isWlaczony());
        assertEquals(0, silnik.getObroty());
    }

    @Test
    public void dodanieGazu() {
        silnik.silnik();
        silnik.zmienObroty(1200);
        assertEquals(2000, silnik.getObroty());
    }

    @Test
    public void obrotyNiePrzekraczajaMax() {
        silnik.silnik();
        silnik.zmienObroty(100000);
        assertEquals(6000, silnik.getObroty());
    }

    @Test
    public void obrotyNieSpadajaPonizejJalowych() {
        silnik.silnik();
        silnik.zmienObroty(-5000);
        assertEquals(800, silnik.getObroty());
    }

    @Test
    public void gazPrzyWylaczonymSilnikuNicNieRobi() {
        silnik.zmienObroty(1000);
        assertEquals(0, silnik.getObroty());
    }

    @Test
    public void bezSprzeglaNieZmieniaBiegu() {
        assertFalse(skrzynia.zmienBieg(1));
        assertEquals(0, skrzynia.getAktualnyBieg());
    }

    @Test
    public void zeSprzeglemZmieniaBieg() {
        sprzeglo.sprzeglo();
        assertTrue(skrzynia.zmienBieg(1));
        assertEquals(1, skrzynia.getAktualnyBieg());
    }

    @Test
    public void poZwolnieniuSprzeglaBiegZostajeAleNieDaSieZmienic() {
        sprzeglo.sprzeglo();
        skrzynia.zmienBieg(2);
        sprzeglo.sprzeglo();
        assertFalse(skrzynia.zmienBieg(3));
        assertEquals(2, skrzynia.getAktualnyBieg());
    }

    @Test
    public void niedozwolonyBiegOdrzucony() {
        sprzeglo.sprzeglo();
        assertFalse(skrzynia.zmienBieg(6));
        assertFalse(skrzynia.zmienBieg(-1));
        assertEquals(0, skrzynia.getAktualnyBieg());
    }

    @Test
    public void luzZeSprzeglem() {
        sprzeglo.sprzeglo();
        skrzynia.zmienBieg(3);
        assertTrue(skrzynia.zmienBieg(0));
        assertEquals(0, skrzynia.getAktualnyBieg());
    }
}
