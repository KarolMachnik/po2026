package pl.agh.po.diskrak.gamification;

import java.util.UUID;

public record CitizenComment(
        UUID id,
        String authorHandle,
        String districtName,
        String message,
        double pointsDelta,
        String sentiment,
        String timestamp
) {
}
