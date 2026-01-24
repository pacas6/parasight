package com.fcul.master.parasight_server.repositories;

import com.fcul.master.parasight_server.models.MapReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;

public interface MapReportRepository extends JpaRepository<MapReport, UUID> {

    // Esta query é OBRIGATÓRIA para o mapa funcionar
    @Query(value = "SELECT * FROM map_reports r WHERE r.status = 'ACTIVE' " +
            "AND ST_DWithin(r.location, ST_SetSRID(ST_MakePoint(:lon, :lat), 4326), :radius)",
            nativeQuery = true)
    List<MapReport> findReportsWithinRadius(@Param("lat") double lat,
                                            @Param("lon") double lon,
                                            @Param("radius") double radius);
}