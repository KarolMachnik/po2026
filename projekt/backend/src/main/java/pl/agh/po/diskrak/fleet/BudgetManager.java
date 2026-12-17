package pl.agh.po.diskrak.fleet;

import java.math.BigDecimal;
import java.util.Objects;

public class BudgetManager {

    public static final BigDecimal DEFAULT_STARTING_BALANCE = new BigDecimal("2500000.00");

    private BigDecimal currentBalance;

    public BudgetManager() {
        this.currentBalance = DEFAULT_STARTING_BALANCE;
    }

    public BudgetManager(BigDecimal initialBalance) {
        Objects.requireNonNull(initialBalance, "initialBalance");
        if (initialBalance.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Początkowy budżet nie może być ujemny: " + initialBalance);
        }
        this.currentBalance = initialBalance;
    }

    public boolean canAfford(BigDecimal amount) {
        Objects.requireNonNull(amount, "amount");
        if (amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Kwota nie może być ujemna: " + amount);
        }
        return currentBalance.compareTo(amount) >= 0;
    }

    public void addRevenue(BigDecimal amount, String title) {
        Objects.requireNonNull(amount, "amount");
        if (amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Przychód nie może być ujemny: " + amount + " (" + title + ")");
        }
        this.currentBalance = this.currentBalance.add(amount);
    }

    public void spend(BigDecimal amount, String reason) {
        Objects.requireNonNull(amount, "amount");
        if (amount.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("Wydatek nie może być ujemny: " + amount + " (" + reason + ")");
        }
        if (!canAfford(amount)) {
            throw new IllegalStateException("Brak środków w budżecie na: " + reason
                    + " (koszt: " + amount + " PLN, dostępne: " + currentBalance + " PLN)");
        }
        this.currentBalance = this.currentBalance.subtract(amount);
    }

    public BigDecimal getCurrentBalance() {
        return currentBalance;
    }

    public void setCurrentBalance(BigDecimal currentBalance) {
        this.currentBalance = Objects.requireNonNull(currentBalance, "currentBalance");
    }
}
