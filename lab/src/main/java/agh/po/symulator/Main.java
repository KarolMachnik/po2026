package agh.po.symulator;

public class Main {

    public static void main(String[] args) {
        Samochod samochod = new Samochod();
        System.out.println(samochod.getOpisStanu());

        samochod.jedz(5);
        System.out.println("Silnik wylaczony, x = " + samochod.getX());

        samochod.silnik();
        samochod.jedz(5);
        System.out.println("Silnik wlaczony, luz, x = " + samochod.getX());

        System.out.println("Bieg bez sprzegla: " + samochod.zmienBieg(1));

        samochod.sprzeglo();
        System.out.println("Bieg ze sprzeglem: " + samochod.zmienBieg(1));
        samochod.jedz(5);
        System.out.println("Sprzeglo wcisniete, x = " + samochod.getX());

        samochod.sprzeglo();
        samochod.dodajGazu(1200);
        System.out.println("Bieg 1:");
        for (int i = 1; i <= 3; i++) {
            samochod.jedz(1);
            System.out.println(samochod.getOpisStanu());
        }

        samochod.sprzeglo();
        samochod.zmienBieg(2);
        samochod.sprzeglo();
        System.out.println("Bieg 2:");
        for (int i = 1; i <= 3; i++) {
            samochod.jedz(1);
            System.out.println(samochod.getOpisStanu());
        }

        samochod.dodajGazu(100000);
        System.out.println("Max obroty: " + samochod.silnik.getObroty());

        samochod.sprzeglo();
        System.out.println("Bieg 6: " + samochod.zmienBieg(6));
        samochod.sprzeglo();

        samochod.silnik();
        samochod.jedz(5);
        System.out.println(samochod.getOpisStanu());
    }
}
