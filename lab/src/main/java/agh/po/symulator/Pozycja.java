package agh.po.symulator;

public class Pozycja{
    
    protected double x;
    protected double y;    

    void aktualizujPozycje(double x, double y) {
        this.x = x;
        this.y = y;
    }

    String getPozycja() {
        return "x: " + x + ", y: " + y;
    }

}
