package com.fcul.master.parasight_server.models;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fcul.master.parasight_server.Enums.ReportType;
import jakarta.persistence.*;
import lombok.*;
import org.locationtech.jts.geom.Point;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "map_reports")
@Data
@Builder
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class MapReport {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne
    @JoinColumn(name = "user_id")
    private User user;

    @Column(nullable = false)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ReportType type;

    @JsonIgnore
    @Column(columnDefinition = "geometry(Point,4326)")
    private Point location;

    private String status = "ACTIVE";

    private LocalDateTime createdAt = LocalDateTime.now();

    // --- A NOVIDADE: Relação inversa para encontrar as fotos ---
    // O "mappedBy" refere-se ao campo "report" que já existe na classe Photo
    @OneToMany(mappedBy = "report", fetch = FetchType.LAZY)
    @JsonIgnore // Ignoramos a lista completa para não criar loops infinitos no JSON
    private List<Photo> photos;

    // --- O TRUQUE PARA O FRONTEND ---
    // Este método cria um campo "s3Url" no JSON automaticamente!
    @JsonProperty("s3Url")
    public String getS3Url() {
        if (photos != null && !photos.isEmpty()) {
            // Retorna o link da primeira foto encontrada
            return photos.get(0).getS3Url();
        }
        return null; // Se não tiver foto, vai null
    }

    // Getters de Lat/Lon (Mantém estes)
    public double getLatitude() {
        return location != null ? location.getY() : 0.0;
    }

    public double getLongitude() {
        return location != null ? location.getX() : 0.0;
    }
}