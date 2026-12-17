package pl.agh.po.diskrak.incidents;

import pl.agh.po.diskrak.incidents.effect.IncidentEffect;
import pl.agh.po.diskrak.network.CityGraph;
import pl.agh.po.diskrak.network.Coordinates;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

public class ModularIncident {

    private final UUID id;
    private final String title;
    private final String description;
    private final IncidentSeverity severity;
    private final Coordinates epicentrumCoords;
    private int remainingDurationTicks;
    private boolean active;
    private final List<IncidentEffect> effects = new ArrayList<>();

    public ModularIncident(UUID id, String title, String description, IncidentSeverity severity,
                           Coordinates epicentrumCoords, int remainingDurationTicks) {
        this.id = Objects.requireNonNull(id, "id");
        this.title = Objects.requireNonNull(title, "title");
        this.description = Objects.requireNonNull(description, "description");
        this.severity = Objects.requireNonNull(severity, "severity");
        this.epicentrumCoords = epicentrumCoords;
        if (remainingDurationTicks <= 0) {
            throw new IllegalArgumentException("Czas trwania incydentu musi być dodatni: " + remainingDurationTicks);
        }
        this.remainingDurationTicks = remainingDurationTicks;
        this.active = false;
    }

    public void addEffect(IncidentEffect effect) {
        this.effects.add(Objects.requireNonNull(effect, "effect"));
    }

    public void activate(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        if (this.active) {
            return;
        }
        this.active = true;
        for (IncidentEffect effect : effects) {
            effect.applyEffect(graph);
        }
    }

    public void tick(CityGraph graph) {
        if (!active) {
            return;
        }
        this.remainingDurationTicks--;
        if (this.remainingDurationTicks <= 0) {
            resolve(graph);
        }
    }

    public void resolve(CityGraph graph) {
        Objects.requireNonNull(graph, "graph");
        if (!active) {
            return;
        }
        for (IncidentEffect effect : effects) {
            effect.revertEffect(graph);
        }
        this.active = false;
    }

    public UUID getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public IncidentSeverity getSeverity() {
        return severity;
    }

    public Coordinates getEpicentrumCoords() {
        return epicentrumCoords;
    }

    public int getRemainingDurationTicks() {
        return remainingDurationTicks;
    }

    public boolean isActive() {
        return active;
    }

    public List<IncidentEffect> getEffects() {
        return Collections.unmodifiableList(effects);
    }
}
