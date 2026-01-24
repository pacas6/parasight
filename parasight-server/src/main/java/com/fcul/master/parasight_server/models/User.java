package com.fcul.master.parasight_server.models;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(unique = true, nullable = false)
    private String email;

    private String passwordHash;

    private String profileImageUrl; // URL do S3

    private Boolean isLocationShared = true;

    @Column(columnDefinition = "integer default 0") // Garante que começa a zero
    private int points = 0;

    public String getRankTitle() {
        if (points >= 1000) return "Comandante 🎖️";
        if (points >= 200) return "Soldado 🔫";
        if (points >= 50) return "Batedor 🔭";
        return "Sobrevivente 🎒";
    }

    // ADICIONA ISTO NO FIM DA CLASSE User.java
    public void setIsLocationShared(Boolean isLocationShared) {
        this.isLocationShared = isLocationShared;
    }

    public Boolean getIsLocationShared() {
        return isLocationShared;
    }
}