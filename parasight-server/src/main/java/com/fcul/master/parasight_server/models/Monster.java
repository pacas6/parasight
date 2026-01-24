package com.fcul.master.parasight_server.models;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.locationtech.jts.geom.Point; // Importante: Usar JTS
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "monsters")
@Data // Lombok gera Getters e Setters
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Monster {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "infection_stage")
    private String infectionStage; // RUNNER, CLICKER, BLOATER

    // O Hibernate Spatial converte isto para GEOMETRY no Postgres
    @JsonIgnore
    @Column(columnDefinition = "geometry(Point,4326)")
    private Point location;

    private Integer health;
    private String attractedBy; // NOISE, CROWD...

    private boolean isActive = true;
    private LocalDateTime spawnedAt = LocalDateTime.now();

    // Dica para o Frontend: Retornar Lat/Long separado no JSON
    public double getLatitude() {
        return location != null ? location.getY() : 0.0;
    }

    public double getLongitude() {
        return location != null ? location.getX() : 0.0;
    }
}