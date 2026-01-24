package com.fcul.master.parasight_server.repositories;

import com.fcul.master.parasight_server.models.Monster;
import jakarta.transaction.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;

public interface MonsterRepository extends JpaRepository<Monster, UUID> {

    // Query Nativa do PostGIS: Buscar monstros ativos num raio (em metros)
    @Query(value = "SELECT * FROM monsters m WHERE m.is_active = true " +
            "AND ST_DWithin(m.location, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326), :radius)",
            nativeQuery = true)
    List<Monster> findMonstersNearby(@Param("lat") double lat,
                                     @Param("lon") double lon,
                                     @Param("radius") double radius);


    // 1. Encontrar a patrulha
    List<Monster> findByAttractedBy(String attractedBy);

    // 2. Apagar a patrulha (COM TRANSAÇÃO)
    @Transactional
    // <--- ADICIONA ISTO AQUI
    void deleteByAttractedBy(String attractedBy);
}