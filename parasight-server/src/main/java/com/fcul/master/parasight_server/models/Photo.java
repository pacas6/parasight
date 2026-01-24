package com.fcul.master.parasight_server.models;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.locationtech.jts.geom.Point;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "photos")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Photo {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne
    @JoinColumn(name = "report_id")
    private MapReport report;

    @Column(nullable = false)
    private String s3Url;

    @JsonIgnore
    @Column(columnDefinition = "geometry(Point,4326)")
    private Point location;

    private LocalDateTime takenAt = LocalDateTime.now();

    // --- ADICIONA ISTO PARA A DEMO ---

    // Isto garante que o Frontend recebe lat/lon separados
    public double getLatitude() {
        return location != null ? location.getY() : 0.0;
    }

    public double getLongitude() {
        return location != null ? location.getX() : 0.0;
    }

    // Isto vai buscar o comentário (descrição) ao Report pai e mete no JSON da foto
    @JsonProperty("comment")
    public String getPhotoComment() {
        if (report != null) {
            return report.getDescription();
        }
        return "Sem descrição"; // Caso seja uma foto sem report
    }

    // Isto vai buscar o tipo (ex: INFESTED) para saberes a cor da moldura, por exemplo
    @JsonProperty("reportType")
    public String getReportType() {
        if (report != null && report.getType() != null) {
            // Adicionei o .name() para converter o Enum em String
            return report.getType().name();
        }
        return "GENERAL";
    }
}