package agh.po.symulatorgui;

import agh.po.symulator.Komponent;
import agh.po.symulator.Pozycja;
import agh.po.symulator.Samochod;
import agh.po.symulator.SamochodListener;
import agh.po.symulator.Silnik;
import agh.po.symulator.SkrzyniaBiegow;
import agh.po.symulator.Sprzeglo;
import agh.po.symulator.ZmianaBieguException;
import javafx.application.Platform;
import javafx.collections.FXCollections;
import javafx.collections.ObservableList;
import javafx.fxml.FXML;
import javafx.fxml.FXMLLoader;
import javafx.scene.Scene;
import javafx.scene.control.Alert;
import javafx.scene.control.Button;
import javafx.scene.control.ComboBox;
import javafx.scene.control.TextField;
import javafx.scene.image.ImageView;
import javafx.scene.input.MouseButton;
import javafx.scene.input.MouseEvent;
import javafx.scene.layout.Pane;
import javafx.stage.Stage;

import java.io.IOException;
import java.util.List;

public class SamochodController implements SamochodListener {

    private static final int KROK_GAZU = 500;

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

        carComboBox.setOnAction(event ->
                ustawAktywny(carComboBox.getSelectionModel().getSelectedItem()));

        mapPane.setOnMousePressed(this::onMapClicked);
        mapPane.setOnMouseDragged(this::onMapClicked);

        carImageView.setTranslateX(0);
        carImageView.setTranslateY(0);

        carComboBox.getSelectionModel().selectFirst();
        ustawAktywny(carComboBox.getSelectionModel().getSelectedItem());
    }

    @Override
    public void update() {
        Platform.runLater(this::refresh);
    }

    private void ustawAktywny(Samochod nowy) {
        if (samochod != null) {
            samochod.removeListener(this);
        }
        samochod = nowy;
        if (samochod != null) {
            samochod.addListener(this);
        }
        refresh();
    }

    @FXML
    private void onStartButton() {
        samochod.wlacz();
    }

    @FXML
    private void onStopButton() {
        samochod.wylacz();
    }

    @FXML
    private void onDodajGazuButton() {
        samochod.dodajGazu(KROK_GAZU);
    }

    @FXML
    private void onUjmijGazuButton() {
        samochod.ujmijGazu(KROK_GAZU);
    }

    @FXML
    private void onBiegUpButton() {
        try {
            samochod.zwiekszBieg();
        } catch (ZmianaBieguException e) {
            pokazBlad(e.getMessage());
        }
    }

    @FXML
    private void onBiegDownButton() {
        try {
            samochod.zmniejszBieg();
        } catch (ZmianaBieguException e) {
            pokazBlad(e.getMessage());
        }
    }

    @FXML
    private void onWcisnijSprzegloButton() {
        samochod.wcisnijSprzeglo();
    }

    @FXML
    private void onZwolnijSprzegloButton() {
        samochod.zwolnijSprzeglo();
    }

    @FXML
    private void onJedzDoCeluButton() {
        if (samochod == null) {
            return;
        }
        if (samochod.getPredkosc() == 0) {
            pokazBlad("Samochód stoi. Włącz silnik, wrzuć bieg i zwolnij sprzęgło.");
            return;
        }
        samochod.jedzDo(cel);
    }

    @FXML
    private void onAddCarButton() {
        try {
            FXMLLoader loader = new FXMLLoader(getClass().getResource("dodaj-samochod-view.fxml"));
            Stage stage = new Stage();
            stage.setScene(new Scene(loader.load()));
            stage.setTitle("Dodaj nowy samochód");
            DodajSamochodController ctrl = loader.getController();
            ctrl.setMainController(this);
            stage.show();
        } catch (IOException e) {
            pokazBlad("Nie udało się otworzyć okna dodawania: " + e.getMessage());
        }
    }

    @FXML
    private void onRemoveCarButton() {
        Samochod wybrany = carComboBox.getSelectionModel().getSelectedItem();
        if (wybrany == null) {
            return;
        }
        samochody.remove(wybrany);
        wybrany.interrupt();
        if (samochody.isEmpty()) {
            carComboBox.getSelectionModel().clearSelection();
            ustawAktywny(null);
        } else {
            carComboBox.getSelectionModel().selectFirst();
            ustawAktywny(carComboBox.getSelectionModel().getSelectedItem());
        }
    }

    public void dodajSamochod(Samochod nowy) {
        samochody.add(nowy);
        carComboBox.getSelectionModel().select(nowy);
        ustawAktywny(nowy);
    }

    public boolean czyRejestracjaZajeta(String rejestracja) {
        for (Samochod s : samochody) {
            if (s.getRejestracja().equalsIgnoreCase(rejestracja)) {
                return true;
            }
        }
        return false;
    }

    private void onMapClicked(MouseEvent event) {
        if (event.getButton() != MouseButton.PRIMARY && !event.isPrimaryButtonDown()) {
            return;
        }
        double x = event.getX() - carImageView.getLayoutX() - carImageView.getBoundsInLocal().getWidth() / 2;
        double y = event.getY() - carImageView.getLayoutY() - carImageView.getBoundsInLocal().getHeight() / 2;
        cel = new Pozycja(x, y);
        if (samochod != null) {
            samochod.jedzDo(cel);
        }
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
