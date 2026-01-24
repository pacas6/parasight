package com.fcul.master.parasight_server.models;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.locationtech.jts.geom.Point;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "zones")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Zone {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String name; // Ex: "Amadora"

    @Column(unique = true)
    private String slug; // Ex: "amadora"

    @JsonIgnore
    @Column(columnDefinition = "geometry(Point,4326)")
    private Point centerPoint;

    private Integer radiusMeters;

    @ManyToMany
    @JoinTable(
            name = "zone_subscribers",
            joinColumns = @JoinColumn(name = "zone_id"),
            inverseJoinColumns = @JoinColumn(name = "user_id")
    )
    private List<User> subscribers = new ArrayList<>();
}
