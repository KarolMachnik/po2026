package agh.po.symulatorgui;

import agh.po.symulator.Komponent;
import agh.po.symulator.Pozycja;
import agh.po.symulator.Samochod;
import agh.po.symulator.Silnik;
import agh.po.symulator.SkrzyniaBiegow;
import agh.po.symulator.Sprzeglo;
import agh.po.symulator.ZmianaBieguException;
import javafx.collections.FXCollections;
import javafx.collections.ObservableList;
import javafx.fxml.FXML;
import javafx.scene.control.Alert;
import javafx.scene.control.Button;
import javafx.scene.control.ComboBox;
import javafx.scene.control.TextField;
import javafx.scene.image.ImageView;
import javafx.scene.input.MouseEvent;
import javafx.scene.layout.Pane;

import java.util.List;

public class SamochodController {

    private static final int KROK_GAZU = 500;
    private static final int KROKI_JAZDY = 10;
    private static final double DT_JAZDY = 5;

    @FXML private ComboBox<Samochod> carComboBox;
    @FXML private Button addCarButton;
    @FXML private Button removeCarButton;

    @FXML private TextField modelTextField;
    @FXML private TextField rejestracjaTextField;
    @FXML private TextField wagaTextField;
    @FXML private TextField predkoscTextField;
    @FXML private TextField stanTextField;
    @FXML private TextField pozycjaTextField;
    @FXML private TextField celTextField;
    @FXML private Button startButton;
    @FXML private Button stopButton;
    @FXML private Button jedzDoCeluButton;

    @FXML private TextField silnikProducentTextField;
    @FXML private TextField silnikModelTextField;
    @FXML private TextField obrotyTextField;
    @FXML private Button dodajGazuButton;
    @FXML private Button ujmijGazuButton;

    @FXML private TextField skrzyniaProducentTextField;
    @FXML private TextField skrzyniaModelTextField;
    @FXML private TextField biegTextField;
    @FXML private Button biegUpButton;
    @FXML private Button biegDownButton;

    @FXML private TextField sprzegloProducentTextField;
    @FXML private TextField sprzegloModelTextField;
    @FXML private TextField sprzegloTextField;
    @FXML private Button wcisnijSprzegloButton;
    @FXML private Button zwolnijSprzegloButton;

    @FXML private Pane mapPane;
    @FXML private ImageView carImageView;

    private final ObservableList<Samochod> samochody = FXCollections.observableArrayList();
    private Samochod samochod;
    private Pozycja cel = new Pozycja(600, 400);

    @FXML
    public void initialize() {
        samochody.add(new Samochod("Mystery Machine", "RMI 213769", 3000,
                new Silnik("ScoobyWheels", "4.2 ZeroFrct", 8000),
                new SkrzyniaBiegow("Shagginger", "C418", 7, new Sprzeglo("Shagginger", "GHST2"))));
        samochody.add(new Samochod("Szerszen", "WGR 3848", 1500,
                new Silnik("Niemiecki", "2.0 TDI", 6500),
                new SkrzyniaBiegow("Germany", "MAX-VRSTP", 5, new Sprzeglo("ITASPDD", "SPDSTR-1"))));
        samochody.add(new Samochod("Tank", "NIEDOSTEPNA", 70000,
                new Silnik("Mielec", "Sila Podkarpacia", 20000),
                new SkrzyniaBiegow("Bury", "Titan-39300", 30, new Sprzeglo("Bury", "Giant-1"))));


        carComboBox.setItems(samochody);
        carComboBox.getSelectionModel().selectFirst();
        samochod = carComboBox.getSelectionModel().getSelectedItem();

        carComboBox.setOnAction(event -> {
            samochod = carComboBox.getSelectionModel().getSelectedItem();
            refresh();
        });

        mapPane.setOnMouseClicked(this::onMapClicked);

        carImageView.setTranslateX(0);
        carImageView.setTranslateY(0);
        refresh();
    }

    @FXML
    private void onStartButton() {
        samochod.wlacz();
        refresh();
    }

    @FXML
    private void onStopButton() {
        samochod.wylacz();
        refresh();
    }

    @FXML
    private void onDodajGazuButton() {
        samochod.dodajGazu(KROK_GAZU);
        refresh();
    }

    @FXML
    private void onUjmijGazuButton() {
        samochod.ujmijGazu(KROK_GAZU);
        refresh();
    }

    @FXML
    private void onBiegUpButton() {
        try {
            samochod.getSkrzynia().zwiekszBieg();
        } catch (ZmianaBieguException e) {
            pokazBlad(e.getMessage());
        }
        refresh();
    }

    @FXML
    private void onBiegDownButton() {
        try {
            samochod.getSkrzynia().zmniejszBieg();
        } catch (ZmianaBieguException e) {
            pokazBlad(e.getMessage());
        }
        refresh();
    }

    @FXML
    private void onWcisnijSprzegloButton() {
        samochod.wcisnijSprzeglo();
        refresh();
    }

    @FXML
    private void onZwolnijSprzegloButton() {
        samochod.zwolnijSprzeglo();
        refresh();
    }

    @FXML
    private void onJedzDoCeluButton() {
        if (samochod.getPredkosc() == 0) {
            pokazBlad("Samochód stoi. Włącz silnik, wrzuć bieg i zwolnij sprzęgło.");
            return;
        }
        samochod.jedzDoCelu(cel, KROKI_JAZDY, DT_JAZDY);
        refresh();
    }

    @FXML
    private void onRemoveCarButton() {
        Samochod wybrany = carComboBox.getSelectionModel().getSelectedItem();
        if (wybrany == null) {
            return;
        }
        samochody.remove(wybrany);
        if (samochody.isEmpty()) {
            carComboBox.getSelectionModel().clearSelection();
            samochod = null;
        } else {
            carComboBox.getSelectionModel().selectFirst();
            samochod = carComboBox.getSelectionModel().getSelectedItem();
        }
        refresh();
    }

    private void onMapClicked(MouseEvent event) {
        double x = event.getX() - carImageView.getLayoutX() - carImageView.getBoundsInLocal().getWidth() / 2;
        double y = event.getY() - carImageView.getLayoutY() - carImageView.getBoundsInLocal().getHeight() / 2;
        cel = new Pozycja(x, y);
        refresh();
    }

    private void refresh() {
        celTextField.setText(formatujPozycje(cel));

        boolean jestSamochod = samochod != null;
        for (Button przycisk : List.of(startButton, stopButton, jedzDoCeluButton, dodajGazuButton,
                ujmijGazuButton, biegUpButton, biegDownButton, wcisnijSprzegloButton,
                zwolnijSprzegloButton, removeCarButton)) {
            przycisk.setDisable(!jestSamochod);
        }

        if (!jestSamochod) {
            for (TextField pole : List.of(modelTextField, rejestracjaTextField, wagaTextField,
                    predkoscTextField, stanTextField, pozycjaTextField, obrotyTextField,
                    biegTextField, sprzegloTextField)) {
                pole.clear();
            }
            pokazKomponent(null, silnikProducentTextField, silnikModelTextField);
            pokazKomponent(null, skrzyniaProducentTextField, skrzyniaModelTextField);
            pokazKomponent(null, sprzegloProducentTextField, sprzegloModelTextField);
            carImageView.setVisible(false);
            return;
        }

        modelTextField.setText(samochod.getModel());
        rejestracjaTextField.setText(samochod.getRejestracja());
        wagaTextField.setText(String.format("%.0f", samochod.getWaga()));
        predkoscTextField.setText(String.format("%.1f", samochod.getPredkosc()));
        stanTextField.setText(samochod.isWlaczony() ? "włączony" : "wyłączony");
        pozycjaTextField.setText(formatujPozycje(samochod.getPozycja()));

        pokazKomponent(samochod.getSilnik(), silnikProducentTextField, silnikModelTextField);
        obrotyTextField.setText(String.valueOf(samochod.getSilnik().getObroty()));

        pokazKomponent(samochod.getSkrzynia(), skrzyniaProducentTextField, skrzyniaModelTextField);
        biegTextField.setText(String.valueOf(samochod.getSkrzynia().getAktualnyBieg()));

        pokazKomponent(samochod.getSprzeglo(), sprzegloProducentTextField, sprzegloModelTextField);
        sprzegloTextField.setText(samochod.getSprzeglo().isWcisniete() ? "wciśnięte" : "zwolnione");

        carImageView.setVisible(true);
        carImageView.setTranslateX(samochod.getPozycja().getX());
        carImageView.setTranslateY(samochod.getPozycja().getY());
    }

    private void pokazKomponent(Komponent komponent, TextField producentTextField, TextField modelTextField) {
        producentTextField.setText(komponent == null ? "" : komponent.getProducent());
        modelTextField.setText(komponent == null ? "" : komponent.getModel());
    }

    private String formatujPozycje(Pozycja pozycja) {
        return String.format("%.0f, %.0f", pozycja.getX(), pozycja.getY());
    }

    private void pokazBlad(String wiadomosc) {
        Alert alert = new Alert(Alert.AlertType.ERROR);
        alert.setTitle("Błąd");
        alert.setHeaderText(null);
        alert.setContentText(wiadomosc);
        alert.showAndWait();
    }
}
