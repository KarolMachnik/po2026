package pl.agh.po.diskrak.gamification;

import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.Objects;
import java.util.UUID;

public class CitizenFeedbackGenerator {

    private static final DateTimeFormatter TIME_FORMATTER = DateTimeFormatter.ofPattern("HH:mm");

    public CitizenComment generateComment(District district, DispatchEventType type, double weightedDelta) {
        Objects.requireNonNull(district, "district");
        Objects.requireNonNull(type, "type");

        String districtName = district.getName();
        boolean positive = weightedDelta >= 0.0;
        String authorHandle;
        String message;
        String sentiment = positive ? "POSITIVE" : "ANGRY";

        switch (type) {
            case TEMP_LINE_LAUNCHED -> {
                if (positive) {
                    authorHandle = districtName.contains("Huta") ? "@Mieszkanka_Huty" : "@Student_AGH";
                    message = "Szacun dla dyspozytora! Linia zastępcza podstawiona błyskawicznie w dzielnicy "
                            + districtName + "!";
                } else {
                    authorHandle = "@Pasazer_MPK";
                    message = "Linia zastępcza w dzielnicy " + districtName + " nadal nie dojechała...";
                }
            }
            case DIESEL_IN_CENTER -> {
                if (!positive) {
                    authorHandle = "@Krakowski_Alarm";
                    message = "Serio puściliście kopcącego diesla przez " + districtName
                            + "?! Nie da się oddychać!";
                } else {
                    authorHandle = "@EkoKrakow";
                    message = "Dobrze, że stary diesel został wycofany z dzielnicy " + districtName + ".";
                }
            }
            case DELAY_OCCURRED -> {
                if (!positive) {
                    authorHandle = "@Zniecierpliwiony_Krakus";
                    message = "Znowu czekam 25 minut na przystanku w " + districtName + ". Kto tym zarządza?!";
                } else {
                    authorHandle = "@Krakowianka_24";
                    message = "Wreszcie komunikacja w dzielnicy " + districtName + " jeździ punktualnie!";
                }
            }
            case ECO_VEHICLE_DEPLOYED -> {
                if (positive) {
                    authorHandle = "@Zielony_Krakow";
                    message = "Świetny ruch! Nowy elektryk i Lajkonik na trasie w dzielnicy " + districtName + "!";
                } else {
                    authorHandle = "@Obserwator_MPK";
                    message = "Brakuje ekologicznego taboru w dzielnicy " + districtName + ".";
                    sentiment = "NEUTRAL";
                }
            }
            case STOP_BUILT -> {
                if (positive) {
                    authorHandle = "@Mieszkaniec_KRK";
                    message = "Nowy przystanek w dzielnicy " + districtName + " znacznie ułatwił codzienne dojazdy!";
                } else {
                    authorHandle = "@Kierowca_Krakow";
                    message = "Prace przy nowym przystanku w dzielnicy " + districtName + " powodują lekkie utrudnienia.";
                    sentiment = "NEUTRAL";
                }
            }
            case OVERCROWDING -> {
                if (!positive) {
                    authorHandle = "@Student_AGH";
                    message = "W pojeździe w dzielnicy " + districtName + " nie da się nawet szpilki wcisnąć!";
                } else {
                    authorHandle = "@Pasazerka_MPK";
                    message = "Większy tabor rozładował tłok na przystankach w dzielnicy " + districtName + ".";
                }
            }
            default -> throw new IllegalStateException("Nieobsługiwany typ zdarzenia: " + type);
        }

        return new CitizenComment(
                UUID.randomUUID(),
                authorHandle,
                districtName,
                message,
                Math.round(weightedDelta * 100.0) / 100.0,
                sentiment,
                LocalTime.now().format(TIME_FORMATTER)
        );
    }
}
