package agh.po.symulatorgui;

import agh.po.symulator.RodzajSilnika;
import agh.po.symulator.Samochod;
import agh.po.symulator.Silnik;
import agh.po.symulator.SkrzyniaBiegow;
import agh.po.symulator.Sprzeglo;
import javafx.fxml.FXML;
import javafx.scene.control.Alert;
import javafx.scene.control.Button;
import javafx.scene.control.ComboBox;
import javafx.scene.control.TextField;
import javafx.stage.Stage;

public class DodajSamochodController {

    @FXML private TextField modelTextField;
    @FXML private TextField registrationTextField;
    @FXML private TextField wagaTextField;
    @FXML private ComboBox<RodzajSilnika> engineComboBox;
    @FXML private ComboBox<Integer> biegiComboBox;
    @FXML private Button confirmButton;
    @FXML private Button cancelButton;

    private SamochodController mainController;

    public void setMainController(SamochodController mainController) {
        this.mainController = mainController;
    }

    @FXML
    public void initialize() {
        engineComboBox.getItems().addAll(RodzajSilnika.values());
        engineComboBox.getSelectionModel().selectFirst();
        biegiComboBox.getItems().addAll(4, 5, 6);
        biegiComboBox.getSelectionModel().select(Integer.valueOf(5));
    }

    @FXML
    private void onConfirmButton() {
        String model = modelTextField.getText().trim();
        if (model.isEmpty()) {
            pokazBlad("Podaj model samochodu.");
            return;
        }
        String rejestracja = registrationTextField.getText().trim();
        if (rejestracja.isEmpty()) {
            pokazBlad("Podaj numer rejestracyjny.");
            return;
        }
        if (mainController.czyRejestracjaZajeta(rejestracja)) {
            pokazBlad("Samochód o numerze " + rejestracja + " już istnieje.");
            return;
        }
        RodzajSilnika rodzaj = engineComboBox.getValue();
        if (rodzaj == null) {
            pokazBlad("Wybierz silnik.");
            return;
        }
        int biegi = biegiComboBox.getValue();

        double waga = rodzaj.getWaga();
        String wagaTekst = wagaTextField.getText().trim();
        if (!wagaTekst.isEmpty()) {
            try {
                waga = Double.parseDouble(wagaTekst);
            } catch (NumberFormatException e) {
                pokazBlad("Waga musi być liczbą.");
                return;
            }
        }

        Silnik silnik = rodzaj.utworz();
        Sprzeglo sprzeglo = new Sprzeglo("Fabryczne", "SP-1");
        SkrzyniaBiegow skrzynia = new SkrzyniaBiegow("Fabryczna", "SB-" + biegi, biegi, sprzeglo);
        Samochod nowy = new Samochod(model, rejestracja, waga, silnik, skrzynia);

        mainController.dodajSamochod(nowy);
        ((Stage) confirmButton.getScene().getWindow()).close();
    }

    @FXML
    private void onCancelButton() {
        ((Stage) cancelButton.getScene().getWindow()).close();
    }

    private void pokazBlad(String wiadomosc) {
        Alert alert = new Alert(Alert.AlertType.ERROR);
        alert.setTitle("Błąd");
        alert.setHeaderText(null);
        alert.setContentText(wiadomosc);
        alert.showAndWait();
    }
}
