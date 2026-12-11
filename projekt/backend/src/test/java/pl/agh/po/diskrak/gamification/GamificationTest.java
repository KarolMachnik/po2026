package pl.agh.po.diskrak.gamification;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GamificationTest {

    @Test
    void districtAppliesWeightedImpactAndClampsBounds() {
        District krowodrza = new District(UUID.randomUUID(), "V Krowodrza / AGH", 1.40,
                new DistrictPreferenceWeights(2.20, 1.00, 1.50, 1.20));

        double delta = krowodrza.applyEventImpact(DispatchEventType.DELAY_OCCURRED, -4.0);
        assertEquals(-8.8, delta, 1e-6);
        assertEquals(69.2, krowodrza.getSatisfactionScore(), 1e-6);

        krowodrza.applyEventImpact(DispatchEventType.TEMP_LINE_LAUNCHED, 50.0);
        assertEquals(100.0, krowodrza.getSatisfactionScore(), 1e-6);
    }

    @Test
    void citizenFeedbackGeneratorBuildsAppropriateComments() {
        District stareMiasto = new District(UUID.randomUUID(), "I Stare Miasto", 1.30,
                new DistrictPreferenceWeights(1.20, 2.40, 1.10, 1.10));
        CitizenFeedbackGenerator generator = new CitizenFeedbackGenerator();

        CitizenComment dieselComment = generator.generateComment(stareMiasto, DispatchEventType.DIESEL_IN_CENTER, -9.6);
        assertEquals("@Krakowski_Alarm", dieselComment.authorHandle());
        assertEquals("ANGRY", dieselComment.sentiment());
        assertTrue(dieselComment.message().contains("I Stare Miasto"));

        CitizenComment tempLineComment = generator.generateComment(stareMiasto, DispatchEventType.TEMP_LINE_LAUNCHED, 4.4);
        assertEquals("POSITIVE", tempLineComment.sentiment());
    }

    @Test
    void ratingServiceUpdatesScoreRankSubsidyAndComments() {
        District stareMiasto = new District(UUID.randomUUID(), "I Stare Miasto", 1.0,
                new DistrictPreferenceWeights(1.2, 2.4, 1.1, 1.1));
        District nowaHuta = new District(UUID.randomUUID(), "XVIII Nowa Huta", 2.0,
                new DistrictPreferenceWeights(1.3, 0.8, 1.1, 2.3));

        DispatcherRatingService service = new DispatcherRatingService();
        service.registerDistrict(stareMiasto);
        service.registerDistrict(nowaHuta);

        service.onDispatchEvent(nowaHuta, DispatchEventType.TEMP_LINE_LAUNCHED, 5.0);
        assertEquals(89.5, nowaHuta.getSatisfactionScore(), 1e-6);
        assertEquals(85.67, service.getOverallScore(), 0.01);
        assertEquals(DispatcherRank.MPK_PRESIDENT, service.getCurrentRank());
        assertEquals(1, service.getRecentComments().size());
        assertTrue(service.calculateHourlyCitySubsidy().compareTo(new BigDecimal("38000.00")) > 0);

        double weighted = service.calculateWeightedCitySatisfaction(List.of(stareMiasto, nowaHuta));
        assertEquals(service.getOverallScore(), weighted, 1e-6);
    }
}
