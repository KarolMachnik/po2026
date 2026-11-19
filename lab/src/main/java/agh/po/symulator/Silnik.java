package agh.po.symulator;

public class Silnik extends Komponent {

    protected int maxObroty;
    protected int obroty;
    protected boolean silnik;

    public Silnik(String producent, String model, int maxObroty) {
        super(producent, model);
        this.maxObroty = maxObroty;
        this.obroty = 0;
        this.silnik = false;
    }

    public void silnik() {
        silnik = !silnik;
        obroty = silnik ? 800 : 0;
    }

    public void zmienObroty(int ile) {
        if (!silnik) {
            return;
        }
        obroty = Math.max(800, Math.min(maxObroty, obroty + ile));
    }

    public boolean isWlaczony() {
        return silnik;
    }

    public int getObroty() {
        return obroty;
    }
}
