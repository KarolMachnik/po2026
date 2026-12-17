package agh.po.symulator;

public class Pozycja{

    protected double x;
    protected double y;

    public Pozycja() {
        this(0, 0);
    }

    public Pozycja(double x, double y) {
        this.x = x;
        this.y = y;
    }

    void aktualizujPozycje(double x, double y) {
        this.x = x;
        this.y = y;
    }

    void przemiesc(double dt, double predkosc, Pozycja cel) {
        double droga = predkosc * dt;
        if (droga <= 0) {
            return;
        }
        double dx = cel.x - x;
        double dy = cel.y - y;
        double odleglosc = Math.sqrt(dx * dx + dy * dy);

        if (droga >= odleglosc) {
            x = cel.x;
            y = cel.y;
        } else {
            x += dx / odleglosc * droga;
            y += dy / odleglosc * droga;
        }
    }

    public double getX() {
        return x;
    }

    public double getY() {
        return y;
    }

    public boolean rowna(Pozycja inna) {
        double eps = 0.5;
        return Math.abs(x - inna.x) < eps && Math.abs(y - inna.y) < eps;
    }

    String getPozycja() {
        return "x: " + x + ", y: " + y;
    }

}
