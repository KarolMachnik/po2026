package pl.agh.po.diskrak.staff;

public class ShiftTimeTracker {

    public static final int MAX_CONTINUOUS_MINUTES = 270;
    public static final int STANDARD_SHIFT_MINUTES = 480;
    public static final int MAX_OVERTIME_MINUTES = 120;
    public static final int MANDATORY_BREAK_MINUTES = 45;

    private int continuousDrivingMinutes = 0;
    private int totalShiftMinutesToday = 0;
    private int mandatoryBreakRemainingMinutes = 0;

    public void recordDriving(int minutes) {
        if (minutes < 0) {
            throw new IllegalArgumentException("Czas jazdy nie może być ujemny: " + minutes);
        }
        this.continuousDrivingMinutes += minutes;
        this.totalShiftMinutesToday += minutes;
        if (requiresImmediateBreak() && this.mandatoryBreakRemainingMinutes == 0) {
            this.mandatoryBreakRemainingMinutes = MANDATORY_BREAK_MINUTES;
        }
    }

    public void recordBreak(int minutes) {
        if (minutes < 0) {
            throw new IllegalArgumentException("Czas przerwy nie może być ujemny: " + minutes);
        }
        this.mandatoryBreakRemainingMinutes = Math.max(0, this.mandatoryBreakRemainingMinutes - minutes);
        if (this.mandatoryBreakRemainingMinutes == 0) {
            this.continuousDrivingMinutes = 0;
        }
    }

    public boolean requiresImmediateBreak() {
        return continuousDrivingMinutes >= MAX_CONTINUOUS_MINUTES;
    }

    public boolean isApproachingLimit() {
        return continuousDrivingMinutes >= 250 || totalShiftMinutesToday >= 460;
    }

    public boolean isInOvertime() {
        return totalShiftMinutesToday > STANDARD_SHIFT_MINUTES
                && totalShiftMinutesToday <= STANDARD_SHIFT_MINUTES + MAX_OVERTIME_MINUTES;
    }

    public boolean isHardLimitExceeded() {
        return totalShiftMinutesToday > STANDARD_SHIFT_MINUTES + MAX_OVERTIME_MINUTES;
    }

    public int getContinuousDrivingMinutes() {
        return continuousDrivingMinutes;
    }

    public int getTotalShiftMinutesToday() {
        return totalShiftMinutesToday;
    }

    public int getMandatoryBreakRemainingMinutes() {
        return mandatoryBreakRemainingMinutes;
    }
}
